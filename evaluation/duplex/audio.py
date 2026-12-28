import soundfile as sf

RATE = 16000


def load_speech():
    from silero_vad import get_speech_timestamps, load_silero_vad

    return load_silero_vad(onnx=True), get_speech_timestamps


def speech_spans(vad, detector, audio):
    import torch

    markers = detector(
        torch.from_numpy(audio),
        vad,
        sampling_rate=RATE,
        threshold=0.50,
        min_speech_duration_ms=150,
        min_silence_duration_ms=220,
        speech_pad_ms=30,
    )
    return [[m["start"] / RATE, m["end"] / RATE] for m in markers]


def resample(path):
    from math import gcd

    from scipy.signal import resample_poly

    audio, rate = sf.read(path, dtype="float32", always_2d=True)
    if rate != RATE:
        divisor = gcd(rate, RATE)
        audio = resample_poly(audio, RATE // divisor, rate // divisor, axis=0)
    return audio.mean(axis=1)


def group_spans(spans):
    groups = []
    for start, end in spans:
        if groups and start - groups[-1][1] <= 0.6 and end - groups[-1][0] <= 22:
            groups[-1][1] = end
        else:
            groups.append([start, end])
    return groups
