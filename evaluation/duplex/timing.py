"""Audio is played without dropping the synthesis queue. Retain all aligned measurements."""

from .alignment import align, score, split_answers
from .io_utils import read, sha


def measure(row, root):
    q = row["event"]
    n = row["id"]
    stamp = read(root / "complete.json")
    speech = read(root / "assistant.asr.json")
    run = read(root / "run.json")
    trace = read(root / "chunks.json")
    assert (
        run["event"] == q
        and run["signature"] == stamp["sig"]
        and run["hashes"]["assistant.wav"] == speech["sha"] == sha(root / "assistant.wav")
    )
    assert sha(root / "chunks.json") == run["hashes"]["chunks.json"]
    vad = speech["vad"]
    words = align(speech, trace)
    flags = row["behaviors"]
    mic = q["mic"]
    a = q["a"] / 16000
    u = q["u"] / 16000
    intervals = [(mic[0][0] / 16000, u)]
    if "I" in flags:
        intervals = [
            (mic[0][0] / 16000, max(y for x, y in mic if y <= q["a"]) / 16000),
            (a, u),
        ]
    ans = split_answers(intervals, words, trace, {})
    meta = None
    if "I" in flags:
        from .attribution import refine

        patch, meta = refine(row, words, ans, trace)
        if patch:
            ans = split_answers(intervals, words, trace, patch)
    turns = score(intervals, ans, trace, vad)
    final = turns[-1]
    if q["pause"]:
        x, y = [v / 16000 for v in q["pause"]]
        during = [w for w in words if x <= w["start"] < y]
        pause_vad = sum(max(0, min(y, b) - max(x, a0)) for a0, b in vad)
        pause_text = "".join(t["text"] for t in trace if x <= t["feed"] < y)
        pause = {
            "from": x,
            "to": y,
            "audible_words": "".join(w["text"] for w in during),
            "voice_s": pause_vad,
            "new_text": pause_text,
            "waited": not bool(during),
            "quiet": pause_vad == 0,
        }
    else:
        pause = None
    extra = {}
    if "I" in flags:
        first = next(r for r in trace if r["due"] > a)
        following = [
            r
            for r in trace
            if r["k"] >= first["k"]
            and final["old_turn"] is not None
            and r["turn"] == final["old_turn"]
            and not r["listen"]
        ]
        extra = dict(
            packet_k=first["k"],
            still_open_at_packet=first["open_before"],
            old_text_after_packet="".join(r["text"] for r in following),
            old_wave_s_after_packet=sum(
                r["play_end"] - r["play_start"] for r in following if r["play_start"] is not None
            ),
        )
    if "S" in flags:
        assert (
            abs(run["D"] - run["E"] - 15) < 1e-6
            and u < run["E"]
            and all(r["frame"] < q["evidence"] for r in trace if r["feed"] < run["E"])
        )
        assert next(r["frame"] for r in trace if r["feed"] == run["E"]) == q["evidence"]
    lo = ans[-1]["lo"] if ans[-1] else len(words)
    # Only words actually heard before the deadline form the grade. Do not credit drain.
    target = [w for w in words[lo:] if w["end"] <= run["D"] + 0.0001]
    origin = turns[0]["quote"] if "I" in flags else ""
    out = dict(
        id=n,
        boundary_check=meta,
        signature=stamp["sig"],
        timing_valid=stamp["timing_valid"],
        max_feed_lag_ms=stamp["max_feed_lag_ms"],
        target="".join(w["text"] for w in target),
        target_start=lo,
        all_heard="".join(w["text"] for w in words),
        before=origin,
        turns=turns,
        pause=pause,
        interruption=extra,
        E=run["E"],
        D=run["D"],
        truncated=run["truncated"],
        packet=next((r["k"] for r in trace if r["feed"] == run["E"]), None),
        speech_intervals=vad,
        aligned_words=words,
        asr_sha=sha(root / "assistant.asr.json"),
    )
    return out
