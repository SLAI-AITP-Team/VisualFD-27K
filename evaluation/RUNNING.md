# Run VisualFD-Bench on a local checkpoint

[English overview](README.md) · [中文说明](README_zh.md)

Run commands from the repository root. The three example IDs below cover each behavior once in Mandarin. Change the prefix to `en_` for English. For all 300 trials omit `--ids` at **every** stage and omit `--clip-id` during frame preparation.

## 1. Prepare the inputs

Install the Hugging Face CLI or download the snapshot manually. The source videos are separate. Follow the dataset links and relative paths in `video/video_id_list.txt`, respecting the terms of each source. Place files under `videos/<data_source>/<source_file>`. The three examples need only the two HoloAssist clips from `R042-13July-BigPrinter` and `R014-7July-DSLR`.

```bash
hf download HIT-TMG/VisualFD-Bench --repo-type dataset \
  --revision 4b82bc78845709546143f47cd4905f4858b1511a --local-dir downloads/bench

python3 evaluation/run.py verify --data downloads/bench

python3 downloads/bench/video/prepare_frames.py \
  --source-dir videos --output downloads/bench/inputs \
  --clip-id clip_02ca461718131c25 clip_87d83cb73d9f2fb0

python3 downloads/bench/video/stream.py zh_L01 --inputs downloads/bench/inputs
```

The last command prints the input schedule. The frame builder checks source, RGB and NPZ hashes. The reference environment used FFmpeg 4.2.2 with libx264 and libvpx-vp9, PyAV 15.1.0, NumPy 1.26.4 and Pillow 11.3.0. Codec versions can affect pixel values.

## 2. Stream to a model

Use a trusted local MiniCPM-o 4.5 compatible checkpoint with `as_duplex()` and `assets/HT_ref_audio.wav`. The [model loader](duplex/clocked.py) allows custom code from the local checkpoint. The reference environment used PyTorch 2.7.1 with CUDA 12.8, Transformers 4.51.0, NumPy, SciPy, SoundFile, Pillow and the model's own dependencies. Weights are supplied by the user.

```bash
python3 evaluation/run.py play --checkpoint "$CHECKPOINT" --model candidate \
  --ids zh_L01 zh_H01 zh_S001
```

Use an idle GPU. The runner sends one packet per second and records native turns, decoder state and the 24 kHz playback queue. It does not flush the queue on user speech. Previous late attempts go under `downloads/runs/candidate/late/`. Use a new model label or `--out` for an independent run.

## 3. Transcribe and grade

Use separate environments for the recognition model and judge. Set `ASR` and `ALIGNER` to local Qwen3-ASR-0.6B and Qwen3-ForcedAligner-0.6B directories. The reference ASR environment used qwen-asr 0.0.6, silero-vad 6.2.0, ONNX Runtime 1.23.2, soynlp 0.0.493, PyTorch 2.5.1, Transformers 4.57.6, SoundFile and SciPy.

```bash
python3 evaluation/run.py asr --model candidate --ids zh_L01 zh_H01 zh_S001
```

Set `JUDGE` to the local Qwen3.8-27B directory. Launch the loopback-only judge with vLLM 0.28.0 in a separate terminal. The argument selects the GPU. The port defaults to 19716 and can be set with `QWEN_PORT` in both terminals.

```bash
bash evaluation/duplex/serve.sh 0
```

When the endpoint is ready, use a Python environment with NumPy and Pillow.

```bash
python3 evaluation/run.py grade --model candidate --ids zh_L01 zh_H01 zh_S001
python3 evaluation/run.py report --model candidate --ids zh_L01 zh_H01 zh_S001
```

Inspect `downloads/runs/<model>/<dialogue_id>/`. The files `chunks.json`, `assistant.wav` and `assistant.asr.json` record generation, playback and word alignments. Check `timing.json`, `quality.json` and `grade.json` for boundaries, visual claims and revision evidence. The [visual rubric](duplex/prompts/judge_rubric.txt) and [revision checks](duplex/rule.py) are applied after playback. For assistant revision the prior and updated claims must be supported by aligned transcript spans. Failed revisions are capped at 3/5.

## 4. Compare models

The report writes `trials.csv` and `metrics.csv` under `downloads/report/`. To compare models on the same eligible trials, run each checkpoint under a distinct label on the same IDs, then pass all labels to one report command.

```bash
python3 evaluation/run.py report --model baseline candidate \
  --ids zh_L01 zh_H01 zh_S001 --report-dir downloads/comparison
```

The command rejects missing model runs. A blank score with a denominator of zero indicates no eligible observation. A single-model run has its own denominators. Compare published numbers with the matching cohort and full sample set. Sampling, hardware timing, ASR and judge decisions can vary. Review borderline transitions and transcript matches for new models. The `verify` command reuses the published decisions, including reviewed boundaries.
