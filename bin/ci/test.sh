#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/setup.sh"

pids=()

npx turbo run test --filter=@activepieces/engine --filter=@activepieces/shared &
pids+=($!)

npx turbo run test-ce test-ee test-cloud check-migrations --filter=api --concurrency=1 &
pids+=($!)

npx tsx bin/tools/scripts/check-migration-rollback.ts &
pids+=($!)

status=0
for pid in "${pids[@]}"; do
  if ! wait "$pid"; then
    status=1
  fi
done
exit $status
