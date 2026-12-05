#!/bin/bash
# Run the shared pattern checker over a diff and print a markdown findings table.
#
# Usage:
#   review-diff.sh <pr-number>   diff of that GitHub PR (needs `gh auth login`)
#   review-diff.sh -             unified diff from stdin
#   review-diff.sh <git-ref>     git diff <ref>...HEAD
#   review-diff.sh               git diff vs default base (origin/main, origin/master, …)
#
# Prints "No findings." when clean. Always exits 0 (the agent decides what to do).

set -u
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo_root="$(cd "$here/../../../.." && pwd)"
checker="$repo_root/.cursor/hooks/lib/check-patterns.sh"
[ -x "$checker" ] || { echo "checker not found at $checker" >&2; exit 0; }

arg="${1:-}"
default_base() {
  for ref in origin/main origin/master main master; do
    if git -C "$repo_root" rev-parse --verify -q "$ref" >/dev/null; then
      echo "$ref"
      return 0
    fi
  done
  return 1
}
get_diff() {
  if [ "$arg" = "-" ]; then
    cat
  elif printf '%s' "$arg" | grep -Eq '^[0-9]+$'; then
    command -v gh >/dev/null 2>&1 || { echo "gh CLI not installed" >&2; return 1; }
    gh auth status >/dev/null 2>&1 || { echo "gh is not authenticated: run 'gh auth login' first" >&2; return 1; }
    gh pr diff "$arg" 2>&1
  elif [ -n "$arg" ]; then
    git -C "$repo_root" diff "$arg...HEAD"
  else
    base=$(default_base) || { echo "Could not find origin/main, origin/master, main, or master" >&2; return 1; }
    git -C "$repo_root" diff "$base...HEAD"
  fi
}

diff=$(get_diff) || { echo "Could not obtain diff: $diff"; exit 0; }
[ -z "$diff" ] && { echo "Empty diff. No findings."; exit 0; }

findings=$(printf '%s\n' "$diff" | "$checker" --diff)
if [ -z "$findings" ]; then echo "No findings."; exit 0; fi

total=$(printf '%s\n' "$findings" | wc -l | tr -d ' ')
errors=$(printf '%s\n' "$findings" | grep -c '^ERROR' || true)
warns=$((total - errors))
files=$(printf '%s\n' "$findings" | cut -f2 | cut -d: -f1 | sort -u | wc -l | tr -d ' ')

echo "**Automated pattern check**: $total finding(s) in $files file(s) - $errors ERROR, $warns WARN"
echo
echo "| Severity | File:Line | Issue | Fix |"
echo "|---|---|---|---|"
# ERROR rows first, then by file:line. (The checker already collapses the
# repetitive "SQL built with a template literal" WARN to one row per file.)
printf '%s\n' "$findings" | sort -t$'\t' -k1,1 -k2,2 | awk -F'\t' '
  { gsub(/\|/, "\\|"); printf "| %s | `%s` | %s | %s |\n", $1, $2, $3, $4 }'
exit 0
