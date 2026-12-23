#!/usr/bin/env bash
# #6147 — A push to `main` relies on the merge-queue run that already passed on the same commit, or runs every gate.
#
#   bash .github/scripts/push-relies.sh lookup   main-push.yml's `lookup` job: writes `run=<id>` to $GITHUB_OUTPUT, or `run=`
#   bash .github/scripts/push-relies.sh decide   main-push.yml's `gates` job: green on that run, or on this push's own
#
# WHAT IT MAY RELY ON. The merge queue moves `main` to the very commit its `merge_group` run tested, so the push run
# repeated every gate on it. `lookup` names a run only when all of these hold, each read from GitHub's answer or this
# checkout: the run is of ci.yml, for a merge group of `main`; it completed with `success`; its commit is exactly this
# push's; and the group's parent, which ends its branch name, is exactly this commit's first parent. So each gate that
# compares with a parent compared with the same one (#2617, #4106).
#
# THE DEFAULT IS TO RUN. No such run, a direct push, a queue bypass, an API error, an answer that does not parse: each
# writes an empty `run`, exits 0, and every gate runs. `decide` then asks for those results.
#
# The test is `.github/scripts/test-push-relies.sh`. PRISM3_API stands in for `gh api` there; CI sets nothing.
set -u

API=${PRISM3_API:-gh api}

lookup() {
  local sha=${GITHUB_SHA:-} parent answer id reason
  run_all() { echo "No merge-queue run stands in for this push: $1. Every gate runs."; echo "run=" >> "${GITHUB_OUTPUT:-/dev/stdout}"; exit 0; }
  [ "${GITHUB_EVENT_NAME:-}" = push ] && [ "${GITHUB_REF:-}" = refs/heads/main ] || run_all "this is not a push to main"
  [[ "$sha" =~ ^[0-9a-f]{40}$ ]] || run_all "the commit '${sha:-<unset>}' is not a full SHA"
  parent=$(git rev-parse --verify --quiet "$sha^1^{commit}") || run_all "the commit's first parent is not in this checkout"
  answer=$($API "repos/${GITHUB_REPOSITORY:-}/actions/workflows/ci.yml/runs?head_sha=$sha&event=merge_group&per_page=100") || run_all "the lookup failed"
  # Every condition is checked here, on each run: the query's own filters are a convenience, never the proof.
  id=$(jq -r --arg sha "$sha" --arg parent "$parent" '
    [.workflow_runs[]
      | select(.path == ".github/workflows/ci.yml" and .event == "merge_group")
      | select(.head_sha == $sha)
      | select(.status == "completed" and .conclusion == "success")
      | select(.head_branch | test("^gh-readonly-queue/main/pr-[0-9]+-" + $parent + "$"))
      | .id] | first // ""' <<<"$answer" 2> /dev/null) || run_all "the answer does not parse"
  [[ "$id" =~ ^[0-9]+$ ]] || run_all "no merge-queue run passed on $sha over $parent"
  echo "Merge-queue run $id passed every gate on $sha over $parent, so this push relies on it."
  echo "run=$id" >> "${GITHUB_OUTPUT:-/dev/stdout}"
}

decide() { # NEEDS = toJSON(needs), with `lookup` (output `run`) and `all`
  local looked all run line
  fail() { echo "::error::$1"; exit 1; }
  looked=$(jq -er '.lookup.result' <<<"${NEEDS:-}" 2> /dev/null) && all=$(jq -er '.all.result' <<<"$NEEDS" 2> /dev/null) \
    || fail "NEEDS does not hold the results of \`lookup\` and \`all\`: ${NEEDS:-<unset>}"
  run=$(jq -r '.lookup.outputs.run // ""' <<<"$NEEDS")
  if [ "$all" = success ]; then echo "Every gate ran on this push and passed."; return 0; fi
  [ "$all" = skipped ] || fail "The gates on this push ended '$all'"
  { [ "$looked" = success ] && [[ "$run" =~ ^[0-9]+$ ]]; } || fail "The gates were skipped without a reason: \`lookup\` ended '$looked' and named run '${run:-none}'"
  line="Relied on merge-queue run ${GITHUB_SERVER_URL:-https://github.com}/${GITHUB_REPOSITORY:-}/actions/runs/$run, which passed every gate on this commit (#6147)."
  echo "$line"
  if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then echo "$line" >> "$GITHUB_STEP_SUMMARY"; fi
}

case "${1:-}" in
  lookup) lookup ;;
  decide) decide ;;
  *) echo "::error::push-relies.sh takes lookup or decide, not '${1:-}'"; exit 1 ;;
esac
