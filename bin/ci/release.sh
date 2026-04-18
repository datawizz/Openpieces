#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/setup.sh"

pnpm --dir packages/shared run build

VERSION=$(node --print "require('./package.json').version")
echo "Release version: $VERSION"

# Check for breaking migrations
pnpm exec tsx bin/tools/scripts/check-release-migrations.ts "${1:-$VERSION}"
