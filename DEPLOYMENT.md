# VisualFD-27k project page

The [project page](https://slai-aitp-team.github.io/VisualFD-27K/) is published from [docs/](docs/) on the main branch of [SLAI-AITP-Team/VisualFD-27K](https://github.com/SLAI-AITP-Team/VisualFD-27K).

## Local preview

Run this command from the repository root and keep the terminal open.

```bash
python3 -m http.server 8080 --bind 127.0.0.1 --directory docs
```

Open the [project page](http://127.0.0.1:8080/) or [Quickstart](http://127.0.0.1:8080/#quickstart). The latter uses the [bundled dialogue](schema/sample_dialogue.json).

### Interactive demos

Open [all 10 demos](http://127.0.0.1:8080/#examples), or start with [an English conversation](http://127.0.0.1:8080/#en-camera) or [a Chinese conversation](http://127.0.0.1:8080/#zh-pencil-jar).

### Results

Open [Results](http://127.0.0.1:8080/#results) and select a task. Each table is visible by default. Select **Evaluation protocol** above the table for scoring details.

## GitHub Pages

After pushing changes, check the [Pages deployment](https://github.com/SLAI-AITP-Team/VisualFD-27K/actions) and verify the live [demos](https://slai-aitp-team.github.io/VisualFD-27K/#examples), [results](https://slai-aitp-team.github.io/VisualFD-27K/#results) and [Quickstart](https://slai-aitp-team.github.io/VisualFD-27K/#quickstart).

## Suggested GitHub settings

**About** — 27.3K hours of English and Chinese full-duplex dialogue grounded in video, with interruptions and self-revisions.

**Topics** — `full-duplex`, `audio-visual`, `spoken-dialogue`, `multimodal-dataset`, `streaming-video`, `video-understanding`, `bilingual`.

The player reads `docs/media/` directly. Keep the media available at the same relative URLs if moving the site to a separate deployment branch. Moving current files leaves prior commits intact.

Use [the 1280 × 640 social preview](assets/social-preview.png) under **Settings → General → Social preview**.
