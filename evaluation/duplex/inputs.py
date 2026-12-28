"""Translate a released QA record into the timing and grading protocol."""

import io
from pathlib import Path

from .io_utils import digest, sha

RATE = 16000
FLAGS = {"user_interruption": "I", "user_self_revision": "H", "assistant_self_revision": "S"}


def protocol(row, inputs):
    flag = FLAGS[row["behavior"]]
    event = row["event"]
    mic = [[turn["user"]["start_sample"], turn["user"]["end_sample"]] for turn in row["turns"]]
    facts = row["reference_facts"]
    pause = [mic[0][1], mic[1][0]] if flag == "H" else None
    # User tasks use frame 13 as a guard against early session termination.
    # Only assistant revisions use the arrival time as a scoring anchor.
    marker = event["evidence_frame_index"] if flag == "S" else 13
    ev = dict(
        case=row["scenario_id"],
        seed=row["seed"],
        s=round(event["packet_origin_sec"] * RATE),
        a=round(event["target_turn_start_sec"] * RATE),
        u=round(event["user_end_sec"] * RATE),
        t=round(row["video_duration_sec"] * RATE),
        mic=mic,
        pause=pause,
        last=row["frame_count"] - 1,
        evidence=marker,
        deadline=event["evaluation_deadline_sec"],
    )
    name = Path(row["frames_path"])
    if name.is_absolute() or ".." in name.parts or ev["u"] != mic[-1][1]:
        raise ValueError(row["dialogue_id"])
    return dict(
        id=row["scenario_id"],
        lang=row["language"],
        flags=flag,
        behaviors=[flag],
        question=row["question"],
        clean_question=row["target_question"],
        opening=row["turns"][0]["user"]["text"] if flag == "I" else "",
        evidence=row["evidence_frame_indices"],
        facts=facts,
        initial_rule=facts[0] if flag == "S" else "",
        final_rule=facts[-1] if flag == "S" else "",
        system=row["system_prompt"],
        event=ev,
        user_sha=row["audio_sha256"],
        video_sha=name.stem,
        path=inputs / name,
    )


def load_media(row, task, archive):
    import numpy as np
    import soundfile as sf

    raw = archive.read(row["audio_path"])
    if digest(raw) != task["user_sha"] or sha(task["path"]) != task["video_sha"]:
        raise ValueError("Input hash mismatch for " + row["dialogue_id"])
    audio, sr = sf.read(io.BytesIO(raw), dtype="float32")
    if sr != RATE or audio.ndim != 1 or audio[task["event"]["u"] :].any():
        raise ValueError("Invalid user track")
    with np.load(task["path"], allow_pickle=False) as npz:
        return audio, npz["rgb"], npz["pts"]
