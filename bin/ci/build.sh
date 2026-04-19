#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/setup.sh"

npx turbo run build \
  --filter=web \
  --filter=api \
  --filter=@openpieces/engine \
  --filter=@openpieces/piece-http \
  --filter=@openpieces/piece-data-mapper \
  --filter=@openpieces/piece-approval \
  --filter=@openpieces/piece-webhook

# Build additional piece filters if provided via env
if [ -n "${PIECE_FILTERS:-}" ]; then
  eval npx turbo run build $PIECE_FILTERS
fi
