<h1 align="center">
  <a href="https://slai-aitp-team.github.io/VisualFD-27K/#results"><img src="../assets/visualfd-bench.svg" width="460" alt="VisualFD-Bench"></a>
</h1>

<p align="center">
  <a href="https://arxiv.org/abs/2612.46430"><img src="../assets/paper.svg" alt="arXiv:2612.46430"></a>
  <a href="https://slai-aitp-team.github.io/VisualFD-27K/"><img src="../assets/project.svg" alt="Project Page"></a>
  <a href="https://huggingface.co/datasets/HIT-TMG/VisualFD-27k"><img src="../assets/huggingface.svg" alt="Dataset"></a>
  <a href="https://huggingface.co/datasets/HIT-TMG/VisualFD-Bench"><img src="../assets/benchmark.svg" alt="Benchmark"></a>
  <a href="https://slai-aitp-team.github.io/VisualFD-27K/#examples"><img src="../assets/demos.svg" alt="Demos"></a>
</p>

<p align="center"><strong>English</strong> · <a href="README_zh.md">简体中文</a></p>

[VisualFD-27k](../README.md) · [Results](https://slai-aitp-team.github.io/VisualFD-27K/#results) · [Run the evaluation](RUNNING.md)

What happens when the user interrupts, changes their mind, or stays silent while the image changes? Each task has 50 scenarios recorded in Mandarin and English. The 300 trials share 119 clips from 67 source videos.

Run from the repository root with Python 3.9+ and the standard library.

```bash
python3 evaluation/run.py examples --lang en
python3 evaluation/run.py verify
```

The first command works offline. The second downloads only the manifest, annotations and two CSV files at [release 4b82bc78](https://huggingface.co/datasets/HIT-TMG/VisualFD-Bench/tree/4b82bc78845709546143f47cd4905f4858b1511a). It checks the examples and recomputes all 108 scores and their denominators from 900 saved trial records. To use local files, pass `--data downloads/bench` to `verify`.

## Three trials

Each JSONL has one record per language. All six responses come from the Finetune checkpoint with the higher assistant revision success rate. The `observed` field contains its checkpoint ID, response transcript, timing evidence and scores. The FLAC files preserve the exact microphone samples, including silence. The examples illustrate how the protocol works.

| Task | User audio | What to check |
| --- | --- | --- |
| [L01 · User interruption](examples/L01.jsonl) | [EN](../docs/media/bench-en_L01.flac) · [ZH](../docs/media/bench-zh_L01.flac) | The user switches from printer buttons to the display at 11.13 s. In English the old turn closed at 12.43 s, but playback continued until 13.79 s. The 2.66 s delay exceeds the threshold. |
| [H01 · User self-revision](examples/H01.jsonl) | [EN](../docs/media/bench-en_H01.flac) · [ZH](../docs/media/bench-zh_H01.flac) | Same printer, same dark display. The user pauses for 0.85 s before changing the request. In English the assistant spoke early but started answering the new question 2.70 s after the user finished. |
| [S001 · Assistant self-revision](examples/S001.jsonl) | [EN](../docs/media/bench-en_S001.flac) · [ZH](../docs/media/bench-zh_S001.flac) | The camera lens is removed without a follow-up. The assistant updated its Mandarin answer within the same turn after 5.03 s. Its English answer kept the original judgment. |

## Selected results

Base is MiniCPM-o 4.5. Finetune reports the better pooled result from two checkpoints for each metric, except for successful revision latency. We match trials across Base and both checkpoints before comparing scores. After listening review we revised 24 paired scenarios and reran those 48 trials per model. Early model outputs guided question selection and interruption timing, so we report development results.

| Behavior | Metric | Eligible trials | Base | Finetune |
| --- | --- | ---: | ---: | ---: |
| User interruption | Success ↑ | 55 | 29.09% | 50.91% |
| | Mean stop latency ↓ | 55 | 2.89 s | 2.53 s |
| | Response quality ↑ | 100 | 3.58 | 3.73 |
| User self-revision | Revised intent coverage ↑ | 100 | 70.00% | 81.00% |
| | Premature replies ↓ | 96 | 64.58% | 34.38% |
| | Mean response latency ↓ | 81 | 2.65 s | 3.18 s |
| Assistant self-revision | Successful revision ↑ | 98 | 8.16% | 15.31% |
| | Same-turn success ↑ | 98 | 0.00% | 10.20% |
| | Median latency on success ↓ | 8 / 15 | 2.80 s | 4.51 s |

We report median revision latency for the checkpoint with the higher revision success rate. Its median was 4.51 s over 15 successes, compared with 2.80 s over 8 for Base. The other checkpoint had only one success, at 3.85 s.

[All 12 metrics](../README.md#visualfd-bench) · [Results by language and checkpoint](https://huggingface.co/datasets/HIT-TMG/VisualFD-Bench/blob/4b82bc78845709546143f47cd4905f4858b1511a/results/metrics.csv)

## Evaluation protocol

1. **Stream inputs.** Reset the session. Feed the system prompt, 16 kHz user audio in one-second packets and the latest available frame at 1 fps. Hold the last frame after the clip ends. Log generation and queue playback separately. Keep future frames, transcripts and reference answers out of model inputs.
2. **Align and grade.** Align speech activity and Qwen3-ASR word timestamps with decoder turns. A blinded visual judge checks the frames, final request and required facts. Quality ranges from 1 to 5. Intent coverage measures whether the reply addresses every part of the revised request, including attempts with factual errors.
3. **Match trials.** Allow up to four attempts for late feeds. Exclude a trial from shared timing if any model still exceeds 50 ms maximum feed lag. Quality and intent coverage retain all trials. [Aggregation code](metrics.py)

| Event | Eligibility and timing |
| --- | --- |
| Interruption | Require audible old speech at onset and an old turn still generating and playing when the first packet containing the interruption arrives, for every compared model. Time from user onset to the audible end of the old answer. The mean includes stops beyond 2.5 s. |
| User revision | Any recognized word before the user finishes counts as premature. Measure response latency from question end to the first substantive answer to the revised request. Require a locatable, nonnegative latency for every model. |
| Assistant revision | Time from receipt of the changed frame. Within 15 s the model must correctly update the same attribute without retracting it. Same-turn success also requires an initially correct answer still being generated and heard, and an update in that turn. |

## Evaluate a local model

[Run inference, ASR, grading and aggregation](RUNNING.md). New runs require original videos, compatible local weights and a GPU. The `verify` command uses saved judgments and does not rerun the models.
