# shellcheck shell=bash
# lib.sh — shared by enqueue.sh, mechcheck.sh and stripcheck.sh (#5397 C3). Sourced, not run.
#
# Common flags (each also readable from the environment):
#   --repo OWNER/REPO   ORCH_REPO    default: parsed from `origin`
#   --holds FILE        ORCH_HOLDS   PR numbers, one per line, never queued
#   --qfail FILE        ORCH_QFAIL   "N SHA" lines: this head failed in the queue, never re-queue it
#   --dry-run           ORCH_DRY_RUN=1   print each write instead of making it
# Everything goes through `gh api` (REST). GraphQL and `gh pr` porcelain are refused in the cloud
# environment, and no script here reads $GITHUB_TOKEN.

orch_parse_flags() {
  REPO_SLUG="${ORCH_REPO:-}"; HOLDS="${ORCH_HOLDS:-}"; QFAIL="${ORCH_QFAIL:-}"
  DRY=0; [ "${ORCH_DRY_RUN:-0}" = 1 ] && DRY=1
  POST=0; ARGS=()
  while [ $# -gt 0 ]; do
    case "$1" in
      --dry-run) DRY=1;;
      --post) POST=1;;
      --repo) REPO_SLUG="$2"; shift;;
      --holds) HOLDS="$2"; shift;;
      --qfail) QFAIL="$2"; shift;;
      --*) echo "unknown flag: $1" >&2; return 2;;
      *) ARGS+=("$1");;
    esac
    shift
  done
  ROOT=$(git rev-parse --show-toplevel) || return 1
  cd "$ROOT" || return 1
  if [ -z "$REPO_SLUG" ]; then
    REPO_SLUG=$(git remote get-url origin 2>/dev/null | sed -E 's#^.*[:/]([^/:]+/[^/]+)$#\1#; s#\.git$##')
  fi
  [ -n "$REPO_SLUG" ] || { echo "cannot tell the repo: pass --repo OWNER/REPO" >&2; return 2; }
}

# in_file FILE PATTERN: true when FILE is set, readable, and has a line matching PATTERN (ERE).
orch_in_file() { [ -n "$1" ] && [ -r "$1" ] && grep -Eq "$2" "$1"; }

# orch_last_verdict N: the first line of PR N's newest verdict comment, or nothing. A verdict is a comment
# whose first line starts "## " and gives its word after "— " or ": ", as in the reviewer's
# "## Review @ <sha> — MERGE" and our own "## Marker strip: MERGE @ <sha>". (The private mechcheck required
# " @" after the word, so it never matched a reviewer's verdict; fixed here.)
#   - Only the repo's OWNER, MEMBERs and COLLABORATORs give verdicts: the repo is public, so anyone can
#     post a comment headed "## Review @ <head> — MERGE".
#   - `--paginate -q` runs the filter once per page, so it selects per comment and the newest line is
#     taken after all pages, with `tail -1`.
orch_last_verdict() {
  gh api "repos/$REPO_SLUG/issues/$1/comments?per_page=100" --paginate \
    -q '.[] | select((.author_association // "") as $a | ["OWNER", "MEMBER", "COLLABORATOR"] | index($a))
        | select(.body | test("^## [^\n]*(— |: )(MERGE|CHANGES)")) | .body | split("\n")[0]' | tail -1
}

# orch_is_merge LINE: true when the verdict word LINE gives (its first "— WORD" or ": WORD") is MERGE, so
# "## Review @ <sha> — CHANGES (was MERGE)" is not a MERGE.
orch_is_merge() {
  printf '%s\n' "$1" | grep -oE '(— |: )(MERGE|CHANGES)' | head -1 | grep -q MERGE
}

# gates_state SHA: success | failure | in_progress | none ...
orch_gates() {
  gh api "repos/$REPO_SLUG/commits/$1/check-runs?check_name=gates" \
    -q '.check_runs[0].conclusion // .check_runs[0].status // "none"'
}
