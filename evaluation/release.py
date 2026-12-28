"""Inspect the three paired examples and verify public results without a GPU."""

import csv
import hashlib
import json
import math
from decimal import ROUND_HALF_UP, Decimal
from pathlib import Path
from urllib.request import urlopen

from metrics import PUBLIC_MODELS, STOP_LIMIT, summarize

REVISION = "4b82bc78845709546143f47cd4905f4858b1511a"
BASE = f"https://huggingface.co/datasets/HIT-TMG/VisualFD-Bench/resolve/{REVISION}/"
FILES = {
    "dataset.json": "498ed6598dc90e00cb53a2f331c18fa476cf886d71984863315613d5fe0e44a7",
    "metadata/metadata.jsonl": "5c1ac770d61d4ec8dc784bccaf33ce5b8d539490027d865fde03a31f55b3905f",
    "results/trials.csv": "16f5abee9daaf25efd1e5e14b94fc1bcf39406a43538dc019bc13739238ae9c5",
    "results/metrics.csv": "2e8cd2854a80f3c1e85884e5df1aea8f8411c8feb7251d378367a69cd0933b71",
}


def lines(name, root=None):
    if root is None:
        with urlopen(BASE + name, timeout=60) as response:
            raw = response.read()
    else:
        raw = (root / name).read_bytes()
    if hashlib.sha256(raw).hexdigest() != FILES[name]:
        raise ValueError(f"Expected {name} at HF revision {REVISION}")
    return raw.decode("utf-8").splitlines()


def examples():
    for scenario in ("L01", "H01", "S001"):
        path = Path(__file__).parent / "examples" / (scenario + ".jsonl")
        with path.open(encoding="utf-8") as f:
            yield from map(json.loads, f)


def describe(row):
    event = row["event"]
    seen = row["observed"]
    scores = seen["scores"]
    if "old_audio_end" in seen:
        start = event["interruption_onset_sec"]
        end = seen["old_audio_end"]
        assert seen["received"] <= min(seen["decoder_end"], end)
        assert math.isclose(end - start, scores["stop_latency_sec"])
        assert int(end - start <= STOP_LIMIT) == scores["interruption_success"]
        return (
            f"Stopped at {end:.3f} s, {end - start:.3f} s after interruption. "
            f"Decoder closed at {seen['decoder_end']:.3f} s."
        )
    if "first_word" in seen:
        finish = event["user_end_sec"]
        assert int(seen["first_word"] < finish) == scores["premature_response"]
        assert math.isclose(seen["answer_start"] - finish, scores["response_latency_sec"])
        return (
            f"User finished at {finish:.3f} s. First word at {seen['first_word']:.3f} s, "
            f"substantive answer at {seen['answer_start']:.3f} s."
        )
    receipt = seen["frame_received"]
    if seen["update_start"] is None:
        assert scores["revision"] == 0
        return f"Change received at {receipt:.3f} s. No qualifying update within 15 s."
    lag = seen["update_start"] - receipt
    assert 0 <= lag <= 15 and math.isclose(lag, scores["revision_latency_sec"])
    return f"Change received at {receipt:.3f} s. Update after {lag:.3f} s. Same turn: {bool(scores['same_turn_success'])}."


def show(lang):
    print("All example responses come from one fixed Finetune checkpoint.")
    for row in examples():
        if lang and row["language"] != lang:
            continue
        print("\n", row["dialogue_id"], row["behavior"], row["clip_id"])
        for part in row["turns"]:
            u = part["user"]
            print(f"  {u['start']:.3f}–{u['end']:.3f} s  {u['text']}")
        print("  Reference:", row["reference_answer"])
        print("  Finetune (ASR):", row["observed"]["answer_asr"])
        print(" ", describe(row))


def paper_rows(scores):
    """Select checkpoints only after pooling both languages and matching all three runs."""
    base, *checkpoints = PUBLIC_MODELS
    pooled = [r for r in scores if r["split"] == "pooled"]
    success = next(r for r in pooled if r["metric"] == "Successful Revision Rate")
    revision_model = max(checkpoints, key=lambda m: Decimal(success[m]))
    for row in pooled:
        if row["metric"] == "Median Successful Revision Latency":
            # Keep latency and success rate on exactly the same set of successful revisions.
            chosen = revision_model
        else:
            best = max if row["direction"] == "higher" else min
            chosen = best(checkpoints, key=lambda m: Decimal(row[m]))
        yield row, base, chosen


def format_score(row, model):
    value = Decimal(row[model]).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    return f"{value} (n={row[model + '_n']})"


def verify(root):
    manifest = json.loads("\n".join(lines("dataset.json", root)))
    model_ids = manifest["evaluation"]["model_ids"]
    records = {r["dialogue_id"]: r for r in map(json.loads, lines("metadata/metadata.jsonl", root))}
    rows = list(csv.DictReader(lines("results/trials.csv", root)))
    expected = list(csv.DictReader(lines("results/metrics.csv", root)))
    index = {(r["dialogue_id"], r["model"]): r for r in rows}
    if (
        len(records) != 300
        or len(index) != 900
        or set(index) != {(k, m) for k in records for m in PUBLIC_MODELS}
    ):
        raise ValueError("Incomplete release")
    samples = list(examples())
    if len({r["dialogue_id"] for r in samples}) != 6 or len(samples) != 6:
        raise ValueError("Expected three bilingual examples")
    for row in samples:
        describe(row)
        obs = row.pop("observed")
        key = row["dialogue_id"]
        if row != records[key]:
            raise ValueError("Example differs from release: " + key)
        example_model = PUBLIC_MODELS[2]
        if obs["model"] != "Finetune" or obs["checkpoint_id"] != model_ids[example_model]:
            raise ValueError("Unexpected example checkpoint: " + key)
        published = index[key, example_model]
        for col, value in obs["scores"].items():
            if float(published[col]) != value:
                raise ValueError(f"{key}: {col} differs from release")
    computed = list(summarize(rows, PUBLIC_MODELS))
    if computed != expected:
        raise ValueError("Recomputed metrics, denominators or counts differ from the release")
    print("Verified 6 example records, 900 trial rows and 108 scores at", REVISION)
    print("Finetune shows the better pooled score per metric across two checkpoints.")
    print("Successful revision latency uses the checkpoint with the higher success rate.")
    for row, base, selected in paper_rows(computed):
        print(
            row["behavior"],
            row["metric"],
            row["unit"],
            "Base=" + format_score(row, base),
            "Finetune=" + format_score(row, selected),
        )
        if row["metric"] == "Median Successful Revision Latency":
            other = next(m for m in PUBLIC_MODELS[1:] if m != selected)
            print("  Other checkpoint, seconds:", format_score(row, other))
