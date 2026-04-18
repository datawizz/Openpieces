#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/setup.sh"

npm run lint-core

# If framework/common pieces changed, lint all pieces
if [ "${LINT_ALL_PIECES:-false}" = "true" ]; then
  npm run lint-pieces
fi
