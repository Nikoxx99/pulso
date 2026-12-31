#!/bin/bash
# pulso.tar.gz: everything `pnpm run setup` needs, already compiled. Build first with PANEL_ONLY=1.
set -euo pipefail
cd "$(dirname "$0")/.."
[ ! -f dist/llms.txt ] || { echo "dist/ has the landing: build with PANEL_ONLY=1"; exit 1; }
rm -rf target/pack; mkdir -p target/pack/pulso/{target,vendor/blood-web/js,edge,scripts}
p=target/pack/pulso
cp -r dist migrations package.json pnpm-lock.yaml pnpm-workspace.yaml wrangler.jsonc README.md README.es.md LICENSE "$p/"
cp target/edge.wasm "$p/target/"
cp edge/entry.js "$p/edge/"
cp vendor/blood-web/LICENSE "$p/vendor/blood-web/"
cp vendor/blood-web/js/blood-worker.js "$p/vendor/blood-web/js/"
cp scripts/setup.mjs "$p/scripts/"
tar czf pulso.tar.gz -C target/pack pulso
ls -l pulso.tar.gz
