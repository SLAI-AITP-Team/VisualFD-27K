<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/visualfd-fold.dark.svg">
    <img src="docs/visualfd-fold.light.svg" width="490" alt="VisualFD-27k">
  </picture>
</h1>

<p align="center">
  <strong>Building 27k-Hour Audio-Visual Full-Duplex Dialogue<br>with Streaming Causal Vision–Speech Rollout</strong><br>
  <span>AI Training Platform Team</span> · <span>Shenzhen Loop Area Institute</span><br>
  <strong>English</strong> · <a href="README_zh.md">简体中文</a>
</p>

<p align="center">
  <a href="https://arxiv.org/abs/2612.46430"><img src="assets/paper.svg" alt="arXiv:2612.46430"></a>
  <a href="https://slai-aitp-team.github.io/VisualFD-27K/"><img src="assets/project.svg" alt="Project Page"></a>
  <a href="https://huggingface.co/datasets/HIT-TMG/VisualFD-27k"><img src="assets/huggingface.svg" alt="Dataset"></a>
  <a href="https://huggingface.co/datasets/HIT-TMG/VisualFD-Bench"><img src="assets/benchmark.svg" alt="Benchmark"></a>
  <a href="https://slai-aitp-team.github.io/VisualFD-27K/#examples"><img src="assets/demos.svg" alt="Demos"></a>
</p>

**VisualFD-27k** contains **27.3K hours** of synthesized full-duplex dialogue in Chinese and English. Across nearly **600K dialogues**, speakers decide when to speak and what to say based on the video and speech available at that moment. As the scene changes, users can interrupt the assistant and either speaker can revise what they are saying mid-utterance.

[![Two users watching the same video follow different conversational paths.](docs/media/dialogue-timeline.svg)](docs/media/dialogue-timeline.svg)

**Figure 1 · One video, two conversations.** One viewer revises a question mid-sentence when a glass presses down on the dough. At **65.0 s**, red filling comes into view. The viewer interrupts at **65.4 s**, and the assistant stops at **66.3 s**.

## Resources

| Type | Resource | Access | Description |
| --- | --- | :---: | --- |
| Dataset | **VisualFD-27k** | [![Hugging Face](assets/access-dataset.svg)](https://huggingface.co/datasets/HIT-TMG/VisualFD-27k) | Dialogue metadata, speech archives and video references. |
| Benchmark | **[VisualFD-Bench](evaluation/README.md)** | [![Hugging Face](assets/access-dataset.svg)](https://huggingface.co/datasets/HIT-TMG/VisualFD-Bench) | 300 bilingual examples across three full-duplex tasks. [Results and evaluation protocol](https://slai-aitp-team.github.io/VisualFD-27K/#results) |
| Demo | **Interactive demos** | [![Play demos](assets/access-demos.svg)](https://slai-aitp-team.github.io/VisualFD-27K/#examples) | Five Chinese and five English dialogues with synchronized video, speech and transcripts. |
| Quickstart | **Dialogue metadata** | [![View guide](assets/access-quickstart.svg)](#quickstart) | Download metadata and explore dialogue records. |
| Paper | **VisualFD-27k** | [![PDF](assets/access-paper.svg)](https://arxiv.org/pdf/2612.46430) | Technical report on Visual-FD, the corpus and its evaluation. |

## Dataset

The **300,908 real-world videos** span **19 topics**. We adapt **620K profiles** from [PersonaHub](https://huggingface.co/datasets/proj-persona/PersonaHub) ([CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)) to the videos so that viewers with different interests ask different questions about the same scene.

| Language | Dialogues | Interaction hours | Speech hours |
| --- | ---: | ---: | ---: |
| Chinese | 298,703 | 13,582.9 | 12,255.2 |
| English | 299,002 | 13,735.3 | 12,601.3 |
| **Total** | **597,705** | **27,318.2** | **24,856.5** |

Interaction time includes pauses and counts overlapping speech once. Speech time sums utterance durations across both tracks.

### Interaction characteristics

In **98.1%** of dialogues, the assistant replies at least twice. In **80.8%**, the user interrupts the assistant or either speaker revises an utterance in progress.

| Behavior | Share of dialogues |
| --- | ---: |
| User interruption | 64.05% |
| User self-revision | 46.43% |
| Assistant self-revision | 1.50% |
| Both user interruption and user self-revision | 30.03% |

A dialogue can include multiple behaviors.

### What prompts an interruption?

**95.51% of user interruptions** involve visual cues. When both cues matter, the user interrupts only after seeing the change and hearing the relevant words.

| Trigger | Share of user interruptions |
| --- | ---: |
| Visual cues only | 53.72% |
| Visual and spoken cues | 41.78% |
| Spoken cues only | 4.49% |

## Quickstart

### Data format

Each record contains one conversation. Inside `turns`, user and assistant utterances share a timeline measured in seconds from the start of the video. When the user interrupts, `text_spoken` captures what the assistant actually said. The planned reply in `text_full` may continue beyond that point.

```text
VisualFD-27k/
├── metadata/
│   ├── metadata.jsonl
│   └── metadata.parquet
├── speech/
│   ├── speech-00001-of-00306.zip
│   ├── ...
│   └── speech-00306-of-00306.zip
└── video/
    └── dialogue_video.jsonl
```

### Download a Sample Dialogue

```python
import json
from pathlib import Path
from urllib.request import urlretrieve

repo = "https://raw.githubusercontent.com/SLAI-AITP-Team/VisualFD-27K/main"
path = Path("sample_dialogue.json")
urlretrieve(f"{repo}/schema/sample_dialogue.json", path)

dialogue = json.loads(path.read_text(encoding="utf-8"))
for turn in dialogue["turns"]:
    for role in ("user", "assistant"):
        segment = turn.get(role)
        if segment:
            text = segment.get("text_spoken", segment["text"])
            print(role, segment["start"], segment["end"], text)
```

In the [sample dialogue](schema/sample_dialogue.json), the user starts speaking at **9.360 s** and the assistant stops at **10.294 s**. Their voices overlap for **934 ms**.

### Download Metadata

- [JSONL (6.00 GB)](https://huggingface.co/datasets/HIT-TMG/VisualFD-27k/resolve/5419ea7edbeb745f0da156a87507d59e719771d4/metadata/metadata.jsonl?download=true) for reading one dialogue at a time.
- [Parquet (1.49 GB)](https://huggingface.co/datasets/HIT-TMG/VisualFD-27k/resolve/5419ea7edbeb745f0da156a87507d59e719771d4/metadata/metadata.parquet?download=true) for filtering and analyzing selected columns.

Download and verify the Parquet file from the repository root.

```bash
python3 scripts/download_hf.py --file metadata/metadata.parquet
```

**Audio** · Download the ZIP listed in `speech_archive`. [Field guide and audio example](schema/DATA_CARD.md)

**Video** · Look up `dialogue_id` in `video/dialogue_video.jsonl` and obtain the source video separately.

## Method

[![Visual-FD selects videos, builds role-specific visual contexts and generates speech in sync with visual events.](docs/media/synthesis-framework.svg)](docs/media/synthesis-framework.svg)

**Figure 2 · How Visual-FD generates dialogue.** Visual-FD selects videos that viewers can follow without the original soundtrack and builds a visual context for each speaker from recent frames and summaries of earlier events. During **Streaming Causal Vision–Speech Rollout**, word timestamps reveal how much of the current utterance the listener has heard when the scene changes. The speaker can revise the remaining words without changing what the listener has already heard.

## Evaluation results

### VisualFD-Bench

VisualFD-Bench covers 150 scenarios from 67 videos, with 50 scenarios per task. Each scenario appears in Chinese and English, giving **300 examples**.

On the VisualFD-Bench development set, fine-tuning **MiniCPM-o 4.5** on VisualFD-27k raised interruption success from **29.09% to 50.91%**. The model also tracked changes in user intent more accurately and revised its answers more successfully as scenes changed.

[![VisualFD-Bench results before and after fine-tuning across three tasks](assets/results-visualfd-bench.svg)](assets/results-visualfd-bench.svg)

For each metric, Fine-tuned shows the better of two checkpoints after pooling both languages. Revision latency comes from the checkpoint with the higher revision success rate. Changes in rates are in percentage points.

[Evaluation protocol and bilingual examples](evaluation/README.md) · [Run the evaluation](evaluation/RUNNING.md)

### Cross-task generalization

Accuracy rose on all six video QA benchmarks, with the largest gain on OVO-Bench (**+16.89 percentage points**).

<details open>
<summary>Video Understanding and Interaction</summary>

[![Video Understanding and Interaction](assets/results-video-understanding-and-dialogue.svg)](assets/results-video-understanding-and-dialogue.svg)

</details>

The model handled interruptions and pauses more effectively, gaining **11.00 points** on average across Chinese and English on HumDial-FDBench.

<details open>
<summary>Speech-Only Interaction</summary>

[![Speech-Only Interaction](assets/results-speech-only-interaction.svg)](assets/results-speech-only-interaction.svg)

</details>

## Citation

```bibtex
@misc{wang2026visualfd27kbuilding27khouraudiovisual,
  title={VisualFD-27k: Building 27k-Hour Audio-Visual Full-Duplex Dialogue with Streaming Causal Vision-Speech Rollout},
  author={Kuang Wang and Yunxin Li and Zhaokai Sun and Zhenyu Liu and
          Yitian Rong and Longteng Zhao and Taihua Chen and Xuanyu Zhang and
          Yunrong Ma and Shuhan Zhang and Zhengjun Yue and Baotian Hu and
          Min Zhang and Haizhou Li},
  year={2026},
  eprint={2612.46430},
  archivePrefix={arXiv},
  primaryClass={cs.CV},
  url={https://arxiv.org/abs/2612.46430},
}
```

## License

VisualFD-27k and VisualFD-Bench are intended for research and are licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) to the extent that we hold the rights to the data.

This license does not cover the repository code, source videos, or third-party voice recordings. Third-party materials remain subject to their respective terms.
