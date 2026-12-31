#!/bin/bash
# Leaves the worker in target/edge.wasm and the pages in dist/. PANEL_ONLY=1 leaves out the landing.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p target/js
pnpm exec esbuild vendor/blood-web/js/blood-dom.js --minify --format=esm --log-level=warning --outfile=target/js/blood-dom.js &
pnpm exec esbuild tracker/p.js --minify --target=es2020 --log-level=warning --outfile=target/js/p.js &
bash scripts/blood.sh wasm pulso_edge.root:edge pulso_panel.root:panel
wait
bash scripts/blood.sh site "$([ -n "${PANEL_ONLY:-}" ] || echo landing)"
