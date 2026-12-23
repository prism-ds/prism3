#!/usr/bin/env bash
# #6152 — Stop a job whose merge group has left the merge queue.
#
# Run by ci.yml's "This merge group is still in the queue (#6152)" steps: right after the checkout in every job but
# `gates`, and again before a job's later long suites. When the queue rebuilds, GitHub deletes the old group's
# `gh-readonly-queue/main/...` branch and starts a new group, but the old group's run keeps going: its result can merge
# nothing, and its jobs still take a runner each, for up to two hours on a busy night. This fails such a job at once.
#
# IT CAN NEVER PASS ANYTHING. Its only two outcomes are "carry on" (exit 0, and every gate still runs) and a failed job,
# which fails `gates`. So the one harm it could do is to stop a group that is still queued, and every doubt carries on:
#   - an event other than `merge_group`, or a ref that is not a queue branch: nothing to look up;
#   - a lookup that fails, times out, or answers without `refs/heads/main`: the branch was not shown to be gone. `main`
#     is asked for in the same call, so an empty or partial answer is told apart from a deleted branch;
#   - a second lookup, after a pause, must say the same. One odd answer stops nothing.
#
# The lookup is `git ls-remote origin`, which `contents: read` already covers. The branch is deleted on a merge too, and
# that stops nothing either: a group merges only after `gates`, the run's last job, has passed.
#
# The test is `.github/scripts/test-queue-exit.sh`. The PRISM3_* variables exist for it; CI sets none of them.
set -u

REMOTE=${PRISM3_QUEUE_REMOTE:-origin}
PAUSE=${PRISM3_QUEUE_PAUSE:-sleep 10}
MAIN=refs/heads/main

carry_on() { echo "merge-queue check: $1, so this job carries on"; exit 0; }

[ "${GITHUB_EVENT_NAME:-}" = merge_group ] || carry_on "event '${GITHUB_EVENT_NAME:-<unset>}' is not a merge group"
REF=${GITHUB_REF:-}
case "$REF" in
  refs/heads/gh-readonly-queue/main/?*) ;;
  *) carry_on "ref '${REF:-<unset>}' is not a merge-queue branch" ;;
esac

# Carries on unless the remote answered, listed main, and did not list this group's branch.
gone_or_carry_on() {
  local out
  out=$(GIT_TERMINAL_PROMPT=0 timeout 30 git ls-remote "$REMOTE" "$MAIN" "$REF" 2>&1) || carry_on "the lookup failed ($(tail -n 1 <<<"$out"))"
  cut -f 2 <<<"$out" | grep -qxF "$MAIN" || carry_on "the answer does not list $MAIN, so it is not a full one"
  if cut -f 2 <<<"$out" | grep -qxF "$REF"; then carry_on "the group's branch still exists"; fi
}

gone_or_carry_on
$PAUSE
gone_or_carry_on
echo "::error::This merge group has left the queue: $REF no longer exists, so nothing this run finds can merge. Stopping the job to free its runner (#6152)."
exit 1
