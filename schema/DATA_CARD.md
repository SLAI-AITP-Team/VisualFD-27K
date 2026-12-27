# Reading a VisualFD-27k dialogue

[Complete example](sample_dialogue.json) · [Release manifest](https://huggingface.co/datasets/HIT-TMG/VisualFD-27k/blob/5419ea7edbeb745f0da156a87507d59e719771d4/dataset.json) · [Back to the project](../README.md)

The example is row 23 (one-based) of the pinned JSONL release. It contains two turns from a 32.637-second salad preparation clip. The next user question starts at 9.360 s and the first assistant reply ends at 10.294 s. The **934 ms** overlap measures intersecting turn intervals. Pauses inside them can reduce simultaneous speech.

## Choose a download

| Relative path | Contents | Size |
|---|---|---:|
| `metadata/metadata.jsonl` | 597,705 dialogues, one JSON object per line | 6.00 GB |
| `metadata/metadata.parquet` | Same dialogues in columnar form | 1.49 GB |
| `speech/speech-00015-of-00306.zip` | Archive for the example, including other dialogues | 359,653,823 bytes |
| `speech/*.zip` | All 306 archives containing 4,221,323 FLAC files | 2.675 TB |
| `video/dialogue_video.jsonl` | External video references keyed by `dialogue_id` | — |

Sizes use decimal units. Choose one metadata format. Use `speech_archive` to find the required ZIP and read the exact member paths below. Source videos are separate. A source may have an ID but no URL.

## Fields used in playback

| Field | Meaning |
|---|---|
| `dialogue_id`, `language` | Dialogue identifier and language (`en` or `zh`). |
| `data_source`, `video_id` | Together identify the original clip. Check `video_status` before using `video_path`. |
| `audio_path`, `audio_duration_sec` | Full user track inside the archive and its duration in seconds. |
| `user_sample_rate`, `assistant_sample_rate` | User audio at 48 kHz and assistant audio at 24 kHz. Resample to a common rate before mixing. |
| `turns[].user`, `turns[].assistant` | Speaker segments with `start` and `end` in seconds on the same clock. |
| `turns[].assistant.audio_path` | Assistant clip inside the ZIP. If present, place it at the assistant start time. |
| `text` | Transcript on a speaker segment. |
| `text_full`, `text_spoken` | Optional planned reply and spoken portion. Use `text_spoken` when present, otherwise `text`. |
| `is_ai_been_interrupted` | Boolean on the assistant segment. Use the flag to identify an interruption and the times to measure overlap. |
| `audio_sha256` | Digest of the user file at record level or of an assistant clip within a reply. |

In the first reply, `text_spoken` ends at “rough edges” while `text_full` continues with a reason for tearing the lettuce. The second reply has only `text`. Word highlights and trigger categories in the web player use additional demo annotations.

## Read the example audio

From the repository root, run the following commands with Python 3.9 or later. The downloader checks the archive size and SHA-256 against the pinned manifest.

```bash
python3 scripts/download_hf.py --file speech/speech-00015-of-00306.zip
```

```python
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile

record = json.loads(Path("schema/sample_dialogue.json").read_text())
with ZipFile(Path.home() / ".cache" / "visualfd" / record["speech_archive"]) as archive:
    for item in [record, *(t["assistant"] for t in record["turns"])]:
        if item.get("audio_path"):
            audio = archive.read(item["audio_path"])
            assert hashlib.sha256(audio).hexdigest() == item["audio_sha256"]
            print(item["audio_path"], len(audio))
```
