"""Replay a selection on a local MiniCPM-o compatible duplex model."""

import time
from zipfile import ZipFile

from .audio import resample
from .clocked import load_model, run
from .inputs import load_media
from .io_utils import checkpoint, fingerprint, read, save, sha

MAX_ATTEMPTS = 4


def play(checkpoint_dir, model_name, root, jobs, max_lag_ms):
    voice_path = checkpoint_dir / "assets/HT_ref_audio.wav"
    voice = resample(voice_path)
    base = dict(
        model=checkpoint(checkpoint_dir),
        name=model_name,
        voice=sha(voice_path),
        decode="sampling",
        clock="wall",
    )
    model = load_model(checkpoint_dir)
    with ZipFile(root / "speech/speech-00001-of-00001.zip") as archive:
        for row, task, dst in jobs:
            if (dst / "run.json").exists() or (dst / "complete.json").exists():
                raise FileExistsError(f"Use a separate output directory for this trial: {dst}")
            revision = task["flags"] == "S"
            ev = task["event"]
            config = dict(base, prompt=task["system"], window=15 if revision else None)
            sig = fingerprint([config, ev, task["user_sha"], task["video_sha"]])
            # Only the microphone, current frames and prompt enter the model.
            user, rgb, pts = load_media(row, task, archive)
            for attempt in range(1, MAX_ATTEMPTS + 1):
                run(
                    model,
                    voice,
                    ev,
                    user,
                    rgb,
                    pts,
                    dst,
                    ev["seed"],
                    config,
                    sig,
                    revision,
                    voice_path,
                )
                trace = read(dst / "chunks.json")
                meta = read(dst / "run.json")
                lag = max((x["feed"] - x["due"]) * 1000 for x in trace if not x["drain"])
                valid = lag <= max_lag_ms
                save(
                    dst / "complete.json",
                    dict(
                        id=dst.name,
                        model=model_name,
                        sig=sig,
                        max_feed_lag_ms=lag,
                        timing_valid=valid,
                        attempt=attempt,
                        E=meta["E"],
                        stop=meta["stop"],
                        truncated=meta["truncated"],
                    ),
                )
                print(dst.name, "attempt", attempt, "max lag (ms)", round(lag, 3), flush=True)
                if valid or attempt == MAX_ATTEMPTS:
                    break
                backup = dst.parent / "late" / dst.name
                backup.mkdir(parents=True, exist_ok=True)
                dst.rename(backup / str(time.time_ns()))
