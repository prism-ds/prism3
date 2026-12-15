#!/bin/bash
# enqueue.sh [flags] N... : add PRs to the merge queue only if gates=success at the exact head, the PR
# is not conflicting, and the last review verdict is MERGE at that head. Prints one line per PR.
# Flags and environment: lib.sh. --dry-run prints the enqueue instead of doing it.
set -u
. "$(dirname "$0")/lib.sh"
orch_parse_flags "$@" || exit $?
for n in ${ARGS[@]+"${ARGS[@]}"}; do
  orch_in_file "$HOLDS" "^$n\$" && { echo "$n SKIP held (${HOLDS})"; continue; }
  # QFAIL: "N SHA" lines = this head failed in the merge queue for a real reason; never re-queue that head
  if orch_in_file "$QFAIL" "^$n "; then
    h0=$(gh api "repos/$REPO_SLUG/pulls/$n" -q .head.sha)
    orch_in_file "$QFAIL" "^$n $h0" && { echo "$n SKIP queue-failed at this head"; continue; }
  fi
  read -r h st merged am <<<"$(gh api "repos/$REPO_SLUG/pulls/$n" -q '[.head.sha, .mergeable_state, (.merged_at != null), (.auto_merge != null)] | @tsv')"
  [ "$merged" = true ] && { echo "$n MERGED"; continue; }
  [ "$am" = true ] && { echo "$n already queued ($st)"; continue; }
  inq=$(gh api "repos/$REPO_SLUG/issues/$n/timeline?per_page=100" --paginate \
    -q '.[]|select(.event=="added_to_merge_queue" or .event=="removed_from_merge_queue")|.event' | tail -1)
  [ "$inq" = added_to_merge_queue ] && { echo "$n in merge queue"; continue; }
  g=$(orch_gates "$h")
  [ "$g" != success ] && { echo "$n SKIP gates=$g"; continue; }
  for _ in 1 2 3; do [ "$st" != unknown ] && break; sleep "${ORCH_SLEEP:-4}"; st=$(gh api "repos/$REPO_SLUG/pulls/$n" -q .mergeable_state); done
  case "$st" in clean|blocked|unstable|has_hooks) ;; *) echo "$n SKIP state=$st"; continue;; esac
  v=$(orch_last_verdict "$n")
  orch_is_merge "$v" && echo "$v" | grep -q "${h:0:8}" || { echo "$n SKIP no MERGE verdict at head ${h:0:8}"; continue; }
  if [ $DRY = 1 ]; then echo "$n ENQUEUE (dry run) $h"; continue; fi
  gh api -X DELETE "repos/$REPO_SLUG/pulls/$n/ccr/auto_merge" >/dev/null 2>&1
  echo "$n ENQUEUE $h $(gh api -X PUT "repos/$REPO_SLUG/pulls/$n/ccr/auto_merge" -f merge_method=squash 2>&1)"
done
