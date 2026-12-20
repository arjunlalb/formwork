# Sourced by validate.sh / approve.sh. Sets $repo to the change-manifest repo root.
# Order: $CHANGE_MANIFEST_HOME, then three levels above this script's real dir (symlink install),
# then ~/Work/harness/change-manifest (copy install).
here="$(cd -P "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo="${CHANGE_MANIFEST_HOME:-$here/../../..}"
[ -f "$repo/src/cli.ts" ] || repo="$HOME/Work/harness/change-manifest"
[ -f "$repo/src/cli.ts" ] || { echo "change-manifest repo not found (set CHANGE_MANIFEST_HOME)" >&2; exit 2; }
repo="$(cd -P "$repo" && pwd)"
abs() { echo "$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"; }
