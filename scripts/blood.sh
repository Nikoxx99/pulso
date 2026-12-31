#!/bin/bash
# Runs the Blood compiler (0.0.23) on a copy of the sources. On Windows it runs inside WSL, where the file system is faster.
#   scripts/blood.sh wasm pulso_edge.root:edge pulso_panel.root:panel
#   scripts/blood.sh run "test edge"
#   scripts/blood.sh site
set -euo pipefail
case "$(uname -s)" in MINGW*|MSYS*)
  root="$(cygpath -u "$(cd "$(dirname "$0")/.." && pwd)")"
  win="/mnt${root}"
  exec env -i SYSTEMROOT="${SYSTEMROOT:-C:\\Windows}" MSYS_NO_PATHCONV=1 /c/Windows/System32/wsl.exe -d "${PULSO_WSL:-Ubuntu}" -- env PATH=/usr/local/bin:/usr/bin:/bin bash "$win/scripts/blood.sh" "$@" ;;
esac
src="$(cd "$(dirname "$0")/.." && pwd)"
ws="${PULSO_BUILD:-$HOME/.cache/pulso-build}"
mkdir -p "$ws/tree/target"
export PATH="$HOME/.blood/bin:$PATH" BLOOD_CALLS=off
# only one copy at a time when several commands start together
flock "$ws/lock" rsync -a --delete --exclude=/node_modules --exclude=/work --exclude=/dist --exclude=/target --exclude=.git --exclude=.wrangler \
  --include='*/' --include='*.blood' --include='*.json' --include='*.js' --include='*.css' --include='public/**' --exclude='*' \
  "$src/" "$ws/tree/"
cd "$ws/tree"
mode="$1"; shift
if [ "$mode" = run ]; then
  # one store per command lets several run at the same time
  exec blood --db "$ws/store-${1//[^a-z]/-}" $1
fi
mkdir -p "$src/target"
if [ "$mode" = site ]; then
  blood --db "$ws/store-site" build pulso_site.main -o target/site >/dev/null
  mkdir -p target/js; cp "$src"/target/js/*.js target/js/; cp "$src"/target/*.wasm target/
  rm -rf "$ws/dist"; ./target/site "$ws/dist" "$@"
  mkdir -p "$src/dist"; rsync -a --delete "$ws/dist/" "$src/dist/"
  exit 0
fi
pids=()
for spec in "$@"; do
  root="${spec%%:*}"; out="${spec##*:}"
  ( blood --db "$ws/store-$out" build "$root" -o "target/$out.wasm" --emit cdylib --target wasm32-unknown-unknown --opt z \
      && cp "target/$out.wasm" "$src/target/$out.wasm" && echo "$out.wasm $(stat -c %s "target/$out.wasm") B" ) & pids+=($!)
done
rc=0; for p in "${pids[@]}"; do wait "$p" || rc=1; done; exit $rc
