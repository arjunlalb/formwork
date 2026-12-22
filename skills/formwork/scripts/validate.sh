#!/usr/bin/env bash
# Validate a formwork: scripts/validate.sh <path/to/x.formwork.json>
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/_resolve.sh"
[ $# -ge 1 ] || { echo "usage: validate.sh <path/to/x.formwork.json>" >&2; exit 2; }
cd "$repo" && exec npx --no-install tsx src/cli.ts "$(abs "$1")"
