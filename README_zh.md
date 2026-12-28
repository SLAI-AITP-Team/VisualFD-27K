<h1 align="center"><img src="docs/logo.svg" width="34" alt=""> VisualFD-27k</h1>

<p align="center">
  <strong>基于合成语音时序的视听全双工对话生成</strong><br>
  深圳河套学院 · AI 训练平台团队<br>
  <a href="README.md">English</a> · <strong>简体中文</strong>
</p>

<p align="center">
  <a href="https://jjjjiaozi.github.io/VisualFD-27K-demo/"><img src="assets/project.svg" alt="项目主页"></a>
  <a href="https://huggingface.co/datasets/HIT-TMG/VisualFD-27k"><img src="assets/huggingface.svg" alt="Hugging Face 数据集"></a>
  <img src="assets/paper.svg" alt="论文即将发布">
</p>

<p align="center">
  <a href="https://jjjjiaozi.github.io/VisualFD-27K-demo/#examples"><strong>交互演示</strong></a> &emsp;
  <a href="https://jjjjiaozi.github.io/VisualFD-27K-demo/#dataset">数据概览</a> &emsp;
  <a href="#生成方法">生成方法</a> &emsp;
  <a href="#实验结果">实验结果</a> &emsp;
  <a href="evaluation/README_zh.md">评测流程</a> &emsp;
  <a href="#读取一段对话">快速上手</a> &emsp;
  <a href="CITATION.cff">引用</a>
</p>

<p align="center">
  <span><strong>2.73 万</strong> 小时</span> &nbsp; · &nbsp; <span><strong>597,705</strong> 段合成对话</span> &nbsp; · &nbsp; <span><strong>300,908</strong> 段真实视频</span>
</p>

**VisualFD-27k** 基于真实视频生成中英文全双工对话。**80.8%** 的对话包含用户打断或句中自我修正，**95.5%** 的用户打断与画面有关。

[![图 1：两位用户观看同一段视频。时间轴展示了其中一位用户如何在提问时改口，随后打断助手。](docs/media/dialogue-timeline.svg)](docs/media/dialogue-timeline.svg)

**图 1 · 同一段视频，两种对话。** 看到玻璃杯压下面团，用户问到一半改了口。红色馅料在 **65.0 秒**出现，用户在 **65.4 秒**插话，助手在 **66.3 秒**停止回答。

## 生成方法

[![图 2 · Visual-FD 如何将视觉事件与语音对齐](docs/media/synthesis-framework.svg)](docs/media/synthesis-framework.svg)

**图 2 · Visual-FD 如何将视觉事件与语音对齐。** 图 1 中，红色馅料出现时，用户只能听到助手已经说出的部分。Visual-FD 用合成语音的逐词时间戳确定这一时刻用户听到了哪里。

1. **筛选视频。** 保留无需原声也能看懂、画面变化节奏适合持续对话的视频。
2. **分别构建视觉上下文。** 结合近期画面细节与先前事件摘要，为用户生成符合其角色设定的描述，为助手提供参考描述。
3. **随视频进程生成对话。** 将语音逐词对齐到视频时间轴。画面发生关键变化时，保留已说出的内容，再判断接下来是继续、打断还是修正。

## 实验结果

### VisualFD-Bench

[**测试流程、三类样例和新版结果**](evaluation/README_zh.md) · [双语测试集](https://huggingface.co/datasets/HIT-TMG/VisualFD-Bench)

在 VisualFD-27k 上微调 **MiniCPM-o 4.5** 后，55 次有效打断中，助手在 2.5 秒内停讲的次数从 16 次增至 28 次。助手也更常完整回应用户改口后的请求，并在说话过程中随画面变化修正回答。

听测修订后的开发集包含 150 个场景，每个场景各测中文和英文一次，共 300 条。Finetune 列在两个微调检查点中按指标选取中英文合并后的较优值，成功修正时延除外。图中增幅以百分点（pp）表示。

<a href="assets/visualfd-bench.zh.png">
<picture>
  <source media="(max-width: 760px)" srcset="assets/visualfd-bench.zh.mobile.png">
  <img src="assets/visualfd-bench.zh.png" width="100%" alt="微调前后，用户打断成功率从 29.09% 升至 50.91%，修正后意图覆盖率从 70.00% 升至 81.00%，助手同轮修正成功率从 0.00% 升至 10.20%。">
</picture>
</a>

**回答质量与时机。** 用户改口后，回答质量从 3.48 分升至 3.72 分，过早回应率从 64.58% 降至 34.38%。在 81 条可比较的样本中，从用户问完到助手开始实质回答的平均时延从 2.65 秒增至 3.18 秒。

<details>
<summary><strong>查看 VisualFD-Bench 全部 12 项指标</strong></summary>

| 用户打断 | Base | Finetune |
| --- | ---: | ---: |
| 打断成功率 ↑ | 29.09% | **50.91%** |
| 停止发言延迟 ↓ | 2.89 s | **2.53 s** |
| 回答质量（1–5 分） ↑ | 3.58 | **3.73** |

| 用户自我修正 | Base | Finetune |
| --- | ---: | ---: |
| 修正后的意图覆盖率 ↑ | 70.00% | **81.00%** |
| 过早回应率 ↓ | 64.58% | **34.38%** |
| 回应延迟 ↓ | **2.65 s** | 3.18 s |
| 回答质量（1–5 分） ↑ | 3.48 | **3.72** |

| 助手自我修正 | Base | Finetune |
| --- | ---: | ---: |
| 修正率 ↑ | 9.18% | **24.49%** |
| 修正成功率 ↑ | 8.16% | **15.31%** |
| 同轮修正成功率 ↑ | 0.00% | **10.20%** |
| 成功修正的延迟中位数 ↓ | **2.80 s** | 4.51 s |
| 修正质量（1–5 分） ↑ | 1.94 | **2.21** |

成功修正时延取自修正成功率较高的检查点。该检查点成功 15 次，时延中位数为 4.51 秒。Base 成功 8 次，中位数为 2.80 秒。另一微调检查点仅成功 1 次，时延为 3.85 秒。

</details>

### 跨任务泛化

四项流式视频理解评测的准确率均有提升，其中 **OVO-Bench** 增幅最大。在纯语音全双工评测 **HumDial-FDBench** 上，中英文综合得分平均提升 **11.00 分**。

| 评测集 | 微调前 | 微调后 | 提升 |
| --- | ---: | ---: | ---: |
| OVO-Bench | 28.22% | **45.11%** | +16.89 pp |
| OVBench | 28.40% | **31.80%** | +3.40 pp |
| ODV-Bench | 42.05% | **49.23%** | +7.18 pp |
| StreamingBench | 52.81% | **60.34%** | +7.53 pp |
| WorldSense | 27.35% | **39.99%** | +12.64 pp |
| Video-MME (short) | 64.00% | **74.44%** | +10.44 pp |
| HumDial-FDBench（中） | 52.20 | **59.30** | +7.10 分 |
| HumDial-FDBench（英） | 47.60 | **62.50** | +14.90 分 |

## 读取一段对话

在仓库根目录使用 Python 3.9 或更高版本运行以下任一命令。

```bash
# 离线查看仓库自带的样本
python3 scripts/inspect_sample.py

# 读取一条中文记录，无需下载音频
python3 scripts/download_hf.py \
  --language zh --limit 1
```

在[示例对话](schema/sample_dialogue.json)中，双方的话轮重叠了 **934 毫秒**。对比原计划回复 `text_full` 和实际说出的内容 `text_spoken`，就能看到助手在哪个词停下。

[**下载数据集**](https://huggingface.co/datasets/HIT-TMG/VisualFD-27k/tree/main) · [字段说明与音频读取示例](schema/DATA_CARD.md) · [在本地运行项目主页](DEPLOYMENT.md)

数据集提供元数据和合成语音，源视频需另行获取。仓库尚未指定许可证，再分发前请核对代码、标注、视频和音色的使用条件。
