#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/setup.sh"

npx turbo run build --filter=web --filter=api --filter=@activepieces/engine
pnpm run test:e2e
