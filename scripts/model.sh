#!/usr/bin/env bash
set -euo pipefail
# Ephemeral CPU inference on the Actions runner. No external inference keys.
dir="${RUNNER_TEMP:-${TMPDIR:-/tmp}}/patchgeist"
mkdir -p "$dir"
cd "$dir"
model=https://huggingface.co/Qwen/Qwen2.5-3B-Instruct-GGUF/resolve/7dabda4d13d513e3e842b20f0d435c732f172cbe/qwen2.5-3b-instruct-q4_k_m.gguf
hash=626b4a6678b86442240e33df819e00132d3ba7dddfe1cdc4fbb18e0a9615c62d
if ! echo "$hash  model.gguf" | shasum -a 256 -c - 2>/dev/null; then
  curl --fail --silent --show-error --location --retry 3 "$model" -o model.gguf
  echo "$hash  model.gguf" | shasum -a 256 -c -
fi
docker run --detach --rm --name patchgeist-model \
  -p 127.0.0.1:8080:8080 -v "$dir:/models:ro" \
  ghcr.io/ggml-org/llama.cpp:server@sha256:1eef6a3a759a0c400eb31cd67ce1a2b881be9fb5f0e1d35368909d2f14fd3316 \
  -m /models/model.gguf --host 0.0.0.0 --port 8080 -c 4096 -np 1
curl --fail --silent --show-error --retry 20 --retry-delay 2 --retry-all-errors http://127.0.0.1:8080/health
