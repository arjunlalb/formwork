#!/usr/bin/env bash
# Lock a manifest as approved: scripts/approve.sh <path/to/x.formwork.json> <approver name>
# Run ONLY after the user has explicitly said yes in chat.
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/_resolve.sh"
[ $# -ge 2 ] || { echo "usage: approve.sh <path/to/x.formwork.json> <approver name>" >&2; exit 2; }
cd "$repo" && exec npx --no-install tsx src/cli.ts approve "$(abs "$1")" --by "$2"
