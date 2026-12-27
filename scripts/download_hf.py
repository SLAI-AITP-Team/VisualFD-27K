"""Stream a few records or download one verified release file. Python 3.9+."""
import argparse
import hashlib
import json
import os
import sys
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.request import urlopen

REVISION = "5419ea7edbeb745f0da156a87507d59e719771d4"
BASE = f"https://huggingface.co/datasets/HIT-TMG/VisualFD-27k/resolve/{REVISION}/"


def download(name, root):
    with urlopen(BASE + "dataset.json", timeout=60) as stream:
        manifest = json.load(stream)
    files = manifest["metadata"] + manifest["modalities"]["speech"]["packages"]
    item = next((entry for entry in files if entry["path"] == name), None)
    if not item or ".." in Path(name).parts or Path(name).is_absolute():
        raise ValueError("Choose a metadata file or speech ZIP listed in dataset.json")
    target = root / name
    if target.exists():
        raise FileExistsError(target)
    target.parent.mkdir(parents=True, exist_ok=True)
    digest = hashlib.sha256()
    print(f"Downloading {name} ({item['bytes']:,} bytes)", file=sys.stderr)
    with urlopen(BASE + name, timeout=120) as stream:
        temp = NamedTemporaryFile(dir=target.parent, delete=False)
        path = Path(temp.name)
        try:
            with temp:
                for chunk in iter(lambda: stream.read(1024 * 1024), b""):
                    digest.update(chunk)
                    temp.write(chunk)
            if path.stat().st_size != item["bytes"] or digest.hexdigest() != item["sha256"]:
                raise ValueError("Size or SHA-256 mismatch")
            os.link(path, target)
        finally:
            path.unlink(missing_ok=True)
    print(target)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--language", choices=["en", "zh"])
    parser.add_argument("--limit", type=int, help="number of matching rows (default 1)")
    parser.add_argument("--file", help="download a complete metadata file or speech ZIP")
    parser.add_argument("--output-dir", type=Path, default=Path.home()/".cache"/"visualfd")
    args = parser.parse_args()
    if args.file:
        if args.language or args.limit is not None:
            parser.error("--file downloads whole files and cannot filter rows")
        download(args.file, args.output_dir)
        return
    remaining = 1 if args.limit is None else args.limit
    if remaining < 1:
        parser.error("--limit must be positive")
    with urlopen(BASE + "metadata/metadata.jsonl", timeout=60) as stream:
        for line in stream:
            record = json.loads(line)
            if args.language and record["language"] != args.language:
                continue
            print(json.dumps(record, ensure_ascii=False))
            remaining -= 1
            if not remaining:
                return
    raise ValueError(f"Reached end of metadata with {remaining} rows still requested")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError) as error:
        sys.exit(str(error))
