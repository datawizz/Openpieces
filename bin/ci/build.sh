#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/setup.sh"

npx turbo run build \
  --filter=web \
  --filter=api \
  --filter=@activepieces/engine \
  --filter=@activepieces/piece-http \
  --filter=@activepieces/piece-data-mapper \
  --filter=@activepieces/piece-approval \
  --filter=@activepieces/piece-webhook

# Build additional piece filters if provided via env
if [ -n "${PIECE_FILTERS:-}" ]; then
  eval npx turbo run build $PIECE_FILTERS
fi
