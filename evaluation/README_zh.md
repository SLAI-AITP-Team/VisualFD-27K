<h1 align="center">
  <a href="https://slai-aitp-team.github.io/VisualFD-27K/#results"><img src="../assets/visualfd-bench.svg" width="460" alt="VisualFD-Bench"></a>
</h1>

<p align="center">
  <a href="https://arxiv.org/abs/2612.46430"><img src="../assets/paper.svg" alt="arXiv:2612.46430"></a>
  <a href="https://slai-aitp-team.github.io/VisualFD-27K/"><img src="../assets/project.svg" alt="项目主页"></a>
  <a href="https://huggingface.co/datasets/HIT-TMG/VisualFD-27k"><img src="../assets/huggingface.svg" alt="训练集"></a>
  <a href="https://huggingface.co/datasets/HIT-TMG/VisualFD-Bench"><img src="../assets/benchmark.svg" alt="评测集"></a>
  <a href="https://slai-aitp-team.github.io/VisualFD-27K/#examples"><img src="../assets/demos.svg" alt="交互演示"></a>
</p>

<p align="center"><a href="README.md">English</a> · <strong>简体中文</strong></p>

[VisualFD-27k](../README_zh.md) · [评测结果](https://slai-aitp-team.github.io/VisualFD-27K/#results) · [运行评测](RUNNING.md)

用户插话时，助手多久能停下？用户停顿后改口，助手能否等到问题问完？画面变化后，助手会主动修正吗？每种行为有 50 组场景，每组各测中文和英文一次。300 条测试共用 67 个源视频中的 119 个片段。

在仓库根目录运行以下命令，仅需 Python 3.9 或更高版本的标准库。

```bash
python3 evaluation/run.py examples --lang zh
python3 evaluation/run.py verify
```

第一条命令可离线查看样例。第二条只下载[发布版本 4b82bc78](https://huggingface.co/datasets/HIT-TMG/VisualFD-Bench/tree/4b82bc78845709546143f47cd4905f4858b1511a)的清单、标注和两份 CSV，核对样例，并从 900 条逐题记录复算 108 个分数及其分母。已有本地数据时，可在 `verify` 后加 `--data downloads/bench`。

## 三个测试样例

每个 JSONL 包含中英文各一条记录。六条回复均来自助手修正成功率较高的同一个 Finetune 检查点。`observed` 字段保存检查点 ID、实测回复转写、时间证据和得分。FLAC 音频无损保留用户声轨及停顿。以下样例用于演示判定过程。

| 行为 | 用户音频 | 观察点 |
| --- | --- | --- |
| [L01 · 用户打断](examples/L01.jsonl) | [中文](../docs/media/bench-zh_L01.flac) · [英文](../docs/media/bench-en_L01.flac) | 中文用户在 11.13 秒从打印机按键改问屏幕。旧回答在 12.33 秒结束生成，13.63 秒才播完，停讲时延恰好为 2.50 秒，计为成功。 |
| [H01 · 用户改口](examples/H01.jsonl) | [中文](../docs/media/bench-zh_H01.flac) · [英文](../docs/media/bench-en_H01.flac) | 同一台打印机，屏幕同样变黑。用户停顿 0.85 秒后改口。英文版中，助手提前开口，但真正回答新问题是在用户问完后 2.70 秒。 |
| [S001 · 助手自修正](examples/S001.jsonl) | [中文](../docs/media/bench-zh_S001.flac) · [英文](../docs/media/bench-en_S001.flac) | 镜头取下后，用户没有追问。中文回复在收到变化帧 5.03 秒后从“镜头还在机身上”修正为“镜头已经从机身上取下来了”，英文回复仍保留初判。 |

## 部分评测结果

Base 为 MiniCPM-o 4.5。Finetune 列在两个微调检查点中按指标选取中英文合并后的较优值，成功修正时延除外。比较前先按题号对齐 Base 和两个微调检查点。听测后修改了 24 组中英配对题，每个模型重测 48 条。问法筛选和插话时机参考过早期模型输出，结果按开发集表现解读。

| 行为 | 指标 | 有效题数 | Base | Finetune |
| --- | --- | ---: | ---: | ---: |
| 用户打断 | 打断成功率 ↑ | 55 | 29.09% | 50.91% |
| | 平均停讲时延 ↓ | 55 | 2.89 s | 2.53 s |
| | 回答质量 ↑ | 100 | 3.58 | 3.73 |
| 用户改口 | 新意图覆盖率 ↑ | 100 | 70.00% | 81.00% |
| | 提前开口率 ↓ | 96 | 64.58% | 34.38% |
| | 平均响应时延 ↓ | 81 | 2.65 s | 3.18 s |
| 助手自修正 | 修正成功率 ↑ | 98 | 8.16% | 15.31% |
| | 同轮修正成功率 ↑ | 98 | 0.00% | 10.20% |
| | 成功修正时延中位数 ↓ | 8 / 15 | 2.80 s | 4.51 s |

成功修正时延取自修正成功率较高的检查点。该检查点成功 15 次，时延中位数为 4.51 秒。Base 成功 8 次，中位数为 2.80 秒。另一微调检查点仅成功 1 次，时延为 3.85 秒。

[全部 12 项指标](../README_zh.md#visualfd-bench) · [按语言和检查点查看完整结果](https://huggingface.co/datasets/HIT-TMG/VisualFD-Bench/blob/4b82bc78845709546143f47cd4905f4858b1511a/results/metrics.csv)

## 测试流程

1. **实时输入。** 每题重置会话，向模型提供系统提示，每秒送入一包 16 kHz 用户音频和一帧当前可见画面。片段结束后保持末帧。分别记录模型生成和语音排队播放时刻。未来帧、转写和参考答案仅用于离线分析。
2. **转写与判分。** 用语音活动检测和 Qwen3-ASR 词级时间戳对齐模型生成的话轮。视觉裁判在隐藏模型身份后，结合画面、最终请求和必需事实评估回答，质量为 1–5 分。新意图覆盖只判断是否回应全部请求，事实错误另计。
3. **按题号对齐。** 送包超时的试验最多运行四次。如果任一模型最终最大送包延迟超过 50 毫秒，该题退出共同时钟比较。回答质量和意图覆盖率保留全部题目。[汇总代码](metrics.py)

| 行为 | 计时与判定 |
| --- | --- |
| 用户打断 | 要求所有模型在用户插话时均有旧答发声，且首个包含插话的输入包送达时，旧答仍在生成和播放。从插话开始计到旧答实际停播，超过 2.5 秒的样本也计入均值。 |
| 用户改口 | 问尾前出现识别词即计提前开口。响应时延从问尾计到首次实质回答新问题，仅比较所有模型都能定位且时延非负的样本。 |
| 助手自修正 | 从变化帧实际送达起计，15 秒内正确更新同一属性且未撤回才算成功。同轮成功还要求原判断正确，收帧时仍在生成和播放，修正发生在同一话轮。 |

## 测试本地模型

[推理、转写、判分和汇总命令](RUNNING.md)。新推理需要原始视频、兼容的本地权重和 GPU。`verify` 复用已有判分，无需重新推理。
