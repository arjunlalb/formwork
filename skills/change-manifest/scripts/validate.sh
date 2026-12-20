#!/usr/bin/env bash
# Validate a change manifest: scripts/validate.sh <path/to/x.change.json>
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/_resolve.sh"
[ $# -ge 1 ] || { echo "usage: validate.sh <path/to/x.change.json>" >&2; exit 2; }
cd "$repo" && exec npx --no-install tsx src/cli.ts "$(abs "$1")"
