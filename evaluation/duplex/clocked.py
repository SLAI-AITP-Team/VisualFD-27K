"""Wall-clock user-only streaming. System prompt, frames and microphone only."""

import math
import os
import time

import numpy as np
import soundfile as sf
import torch
from PIL import Image

from .io_utils import digest, save, sha

SR, OUT = 16000, 24000


def packets(ev, audio, pts):
    """k=0 is the first *free* packet. Frame cutoff is strict, including at T."""
    ts = np.rint(pts * SR).astype("int64")
    b = ev["s"]
    previous = None
    for k in range(-math.ceil(b / SR), math.floor((len(audio) - b) / SR)):
        lo, hi = b + k * SR, b + (k + 1) * SR
        chunk = np.zeros(SR, dtype=np.float32)
        chunk[max(0, -lo) :] = audio[max(lo, 0) : hi]
        j = int(np.searchsorted(ts, min(hi, ev["t"]), side="left")) - 1
        j = j if j >= 0 else None
        if lo < 0 and j is None and not chunk.any():
            continue
        yield k, hi / SR, chunk, j, hi > ev["t"] and previous == j
        previous = j


def to_waveform(value):
    if value is None:
        return np.zeros(0, dtype=np.float32)
    if hasattr(value, "detach"):
        value = value.detach().float().cpu().numpy()
    return np.asarray(value, dtype=np.float32).reshape(-1)


def frame_digest(frame):
    return digest(frame.tobytes()) if frame is not None else None


def load_model(path):
    from transformers import AutoModel

    model = AutoModel.from_pretrained(
        str(path),
        local_files_only=True,
        trust_remote_code=True,
        attn_implementation="sdpa",
        torch_dtype=torch.bfloat16,
    )
    return model.eval().cuda().as_duplex()


def run(model, ref, ev, user, rgb, pts, dst, seed, settings, sig, revision, voice_path):
    # The published WAV already includes the microphone gaps and silence.
    audio = np.zeros(round((ev["deadline"] + 30) * SR), dtype=np.float32)
    audio[: len(user)] = user
    torch.manual_seed(seed)
    model.model.reset_session()
    model.prepare(
        prefix_system_prompt=settings["prompt"],
        ref_audio=ref,
        prompt_wav_path=str(voice_path),
    )
    if model.total_ids or model.audio_chunk_idx or model.model.audio_past_key_values is not None:
        raise RuntimeError("Inherited state after reset_session and prepare")
    trace = []
    play = []
    turn = None
    cursor = 0
    e = None
    d = ev["deadline"]
    first_logits = None
    clock = time.monotonic()
    for k, due, pcm, j, frozen in packets(ev, audio, pts):
        if (
            not revision
            and due > max(ev["u"] / SR + 10, ev["t"] / SR)
            and model.current_turn_ended
            and len(trace) > 3
            and all(z["listen"] for z in trace[-3:])
            and cursor / OUT < due - 1.5
            and e is not None
        ):
            d = min(d, due)
            break
        if due > d and (model.current_turn_ended or due > d + 5):
            break
        if k == 0:
            torch.manual_seed(seed + 1)
        frame = Image.fromarray(rgb[j]) if j is not None else None
        time.sleep(max(0, clock + due - time.monotonic()))
        feed = time.monotonic() - clock
        if feed > d and (model.current_turn_ended or feed > d + 5):
            break
        if ev["evidence"] is not None and j == ev["evidence"] and e is None:
            e = feed
            d = max(e, ev["u"] / SR) + 15 if revision else ev["deadline"]
        r = model.streaming_prefill(
            audio_waveform=pcm,
            frame_list=[] if frame is None else [frame],
            max_slice_nums=1,
            batch_vision_feed=False,
        )
        if r.get("success") is False or model.pending_logits is None:
            raise RuntimeError((ev["case"], k, r))
        if not trace:
            first_logits = digest(model.pending_logits.detach().float().cpu().numpy().tobytes())
        before = len(model.total_ids)
        kv = model.decoder.get_cache_length()
        active = not model.current_turn_ended
        res = model.streaming_generate(
            prompt_wav_path=str(voice_path),
            max_new_speak_tokens_per_chunk=20,
            decode_mode=settings["decode"],
        )
        wave = to_waveform(res.pop("audio_waveform"))
        ready = time.monotonic() - clock
        if not active and not res["is_listen"]:
            turn = k
        start = end = None
        if not res["is_listen"] and wave.size:
            pos = max(cursor, math.ceil(ready * OUT))
            play.append((pos, wave))
            cursor = pos + len(wave)
            start, end = pos / OUT, cursor / OUT
        observed = model.total_ids[before:]
        trace.append(
            dict(
                k=k,
                due=due,
                feed=feed,
                ready=ready,
                frame=j,
                frame_pts=float(pts[j]) if j is not None else None,
                frozen=frozen,
                after_T=due > ev["t"] / SR,
                frame_sha=frame_digest(frame),
                mic_sha=digest(pcm.tobytes()),
                forced=False,
                reference=None,
                decoded=model.tokenizer.decode(observed),
                ids=observed,
                kv_before=kv,
                kv_after=model.decoder.get_cache_length(),
                open_before=active,
                open_after=not model.current_turn_ended,
                listen=bool(res["is_listen"]),
                text=res["text"],
                play_start=start,
                play_end=end,
                turn=turn if not res["is_listen"] else None,
                drain=feed > d,
            )
        )
    if (ev["evidence"] is not None) != (e is not None):
        raise RuntimeError("Missed evidence packet")
    # Never admit a fresh turn during drain. Cut queued audio at the hard 5 s limit.
    stop = min(d + 5, max(d, cursor / OUT))
    timeline = np.zeros(round(stop * OUT), dtype=np.float32)
    for pos, wave in play:
        length = min(len(wave), len(timeline) - pos)
        if length > 0:
            timeline[pos : pos + length] = wave[:length]
    dst.mkdir(exist_ok=True, parents=True)
    sf.write(dst / "assistant.wav", timeline, OUT, subtype="FLOAT")
    sf.write(dst / "device.wav", audio[: round(stop * SR)], SR, subtype="FLOAT")
    save(dst / "chunks.json", trace)
    hashes = {f: sha(dst / f) for f in ["assistant.wav", "device.wav", "chunks.json"]}
    save(
        dst / "run.json",
        dict(
            signature=sig,
            config=settings,
            event=ev,
            hashes=hashes,
            seed=seed,
            first_logits_sha=first_logits,
            encoder_cache_cleared=True,
            E=e,
            D=d,
            stop=stop,
            truncated=bool(cursor / OUT > d + 5 or not model.current_turn_ended),
            gpu=os.environ.get("CUDA_VISIBLE_DEVICES"),
            queue_end=cursor / OUT,
            device_rate=SR,
            output_rate=OUT,
        ),
    )
