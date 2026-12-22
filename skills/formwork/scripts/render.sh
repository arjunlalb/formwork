#!/usr/bin/env bash
# Render a manifest as a self-contained HTML review page: scripts/render.sh <x.formwork.json> [out.html]
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/_resolve.sh"
[ $# -ge 1 ] || { echo "usage: render.sh <path/to/x.formwork.json> [out.html]" >&2; exit 2; }
args=("$(abs "$1")"); [ $# -ge 2 ] && args+=(--out "$(abs "$2")")
cd "$repo" && exec npx --no-install tsx src/cli.ts render "${args[@]}"
