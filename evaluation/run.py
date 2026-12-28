"""VisualFD-Bench. Run from the repository root with Python 3.9+."""

import argparse
import json
import os
import re
from pathlib import Path

import release
from duplex.inputs import protocol
from duplex.io_utils import read, sha
from metrics import MAX_LAG_MS, project, summarize, write_csv


def selection(args):
    rows = [json.loads(s) for s in release.lines("metadata/metadata.jsonl", args.data)]
    if args.ids:
        missing = set(args.ids) - {r["dialogue_id"] for r in rows}
        if missing:
            raise ValueError("Unknown dialogue IDs: " + ", ".join(sorted(missing)))
        rows = [r for r in rows if r["dialogue_id"] in args.ids]
    for row in rows:
        task = protocol(row, getattr(args, "inputs", None) or args.data / "inputs")
        for model in args.model:
            yield row, task, args.out / model / row["dialogue_id"]


def check_run(task, dst):
    meta = read(dst / "run.json")
    stamp = read(dst / "complete.json")
    if (
        stamp["sig"] != meta["signature"]
        or stamp["model"] != dst.parent.name
        or meta["event"] != task["event"]
        or meta["config"]["prompt"] != task["system"]
    ):
        raise ValueError(f"Mismatched run {dst}")
    for name in ("assistant.wav", "chunks.json"):
        if sha(dst / name) != meta["hashes"][name]:
            raise ValueError(f"Modified artifact in {dst}: {name}")
    return meta["config"]["model"]


def experiment(args):
    jobs = list(selection(args))
    if args.step == "play":
        from duplex.play import play

        return play(args.checkpoint, args.model[0], args.data, jobs, MAX_LAG_MS)
    rows = []
    identities = {}
    for row, task, dst in jobs:
        model = dst.parent.name
        fingerprint = check_run(task, dst)
        if identities.setdefault(model, fingerprint) != fingerprint:
            raise ValueError("A model label must refer to a single checkpoint")
        if args.step == "asr":
            from duplex.listen import transcribe

            transcribe(dst / "assistant.wav", row["language"])
        elif args.step == "grade":
            from duplex.grade import grade

            os.environ["VISUALFD_JUDGE_CACHE"] = str(args.out / "judge_cache")
            grade(dst, task)
        elif args.step == "report":
            timing = read(dst / "timing.json")
            if timing["signature"] != read(dst / "complete.json")["sig"] or timing[
                "asr_sha"
            ] != sha(dst / "assistant.asr.json"):
                raise ValueError(f"Stale timing in {dst}. Run grade again.")
            rows.append(project(row, model, timing, read(dst / "grade.json")))
    if rows:
        scores = list(summarize(rows, args.model))
        args.report_dir.mkdir(parents=True, exist_ok=True)
        write_csv(args.report_dir / "trials.csv", rows)
        write_csv(args.report_dir / "metrics.csv", scores)
        print("Saved", len(rows), "trials to", args.report_dir)


def main():
    if not __debug__:
        raise SystemExit("Run without -O so that timing and alignment checks stay enabled.")
    parser = argparse.ArgumentParser(description=__doc__)
    steps = parser.add_subparsers(dest="step", required=True)
    examples = steps.add_parser("examples", help="inspect three bilingual cases offline")
    examples.add_argument("--lang", choices=["zh", "en"])
    verify = steps.add_parser(
        "verify", help="recompute the published results using the standard library"
    )
    verify.add_argument("--data", type=Path, help="local release directory instead of Hugging Face")
    for stage, help_text in [
        ("play", "run a local CUDA duplex checkpoint"),
        ("asr", "transcribe timestamped model speech"),
        ("grade", "grade with a local judge"),
        ("report", "aggregate a matched set of completed runs"),
    ]:
        p = steps.add_parser(stage, help=help_text)
        p.add_argument("--data", type=Path, default=Path("downloads/bench"))
        p.add_argument("--out", type=Path, default=Path("downloads/runs"))
        p.add_argument("--model", nargs="+" if stage == "report" else 1, required=True)
        p.add_argument("--ids", nargs="+", help="e.g. zh_L01 en_H01 zh_S001. Default: all 300.")
        if stage in ("grade", "play"):
            p.add_argument("--inputs", type=Path, help="frame root, default DATA/inputs")
        if stage == "play":
            p.add_argument("--checkpoint", type=Path, required=True)
        if stage == "report":
            p.add_argument("--report-dir", type=Path, default=Path("downloads/report"))
    args = parser.parse_args()
    if args.step == "examples":
        return release.show(args.lang)
    if args.step == "verify":
        return release.verify(args.data)
    if len(set(args.model)) != len(args.model) or any(
        not re.fullmatch("[a-zA-Z0-9][a-zA-Z0-9_.-]*", m) for m in args.model
    ):
        parser.error("Use distinct model labels without path separators")
    if args.step == "report" and args.report_dir.resolve() == (args.data / "results").resolve():
        parser.error("Choose a report directory outside the published results")
    experiment(args)


if __name__ == "__main__":
    main()
