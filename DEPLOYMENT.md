# Maintaining the project page

Maintain the site in `SLAI-AITP-Team/VisualFD-27K` under `main /docs`. The [public preview](https://jjjjiaozi.github.io/VisualFD-27K-demo/) is a separate deployment with an earlier set of examples.

1. From the repository root, run `python3 -m http.server 8080 --bind 127.0.0.1 --directory docs`.
2. Check [English](http://127.0.0.1:8080/#en-camera) and [Chinese](http://127.0.0.1:8080/#zh-pencil-jar) playback, both solo tracks, event markers and language switching. Compare the sample in `#quickstart` with [the complete record](schema/sample_dialogue.json).
3. When ready to publish, select **Settings → Pages → Deploy from a branch → main → /docs** in the team repository. Keep `.nojekyll`.
4. Verify the deployed URL in a signed-out browser, including `#examples`, `#results` and individual clip links. Then update both READMEs, the site’s GitHub buttons and the repository website together.

## Suggested GitHub settings

**About** — 27.3K hours of English and Chinese full-duplex dialogue grounded in video, with interruptions and self-revisions.

**Topics** — `full-duplex`, `audio-visual`, `spoken-dialogue`, `multimodal-dataset`, `streaming-video`, `video-understanding`, `bilingual`.

The player reads `docs/media/` directly. Keep the media available at the same relative URLs if moving the site to a separate deployment branch. Moving current files leaves prior commits intact.

Use [the 1280 × 640 social preview](assets/social-preview.png) under **Settings → General → Social preview**.
