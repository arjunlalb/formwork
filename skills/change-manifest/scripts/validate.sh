#!/usr/bin/env bash
# Validate a change manifest. Resolves the change-manifest repo from this script's real path,
# so it works when the skill folder is symlinked into ~/.claude/skills.
set -euo pipefail
src="${BASH_SOURCE[0]}"
while [ -L "$src" ]; do
  dir="$(cd -P "$(dirname "$src")" && pwd)"; src="$(readlink "$src")"; [[ $src != /* ]] && src="$dir/$src"
done
# Repo root: $CHANGE_MANIFEST_HOME if set, else two levels above the real skill dir (symlink install),
# else the default clone location (copy install).
repo="${CHANGE_MANIFEST_HOME:-$(cd -P "$(dirname "$src")/../../.." && pwd)}"
[ -f "$repo/src/cli.ts" ] || repo="$HOME/Work/harness/change-manifest"
[ -f "$repo/src/cli.ts" ] || { echo "change-manifest repo not found from $src" >&2; exit 2; }
[ $# -ge 1 ] || { echo "usage: validate.sh <path/to/x.change.json>" >&2; exit 2; }
file="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
cd "$repo" && exec npx --no-install tsx src/cli.ts "$file"
