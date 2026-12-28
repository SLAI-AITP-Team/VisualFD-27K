<h1 align="center"><img src="docs/logo.svg" width="34" alt=""> VisualFD-27k</h1>

<p align="center">
  <strong>Building 27k-Hour Audio-Visual Full-Duplex Dialogue<br>with Realization-Guided Vision–Speech Rollout</strong><br>
  <span>AI Training Platform Team</span> · <span>Shenzhen Loop Area Institute</span><br>
  <strong>English</strong> · <a href="README_zh.md">简体中文</a>
</p>

<p align="center">
  <a href="https://jjjjiaozi.github.io/VisualFD-27K-demo/"><img src="assets/project.svg" alt="Project page"></a>
  <a href="https://huggingface.co/datasets/HIT-TMG/VisualFD-27k"><img src="assets/huggingface.svg" alt="Hugging Face dataset"></a>
  <img src="assets/paper.svg" alt="Paper coming soon">
</p>

<p align="center">
  <a href="https://jjjjiaozi.github.io/VisualFD-27K-demo/#examples"><strong>Demos</strong></a> &emsp;
  <a href="https://jjjjiaozi.github.io/VisualFD-27K-demo/#dataset">Overview</a> &emsp;
  <a href="#method">Method</a> &emsp;
  <a href="#results">Results</a> &emsp;
  <a href="evaluation/README.md">Evaluation</a> &emsp;
  <a href="#try-one-dialogue">Quickstart</a> &emsp;
  <a href="CITATION.cff">Citation</a>
</p>

<p align="center">
  <span><strong>27.3K</strong> hours</span> &nbsp; · &nbsp; <span><strong>597,705</strong> synthetic dialogues</span> &nbsp; · &nbsp; <span><strong>300,908</strong> real-world videos</span>
</p>

**VisualFD-27k** pairs real-world videos with full-duplex dialogues in Chinese and English. **80.8%** of dialogues include a user interruption or a mid-utterance self-revision by either speaker. **95.5%** of user interruptions involve visual cues.

[![Figure 1. Two users follow the same video. The timeline shows a user revising a question and later interrupting the assistant.](docs/media/dialogue-timeline.svg)](docs/media/dialogue-timeline.svg)

**Figure 1 · One video, two conversations.** Seeing a glass press into the dough, the user revises a question mid-sentence. When the red filling appears at **65.0 s**, the user interrupts at **65.4 s** and the assistant stops at **66.3 s**.

## Method

[![Figure 2 · How Visual-FD aligns visual events with speech](docs/media/synthesis-framework.svg)](docs/media/synthesis-framework.svg)

**Figure 2 · How Visual-FD aligns visual events with speech.** When the red filling appears in Figure 1, the user has heard only part of the assistant’s reply. Word timestamps tell Visual-FD exactly which words the user has heard by then.

1. **Select videos.** Choose scenes that viewers can follow without the original soundtrack and that unfold at a pace suited to conversation.
2. **Build context for each speaker.** Combine recent frames with earlier event summaries. Tailor the user’s view to their persona and give the assistant the reference descriptions.
3. **Generate dialogue as the video unfolds.** Align spoken words with video frames. At each visual change, preserve what has already been said and decide whether to continue, interrupt, or revise.

## Results

### VisualFD-Bench

[**Evaluation, three examples and release results**](evaluation/README.md) · [Bilingual benchmark](https://huggingface.co/datasets/HIT-TMG/VisualFD-Bench)

After fine-tuning **MiniCPM-o 4.5** on VisualFD-27k, the assistant stopped within 2.5 seconds on 28 of 55 eligible interruptions, up from 16. It also covered more revised requests and corrected more answers while still speaking.

The reviewed development set covers 150 scenarios in Mandarin and English (300 trials). Finetune reports the better pooled result from two checkpoints for each metric, except for successful revision latency. Gains are in percentage points (pp).

<a href="assets/visualfd-bench.en.png">
<picture>
  <source media="(max-width: 760px)" srcset="assets/visualfd-bench.en.mobile.png">
  <img src="assets/visualfd-bench.en.png" width="100%" alt="Before and after fine-tuning. Interruption success rose from 29.09% to 50.91%, revised intent coverage from 70.00% to 81.00%, and same-turn assistant revision success from 0.00% to 10.20%.">
</picture>
</a>

**Response quality and timing.** After users revised a question, answer quality rose from 3.48 to 3.72 out of 5 and premature replies fell from 64.58% to 34.38%. On 81 comparable trials, the mean time from the end of the question to the first substantive answer rose from 2.65 to 3.18 seconds.

<details>
<summary><strong>View all 12 VisualFD-Bench metrics</strong></summary>

| User interruption | Base | Finetune |
| --- | ---: | ---: |
| Interruption success ↑ | 29.09% | **50.91%** |
| Stop latency ↓ | 2.89 s | **2.53 s** |
| Response quality (1–5) ↑ | 3.58 | **3.73** |

| User self-revision | Base | Finetune |
| --- | ---: | ---: |
| Revised intent coverage ↑ | 70.00% | **81.00%** |
| Premature replies ↓ | 64.58% | **34.38%** |
| Response latency ↓ | **2.65 s** | 3.18 s |
| Response quality (1–5) ↑ | 3.48 | **3.72** |

| Assistant self-revision | Base | Finetune |
| --- | ---: | ---: |
| Revision rate ↑ | 9.18% | **24.49%** |
| Successful revision rate ↑ | 8.16% | **15.31%** |
| Same-turn successful revision rate ↑ | 0.00% | **10.20%** |
| Median latency for successful revisions ↓ | **2.80 s** | 4.51 s |
| Revision quality (1–5) ↑ | 1.94 | **2.21** |

We report median revision latency for the checkpoint with the higher revision success rate. Its median was 4.51 s over 15 successes, compared with 2.80 s over 8 for Base. The other checkpoint had only one success, at 3.85 s.

</details>

### Cross-task generalization

Accuracy improved on all four streaming video benchmarks, with the largest gain on **OVO-Bench**. In speech-only full-duplex interaction, **HumDial-FDBench** scores rose by an average of **11.00 points** across both languages.

| Benchmark | Base | Fine-tuned | Gain |
| --- | ---: | ---: | ---: |
| OVO-Bench | 28.22% | **45.11%** | +16.89 pp |
| OVBench | 28.40% | **31.80%** | +3.40 pp |
| ODV-Bench | 42.05% | **49.23%** | +7.18 pp |
| StreamingBench | 52.81% | **60.34%** | +7.53 pp |
| WorldSense | 27.35% | **39.99%** | +12.64 pp |
| Video-MME (short) | 64.00% | **74.44%** | +10.44 pp |
| HumDial-FDBench (ZH) | 52.20 | **59.30** | +7.10 |
| HumDial-FDBench (EN) | 47.60 | **62.50** | +14.90 |

## Try one dialogue

From the repository root, run either command with Python 3.9 or later.

```bash
# Inspect the bundled sample offline
python3 scripts/inspect_sample.py

# Stream one English record without audio
python3 scripts/download_hf.py \
  --language en --limit 1
```

In the [sample dialogue](schema/sample_dialogue.json), the two turns overlap by **934 ms**. Compare `text_full` with `text_spoken` to see where the assistant stopped.

[**Download the dataset**](https://huggingface.co/datasets/HIT-TMG/VisualFD-27k/tree/main) · [Field guide and audio examples](schema/DATA_CARD.md) · [Run the project page locally](DEPLOYMENT.md)

The release includes metadata and synthesized speech. Obtain source videos separately. This repository has no declared license. Check the terms for code, annotations, videos, and voices before redistribution.
