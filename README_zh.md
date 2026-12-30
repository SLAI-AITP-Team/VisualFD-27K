<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/visualfd-fold.dark.svg">
    <img src="docs/visualfd-fold.light.svg" width="490" alt="VisualFD-27k">
  </picture>
</h1>

<p align="center">
  <strong>基于流式因果视觉–语音推演的视听全双工对话生成</strong><br>
  深圳河套学院 · AI 训练平台团队<br>
  <a href="README.md">English</a> · <strong>简体中文</strong>
</p>

<p align="center">
  <a href="https://arxiv.org/abs/2612.46430"><img src="assets/paper.svg" alt="arXiv:2612.46430"></a>
  <a href="https://slai-aitp-team.github.io/VisualFD-27K/"><img src="assets/project.svg" alt="Project Page"></a>
  <a href="https://huggingface.co/datasets/HIT-TMG/VisualFD-27k"><img src="assets/huggingface.svg" alt="Dataset"></a>
  <a href="https://huggingface.co/datasets/HIT-TMG/VisualFD-Bench"><img src="assets/benchmark.svg" alt="Benchmark"></a>
  <a href="https://slai-aitp-team.github.io/VisualFD-27K/#examples"><img src="assets/demos.svg" alt="Demos"></a>
</p>

**VisualFD-27k** 收录了近 **60 万段**中英文合成全双工对话，交互总时长达 **2.73 万小时**。双方根据当时已经看到的画面和听到的话，决定何时开口、说什么。画面变化时，用户可以打断助手，双方也可以在发言途中修正自己的表达。

[![两位用户观看同一段视频，展开不同的对话。](docs/media/dialogue-timeline.svg)](docs/media/dialogue-timeline.svg)

**图 1 · 同一段视频，两种对话。** 看到玻璃杯压下面团，一位用户问到一半改了口。红色馅料在 **65.0 秒**出现，用户在 **65.4 秒**插话，助手在 **66.3 秒**停止回答。

## 项目资源

| 类型 | 资源 | 入口 | 内容 |
| --- | --- | :---: | --- |
| 数据集 | **VisualFD-27k** | [![Hugging Face](assets/access-dataset.svg)](https://huggingface.co/datasets/HIT-TMG/VisualFD-27k) | 对话标注、语音分片和源视频索引。 |
| 评测基准 | **[VisualFD-Bench](evaluation/README_zh.md)** | [![Hugging Face](assets/access-dataset.svg)](https://huggingface.co/datasets/HIT-TMG/VisualFD-Bench) | 三项全双工任务，共 300 个中英文样本。[评测结果与方法](https://slai-aitp-team.github.io/VisualFD-27K/#results) |
| 演示 | **交互演示** | [![播放示例](assets/access-demos.svg)](https://slai-aitp-team.github.io/VisualFD-27K/#examples) | 中英文各 5 段对话，视频、双轨语音与字幕同步播放。 |
| 快速上手 | **对话元数据** | [![查看指南](assets/access-quickstart.svg)](#快速上手) | 下载元数据，查看对话记录。 |
| 论文 | **VisualFD-27k** | [![PDF](assets/access-paper.svg)](https://arxiv.org/pdf/2612.46430) | 介绍生成方法、语料和评测的技术报告。 |

## 数据集

**300,908 段真实视频**覆盖 **19 个主题**。我们结合视频内容调整从 [PersonaHub](https://huggingface.co/datasets/proj-persona/PersonaHub)（[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)）抽取的 **62 万份角色设定**，让兴趣各异的用户面对同一画面时提出不同的问题。

| 语言 | 对话数 | 交互时长（小时） | 语音时长（小时） |
| --- | ---: | ---: | ---: |
| 中文 | 298,703 | 13,582.9 | 12,255.2 |
| 英文 | 299,002 | 13,735.3 | 12,601.3 |
| **合计** | **597,705** | **27,318.2** | **24,856.5** |

交互时长包含停顿，双方同时说话的时段只计一次。语音时长为两条音轨上所有发言的时长之和。

### 交互特征

在 **98.1%** 的对话中，助手至少回复两次。在 **80.8%** 的对话中，用户打断了助手，或至少一方在发言途中修正了自己的表达。

| 交互行为 | 占全部对话的比例 |
| --- | ---: |
| 用户打断助手 | 64.05% |
| 用户自我修正 | 46.43% |
| 助手自我修正 | 1.50% |
| 用户既打断助手，也修正自己的发言 | 30.03% |

同一段对话可包含多种行为。

### 用户为什么打断助手？

**95.51% 的用户打断**涉及视觉线索。当画面和语音共同触发打断时，用户既要看到画面变化，也要听到助手说出相关内容，才会插话。

| 触发因素 | 占全部用户打断的比例 |
| --- | ---: |
| 仅由画面变化触发 | 53.72% |
| 画面变化与助手的话共同触发 | 41.78% |
| 仅由助手的话触发 | 4.49% |

## 快速上手

### 数据格式

每条元数据记录对应一段完整对话。`turns` 按轮次保存用户和助手的发言，双方的 `start` 和 `end` 都以视频开始为零点，单位为秒。助手被打断时，`text_spoken` 记录实际说出的部分，`text_full` 可能还包含用户没有听到的内容。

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

### 下载示例对话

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

[示例对话](schema/sample_dialogue.json)中，用户在 **9.360 秒**开口，助手到 **10.294 秒**才停下，两人同时说了 **934 毫秒**。

### 下载元数据

- [JSONL (6.00 GB)](https://huggingface.co/datasets/HIT-TMG/VisualFD-27k/resolve/5419ea7edbeb745f0da156a87507d59e719771d4/metadata/metadata.jsonl?download=true) 适合逐条读取对话。
- [Parquet (1.49 GB)](https://huggingface.co/datasets/HIT-TMG/VisualFD-27k/resolve/5419ea7edbeb745f0da156a87507d59e719771d4/metadata/metadata.parquet?download=true) 适合按列筛选和统计。

在仓库根目录下载并校验 Parquet 文件。

```bash
python3 scripts/download_hf.py --file metadata/metadata.parquet
```

**语音**　按 `speech_archive` 下载对应的 ZIP 文件。[字段说明与音频示例](schema/DATA_CARD.md)

**视频**　用 `dialogue_id` 在 `video/dialogue_video.jsonl` 中查找源视频。视频需另行获取。

## 生成方法

[![Visual-FD 筛选视频，为不同角色构建视觉上下文，并结合视觉事件与语音时序生成对话。](docs/media/synthesis-framework.svg)](docs/media/synthesis-framework.svg)

**图 2 · Visual-FD 如何生成对话。** Visual-FD 先筛选无需原声就能看懂的视频，再结合近期画面细节与此前事件摘要，为双方分别构建视觉上下文。画面变化时，系统根据合成语音的逐词时间戳确定听者已经听到了哪些词。说话人可以调整接下来要说的内容，已经说出口的部分保持不变。

## 评测结果

### VisualFD-Bench

我们从 67 段视频中选取 150 个场景，每项任务各 50 个。每个场景都有中英文版本，共 **300 个评测样本**。

在 VisualFD-Bench 开发集上，用 VisualFD-27k 微调 **MiniCPM-o 4.5** 后，打断成功率从 **29.09% 提升至 50.91%**。模型也能更准确地理解用户改口后的意图，并根据画面变化修正回答。

[![VisualFD-Bench 三项任务的微调前后对比](assets/results-visualfd-bench.svg)](assets/results-visualfd-bench.svg)

Fine-tuned 列按指标选取两个微调检查点中双语合并后表现较好的结果。成功修正时延取自修正成功率较高的检查点。百分比指标的变化以百分点计。

[评测方法与双语样例](evaluation/README_zh.md) · [运行评测](evaluation/RUNNING.md)

### 跨任务泛化

六项视频问答评测的准确率均有提升，其中 OVO-Bench 增幅最大，达 **16.89 个百分点**。

<details open>
<summary>视频理解与视频对话</summary>

[![视频理解与视频对话](assets/results-video-understanding-and-dialogue.svg)](assets/results-video-understanding-and-dialogue.svg)

</details>

模型能更好地处理打断和停顿，HumDial-FDBench 中英文综合得分平均提升 **11.00 分**。

<details open>
<summary>纯语音交互</summary>

[![纯语音交互](assets/results-speech-only-interaction.svg)](assets/results-speech-only-interaction.svg)

</details>

## 引用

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

## 许可说明

VisualFD-27k 和 VisualFD-Bench 面向研究用途。我们对其中有权授权的数据采用 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 许可证。

该许可不涵盖仓库代码、源视频或第三方参考录音。第三方素材的使用须遵循各自的授权条款。
