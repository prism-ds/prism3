#!/usr/bin/env bash
# #6152 — the test for queue-exit.sh, against a bare repository in $TMPDIR. No network, no wait.
#
#   bash .github/scripts/test-queue-exit.sh
#
# Cases, by name. Each expected exit is typed here.
#   gone/…    main is there and the group's branch is not, twice → exit 1, naming the branch. Another group's branch, or
#             one whose name only starts with this one's, is not this one.
#   live/…    the group's branch exists → exit 0.
#   back/…    gone on the first look, there on the second → exit 0.
#   error/…   the remote cannot be read → exit 0. A failed lookup never stops a job.
#   partial/… the answer lists no `main` → exit 0. An empty answer is not a deleted branch.
#   event/…   a pull request, a push and an unset event → exit 0, whatever the branches.
#   ref/…     a merge-group event on a ref that is not a queue branch, or on none → exit 0.
# Mutations, each failing here by name (measured when this was added): the `|| carry_on` after the failed lookup made
# `|| true` → `error/said`; the `main` test removed → `partial/exit`; both removed → `error/exit`, `partial/exit`; the
# second look removed → `back/exit`; the final `exit 1` made `exit 0` → `gone/exit`; the event test removed →
# `event/pull_request`, `event/push`, `event/unset`; the branch test removed → `live/exit`, `back/exit`.
set -u

HERE=$(cd "$(dirname "$0")" && pwd)
SUBJECT="${SUBJECT:-$HERE/queue-exit.sh}"
WORK=$(mktemp -d "${TMPDIR:-/tmp}/p3-queue-exit.XXXXXX")
trap 'rm -rf "$WORK"' EXIT
fails=0
check() { # name, condition-result (0 = held)
  if [ "$2" -eq 0 ]; then echo "  ok   $1"; else echo "  FAIL $1"; fails=$((fails + 1)); fi
}

GROUP=refs/heads/gh-readonly-queue/main/pr-7-0123456789abcdef0123456789abcdef01234567
OTHER=refs/heads/gh-readonly-queue/main/pr-8-0123456789abcdef0123456789abcdef01234567
SEED="$WORK/seed"
git init -q "$SEED"
git -C "$SEED" -c user.name=t -c user.email=t@example.invalid commit -q --allow-empty -m seed
SHA=$(git -C "$SEED" rev-parse HEAD)
remote() { # name, refs… → a bare repository holding those refs
  local dir="$WORK/$1"; shift
  git clone -q --bare "$SEED" "$dir"
  git -C "$dir" for-each-ref --format='delete %(refname)' | git -C "$dir" update-ref --stdin
  for r in "$@"; do git -C "$dir" update-ref "$r" "$SHA"; done
}
run() { # remote name, event, ref, pause command → sets `out` and `code`
  out=$(GITHUB_EVENT_NAME="$2" GITHUB_REF="$3" PRISM3_QUEUE_REMOTE="$WORK/$1" PRISM3_QUEUE_PAUSE="${4:-true}" bash "$SUBJECT" 2>&1)
  code=$?
}
exits() { [ "$code" -eq "$1" ]; echo $?; }
says() { grep -qF -- "$1" <<<"$out"; echo $?; }

remote gone refs/heads/main "$OTHER"
run gone merge_group "$GROUP"
check 'gone/exit' "$(exits 1)"
check 'gone/named' "$(says "::error::This merge group has left the queue: $GROUP no longer exists")"

remote live refs/heads/main "$GROUP"
run live merge_group "$GROUP"
check 'live/exit' "$(exits 0)"
check 'live/said' "$(says "the group's branch still exists")"
remote longer refs/heads/main "$GROUP-again"
run longer merge_group "$GROUP"
check 'gone/another branch with a longer name' "$(exits 1)"

cat > "$WORK/bring-back" << EOF
#!/usr/bin/env bash
git -C "$WORK/back" update-ref "$GROUP" "$SHA"
EOF
chmod +x "$WORK/bring-back"
remote back refs/heads/main
run back merge_group "$GROUP" "$WORK/bring-back"
check 'back/exit' "$(exits 0)"

run no-such-remote merge_group "$GROUP"
check 'error/exit' "$(exits 0)"
check 'error/said' "$(says 'the lookup failed')"

remote partial "$OTHER"
run partial merge_group "$GROUP"
check 'partial/exit' "$(exits 0)"
check 'partial/said' "$(says 'does not list refs/heads/main')"

for e in pull_request push ""; do
  run gone "$e" "$GROUP"
  check "event/${e:-unset}" "$(exits 0)"
done
run gone merge_group refs/heads/some-branch
check 'ref/not a queue branch' "$(exits 0)"
run gone merge_group ""
check 'ref/unset' "$(exits 0)"

if [ "$fails" -gt 0 ]; then echo "✗ $fails case(s) failed"; exit 1; fi
echo "✓ all cases hold"
