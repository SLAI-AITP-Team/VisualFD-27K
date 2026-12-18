# VisualFD-27k

A large-scale audio-visual dialogue dataset with real-time interruptions, self-revisions, and evolving visual context.

[![Paper coming soon](assets/paper.svg)](#paper-and-data)
[![Project page](assets/project.svg)](https://slai-aitp.github.io/VisualFD-27K/)
[![Interactive demos](assets/demo.svg)](https://slai-aitp.github.io/VisualFD-27K/#examples)
[![Hugging Face — coming soon](assets/huggingface.svg)](https://huggingface.co/datasets?search=VisualFD-27k)
[![Dataset overview](assets/dataset.svg)](https://slai-aitp.github.io/VisualFD-27K/dataset.html)

<table width="100%">
  <tr>
    <td width="33%" align="center">
      <h3>27.3K</h3>
      <p>Interaction hours</p>
    </td>
    <td width="34%" align="center">
      <h3>597,705</h3>
      <p>Chinese &amp; English dialogues</p>
    </td>
    <td width="33%" align="center">
      <h3>300,908</h3>
      <p>Source videos</p>
    </td>
  </tr>
  <tr>
    <td colspan="2" valign="top">
      <h3><a href="https://slai-aitp.github.io/VisualFD-27K/#examples">▶ Watch the demos →</a></h3>
      <p><strong>Self-revision · User interruption</strong><br>Five conversations with synchronized video, speech and bilingual transcripts.</p>
      <p>Select <strong>Play highlight</strong> to hear the key moment.</p>
    </td>
    <td valign="top">
      <h3>🤗 Get the dataset</h3>
      <p><strong>Full release coming soon.</strong></p>
      <p><a href="https://huggingface.co/datasets?search=VisualFD-27k">Search Hugging Face →</a></p>
    </td>
  </tr>
</table>

[Introduction](#introduction) · [Dataset](#dataset) · [Examples](#examples) · [Download](#download) · [Paper](#paper-and-data)

## Introduction

**VisualFD-27k** pairs real-world videos with full-duplex spoken dialogues in Chinese and English. The user and assistant follow the evolving scene, with overlapping speech, interruptions and revisions as new information appears.

- **Visual grounding.** Visual cues contribute to **95.5%** of logged user interruptions, alone or together with spoken cues.
- **Interactive dialogue.** **80.4%** of dialogues contain a user interruption or a user self-revision; **30.0%** contain both.
- **Multiple turns.** **98.1%** of dialogues include at least two assistant replies.
- **Aligned audio and video.** Separate synthesized user and assistant tracks are synchronized with the video and dialogue turns.

## Dataset

The corpus covers **300,908 videos across 19 topics**.

| Language | Dialogues | Interaction hours | Speech hours |
| --- | ---: | ---: | ---: |
| Chinese | 298,703 | 13,582.9 | 12,255.2 |
| English | 299,002 | 13,735.3 | 12,601.3 |
| **Total** | **597,705** | **27,318.2** | **24,856.5** |

Interaction time includes pauses. Speech time sums utterance durations across both speaker tracks. [View detailed statistics →](https://slai-aitp.github.io/VisualFD-27K/dataset.html)

## Examples

**[Open the interactive demo player →](https://slai-aitp.github.io/VisualFD-27K/#examples)**

| Example | What to look for |
| --- | --- |
| [Opening a key fob](https://slai-aitp.github.io/VisualFD-27K/#case-16) | The assistant updates its description of the screwdriver; the user cuts in. |
| [The first pen stroke](https://slai-aitp.github.io/VisualFD-27K/#case-17) | A line appears on a page the assistant calls blank. |
| [Cutting an onion](https://slai-aitp.github.io/VisualFD-27K/#case-11) | The user interrupts to ask about the chef’s actions. |
| [The filter basket](https://slai-aitp.github.io/VisualFD-27K/#case-18) | A dark patch becomes recognizable as a mesh basket. |
| [Spices in the pan](https://slai-aitp.github.io/VisualFD-27K/#case-19) | The assistant revises its prediction about what goes in first. |

Select **User** or **Assistant** beside the waveforms to hear either speaker independently. The five examples use synthetic Mandarin speech with English transcript translations. Assistant answer revisions in these examples are distinct from the **user self-revisions** counted in the corpus statistics.

## Download

**The full dataset is coming soon.**

- **[Hugging Face](https://huggingface.co/datasets?search=VisualFD-27k)** — currently a search link; it will be replaced with the dataset repository when released.
- **[Project page](https://slai-aitp.github.io/VisualFD-27K/)** — interactive examples and dataset overview.
- **[GitHub repository](https://github.com/SLAI-AITP/VisualFD-27K)** — release updates and project files.

## Paper and data

**Paper PDF coming soon.** The paper link is reserved for the public version. Citation information and release terms will be added with the paper and dataset release. Original video and voice materials remain subject to their source terms.

<details>
<summary>Run the project page locally</summary>

With Python 3.8 or later, run the launcher from the repository root.

```sh
bash project.sh
```

Open http://127.0.0.1:8082/. For a remote server, forward port 8082. Set `VFD_PORT` to choose a different port.

</details>

<details>
<summary>Deploy with GitHub Pages</summary>

Choose **GitHub Actions** under **Settings → Pages**, then run **Actions → Deploy project page → Run workflow**. After transferring the repository, update the Pages URLs in this README.

To host the clips separately, set the optional repository variable `MEDIA_BASE_URL` to the HTTPS directory containing the five examples’ MP4s, thumbnails and speaker MP3s.

</details>

## Acknowledgements

The repository presentation draws on [Awesome Speech-Centric Interaction](https://github.com/HITsz-TMG/Awesome-Speech-Centric-Interaction) and [Panda-70M](https://github.com/snap-research/Panda-70M).
