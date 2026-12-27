"""Read a single JSON dialogue, or the first row of a JSONL file."""
import argparse
import json
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path", nargs="?", type=Path,
                        default=Path(__file__).resolve().parents[1]/"schema"/"sample_dialogue.json")
    args = parser.parse_args()
    with args.path.open(encoding="utf-8") as stream:
        record = json.loads(stream.readline()) if args.path.suffix == ".jsonl" else json.load(stream)
    print(record["dialogue_id"], record["language"], record["audio_duration_sec"], "s")
    print(record["speech_archive"])
    turns = record["turns"]
    for index, turn in enumerate(turns):
        for role in ("user", "assistant"):
            part = turn.get(role)
            if not part:
                continue
            text = part.get("text_spoken") or part.get("text", "")
            print(f'{part["start"]:7.3f}–{part["end"]:7.3f}  {role}: {text}')
            if role == "assistant" and part.get("is_ai_been_interrupted"):
                print("  Interrupted")
                if part.get("text_full"):
                    print("  Planned:", part["text_full"])
                if index + 1 < len(turns):
                    following = turns[index + 1]["user"]
                    overlap = min(part["end"], following["end"]) - max(part["start"], following["start"])
                    print("  Turn overlap:", round(max(0, overlap) * 1000), "ms")


if __name__ == "__main__":
    main()
