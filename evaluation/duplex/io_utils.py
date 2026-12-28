"""Atomic artifacts and content-addressed provenance."""

import hashlib
import json
import os
import tempfile
from pathlib import Path


def read(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def save(path, obj):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=path.parent, delete=False) as f:
        json.dump(obj, f, ensure_ascii=False, indent=2, allow_nan=False)
        f.write("\n")
    os.replace(f.name, path)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def fingerprint(obj):
    return digest(json.dumps(obj, sort_keys=True, ensure_ascii=False, allow_nan=False).encode())


def sha(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()


def checkpoint(path):
    """Local checkpoint identity, including weights' file metadata and configuration."""
    p = Path(path).resolve()
    return fingerprint(
        [
            str(p),
            [
                (
                    str(x.relative_to(p)),
                    x.stat().st_size,
                    x.stat().st_mtime_ns,
                    sha(x) if x.suffix in {".json", ".py"} else None,
                )
                for x in sorted(p.rglob("*"))
                if x.is_file()
            ],
        ]
    )
