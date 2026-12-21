# Publish the VisualFD-27k demo

The original project page is ready in `docs/`, including the video wall, four English and four Chinese example videos, matching native-language transcripts and sixteen separate speaker MP3s.

## Current public preview

Project page: https://jjjjiaozi.github.io/VisualFD-27K-demo/

Preview repository: https://github.com/jjjjiaozi/VisualFD-27K-demo

The preview is served by GitHub Pages from `main /docs`. Visitors need only a browser. The organization repository can remain private while this public demo is available.

## Enable GitHub Pages on the team repository

A repository administrator performs these steps once.

1. Make `SLAI-AITP/VisualFD-27K` public when the team is ready.
2. Open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Choose branch **main** and folder **/docs**, then select **Save**.
5. Wait for the Pages deployment to complete. Use the URL reported by GitHub.

Expected project URL: https://slai-aitp.github.io/VisualFD-27K/

When the team page is live, replace the preview URL in the README with this team URL. Visitors need only a browser; they do not need to clone the repository, install software or run a local server.

## What is published

`docs/` contains only the existing static project page and its selected demonstration assets. `.nojekyll` allows GitHub Pages to serve the files directly. The paper PDF and full training dataset are not included. The full-dataset link stays on the Hugging Face search page with a coming-soon label.

For a later update, replace the relevant files in `docs/` and push to `main`. GitHub Pages publishes the update automatically once branch publishing is enabled. Keep the MP4s, thumbnails and speaker MP3s for each example together.

## Verify the published page

Check the video wall, all eight examples, the User and Assistant audio buttons, English/Chinese audio-and-transcript switching and the Play highlight action. Check that the repository link returns to GitHub and the full dataset is still labelled coming soon until released.
