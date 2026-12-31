#!/bin/bash
# Type checks and unit tests, all at the same time.
cd "$(dirname "$0")/.."
pids=()
for c in "check edge" "check panel" "check site" "test edge" "test panel"; do bash scripts/blood.sh run "$c" & pids+=($!); done
rc=0; for p in "${pids[@]}"; do wait "$p" || rc=1; done; exit $rc
