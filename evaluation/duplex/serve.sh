#!/bin/bash
set -eu
: "${JUDGE:?Set JUDGE to the local Qwen3.8-27B checkpoint}"
export CUDA_VISIBLE_DEVICES="${1:-0}" QWEN_PORT="${QWEN_PORT:-19716}"
export VLLM_USE_FLASHINFER_SAMPLER=0 VLLM_NO_USAGE_STATS=1 DO_NOT_TRACK=1 VLLM_WORKER_MULTIPROC_METHOD=spawn
exec python -B -m vllm.entrypoints.openai.api_server --model "$JUDGE" --served-model-name Qwen3.8-27B \
  --host 127.0.0.1 --port "$QWEN_PORT" \
  --tensor-parallel-size 1 --dtype bfloat16 \
  --max-model-len 24576 --max-num-seqs 8 --gpu-memory-utilization 0.85 --enforce-eager --reasoning-parser qwen3 \
  --generation-config vllm --attention-backend TRITON_ATTN --gdn-prefill-backend triton \
  --enable-chunked-prefill --max-num-batched-tokens 8192 --limit-mm-per-prompt '{"video":0,"image":24}' \
  --skip-mm-profiling --mm-processor-cache-gb 2 --safetensors-load-strategy prefetch
