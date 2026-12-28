"""Independent speech recognition on separated audio tracks, without the intended text."""

import hashlib
import os

import torch
from qwen_asr import Qwen3ASRModel

from .audio import group_spans, load_speech, resample, speech_spans
from .io_utils import save

options = dict(dtype=torch.bfloat16, device_map=os.environ.get("ASR_DEV", "cuda:0"))
aligner = os.environ["ALIGNER"]
model = Qwen3ASRModel.from_pretrained(
    os.environ["ASR"],
    **options,
    max_inference_batch_size=4,
    max_new_tokens=256,
    forced_aligner=aligner,
    forced_aligner_kwargs=options,
)
vad = load_speech()


def transcribe(
    f,
    lang="zh",
):
    x = resample(f)
    spans = speech_spans(*vad, x)
    result = dict(vad=spans, sha=hashlib.sha256(f.read_bytes()).hexdigest(), segments=[])
    for a, b in group_spans(spans):
        lo = max(0, round((a - 0.12) * 16000))
        y = x[lo : round((b + 0.12) * 16000)]
        pred = model.transcribe(
            audio=(y, 16000),
            language=None if lang == "en" else "Chinese",
            return_time_stamps=True,
        )[0]
        words = [
            dict(
                text=w.text,
                start=round(lo / 16000 + w.start_time, 4),
                end=round(lo / 16000 + w.end_time, 4),
            )
            for w in pred.time_stamps or []
        ]
        result["segments"].append(
            dict(start=a, end=b, text=pred.text, language=pred.language, words=words)
        )
    print(f, [s["text"] for s in result["segments"]], flush=True)
    save(f.with_suffix(".asr.json"), result)
