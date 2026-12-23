#!/usr/bin/env bash
# #6147 — the test for push-relies.sh, with a stand-in for `gh api` and a two-commit repository in $TMPDIR. No network.
#
#   bash .github/scripts/test-push-relies.sh
#
# Cases, by name. Each expected answer is typed here.
#   lookup/…  one answer from the API each → the run relied on. Only `lookup/match` and `lookup/one of several` may name
#             one. Every other case is one condition broken, and must name none: every gate then runs.
#   decide/…  the two jobs' results → green or red. A skip with no named run is red.
# Mutations, each failing here by name (measured when this was added): the `head_sha` test removed → `lookup/another
# commit`; the `conclusion` test removed → `lookup/failed run`, `lookup/canceled run`, `lookup/unfinished run`; the
# parent dropped from the branch test → `lookup/another parent`; the event test removed → `lookup/pull request run`; the
# path test removed → `lookup/another workflow`; the failed lookup ignored → `lookup/api error said`; the skip's reason
# not asked → `decide/skipped, no run`, `decide/skipped, lookup failed`; `all`'s result not read → `decide/failed`,
# `decide/canceled`.
set -u

HERE=$(cd "$(dirname "$0")" && pwd)
SUBJECT="${SUBJECT:-$HERE/push-relies.sh}"
WORK=$(mktemp -d "${TMPDIR:-/tmp}/p3-push-relies.XXXXXX")
trap 'rm -rf "$WORK"' EXIT
fails=0
check() { # name, condition-result (0 = held)
  if [ "$2" -eq 0 ]; then echo "  ok   $1"; else echo "  FAIL $1"; fails=$((fails + 1)); fi
}

git init -q "$WORK/repo"; cd "$WORK/repo" || exit 1
commit() { git -c user.name=t -c user.email=t@example.invalid commit -q --allow-empty -m "$1"; git rev-parse HEAD; }
PARENT=$(commit parent); SHA=$(commit subject)
OTHER=0123456789abcdef0123456789abcdef01234567

run_json() { # the sound run, with one jq edit
  jq -nc --arg s "$SHA" --arg p "$PARENT" '{id: 71, path: ".github/workflows/ci.yml", event: "merge_group", head_sha: $s, status: "completed", conclusion: "success", head_branch: ("gh-readonly-queue/main/pr-9-" + $p)}' | jq -c --arg o "$OTHER" "$1"
}
answer() { jq -nc '{workflow_runs: [inputs]}' > "$WORK/answer"; }
look() { # event, ref, sha, exit of the stand-in → `named`, `out`
  printf '#!/usr/bin/env bash\ncat "%s"\nexit %s\n' "$WORK/answer" "${4:-0}" > "$WORK/api"; chmod +x "$WORK/api"; : > "$WORK/out"
  out=$(PRISM3_API="$WORK/api" GITHUB_EVENT_NAME="$1" GITHUB_REF="$2" GITHUB_SHA="$3" GITHUB_REPOSITORY=o/r GITHUB_OUTPUT="$WORK/out" bash "$SUBJECT" lookup 2>&1); code=$?
  named=$(cat "$WORK/out")
}
names() { [ "$code" -eq 0 ] && [ "$named" = "run=$1" ]; echo $?; }
push() { look push refs/heads/main "$SHA" "${1:-0}"; }

run_json . | answer; push
check 'lookup/match' "$(names 71)"
{ run_json '.head_sha = $o'; run_json '.conclusion = "failure"'; run_json '.id = 72'; } | answer; push
check 'lookup/one of several' "$(names 72)"
broken() { run_json "$2" | answer; push; check "lookup/$1" "$(names '')"; }
broken 'another commit' '.head_sha = $o'
broken 'failed run' '.conclusion = "failure"'
broken 'canceled run' '.conclusion = "cancelled"'
broken 'unfinished run' '.status = "in_progress" | .conclusion = null'
broken 'another parent' '.head_branch = "gh-readonly-queue/main/pr-9-" + $o'
broken 'another branch' '.head_branch |= sub("queue/main"; "queue/dev")'
broken 'pull request run' '.event = "pull_request"'
broken 'another workflow' '.path = ".github/workflows/other.yml"'
broken 'no id' 'del(.id)'
answer < /dev/null; push
check 'lookup/no run' "$(names '')"
echo 'not json' > "$WORK/answer"; push
check 'lookup/unreadable' "$(names '')"
run_json . | answer; push 1
check 'lookup/api error' "$(names '')"
check 'lookup/api error said' "$(grep -q 'the lookup failed' <<<"$out"; echo $?)"
look pull_request refs/heads/main "$SHA"
check 'lookup/not a push' "$(names '')"
look push refs/heads/dev "$SHA"
check 'lookup/not main' "$(names '')"
look push refs/heads/main "${SHA:0:7}"
check 'lookup/short sha' "$(names '')"
look push refs/heads/main "$PARENT"
check 'lookup/no parent' "$(names '')"

decide() { out=$(NEEDS="$1" GITHUB_REPOSITORY=o/r bash "$SUBJECT" decide 2>&1); code=$?; }
needs() { printf '{"lookup":{"result":"%s","outputs":{"run":"%s"}},"all":{"result":"%s","outputs":{}}}' "$1" "$2" "$3"; }
exits() { [ "$code" -eq "$1" ]; echo $?; }
decide "$(needs success 71 skipped)"
check 'decide/relied' "$(exits 0)"
check 'decide/relied, named' "$(grep -q 'actions/runs/71, which passed every gate on this commit' <<<"$out"; echo $?)"
decide "$(needs success '' success)"
check 'decide/ran and passed' "$(exits 0)"
decide "$(needs failure '' success)"
check 'decide/lookup failed, ran and passed' "$(exits 0)"
decide "$(needs success '' failure)"
check 'decide/failed' "$(exits 1)"
decide "$(needs success 71 cancelled)"
check 'decide/canceled' "$(exits 1)"
decide "$(needs success '' skipped)"
check 'decide/skipped, no run' "$(exits 1)"
decide "$(needs failure 71 skipped)"
check 'decide/skipped, lookup failed' "$(exits 1)"
decide '{}'
check 'decide/empty' "$(exits 1)"
decide 'not json'
check 'decide/unreadable' "$(exits 1)"

if [ "$fails" -gt 0 ]; then echo "✗ $fails case(s) failed"; exit 1; fi
echo "✓ all cases hold"
