# Sourced by validate.sh / approve.sh. Sets $repo to the formwork repo root.
# Order: $FORMWORK_HOME, then three levels above this script's real dir (symlink install),
# then ~/Work/formwork (copy install).
here="$(cd -P "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo="${FORMWORK_HOME:-$here/../../..}"
[ -f "$repo/src/cli.ts" ] || repo="$HOME/Work/formwork"
[ -f "$repo/src/cli.ts" ] || { echo "formwork repo not found (set FORMWORK_HOME)" >&2; exit 2; }
repo="$(cd -P "$repo" && pwd)"
abs() { echo "$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"; }
