#!/bin/bash
# stripcheck.sh [flags] [--post] N... : #5397 C3. For each PR, decide whether every push since its last
# "## ... MERGE @ <sha>" verdict is a pure DRAFT-marker strip, so no delta-review lane is needed:
#   - no merge commits since the verdict (a merge goes through mechcheck.sh, or a reviewer);
#   - no commit changes anything except removing DRAFT markers: each changed line equals its old self
#     minus the marker (stripdiff.py has the shapes and the rule);
#   - CI `gates` = success at the head.
# Prints STRIP or NOT with the reason. --post: on STRIP, post "## Marker strip: MERGE @ <head>" with the
# evidence (--dry-run prints it instead). Flags and environment: lib.sh.
set -u
. "$(dirname "$0")/lib.sh"
orch_parse_flags "$@" || exit $?
HERE=$(cd "$(dirname "$0")" && pwd)
for n in ${ARGS[@]+"${ARGS[@]}"}; do
  head=$(gh api "repos/$REPO_SLUG/pulls/$n" -q .head.sha)
  vline=$(orch_last_verdict "$n")
  orch_is_merge "$vline" || { echo "$n NOT last verdict is not MERGE: $vline"; continue; }
  vsha=$(echo "$vline" | grep -oE '[0-9a-f]{40}' | head -1)
  [ "$vsha" = "$head" ] && { echo "$n NOT already verdict at head"; continue; }
  git fetch -q origin "refs/pull/$n/head" 2>/dev/null; git fetch -q origin "$vsha" 2>/dev/null
  git merge-base --is-ancestor "$vsha" "$head" || { echo "$n NOT verdict sha not an ancestor of head (rewritten?)"; continue; }
  merges=$(git rev-list --merges "$vsha..$head" | wc -l | tr -d ' ')
  [ "$merges" -gt 0 ] && { echo "$n NOT $merges merge commit(s) since verdict (use mechcheck.sh)"; continue; }
  total=0; why=""; commits=0
  for c in $(git rev-list --reverse "$vsha..$head"); do
    commits=$((commits+1))
    r=$(git diff -U0 --no-renames --no-ext-diff "$c^" "$c" | python3 "$HERE/stripdiff.py")
    case "$r" in
      OK\ *) total=$((total + ${r#OK }));;
      *) why="${c:0:8}: ${r#BAD }"; break;;
    esac
  done
  [ -n "$why" ] && { echo "$n NOT changes more than markers: $why"; continue; }
  [ "$total" -eq 0 ] && { echo "$n NOT no marker removed since verdict"; continue; }
  g=$(orch_gates "$head")
  [ "$g" != success ] && { echo "$n NOT gates=$g at head"; continue; }
  echo "$n STRIP ${head:0:8} (since ${vsha:0:8}; $commits commit(s), $total line(s) lost a marker)"
  if [ $POST = 1 ]; then
    body="## Marker strip: MERGE @ \`$head\`

Per #5397, this push needs no delta-review lane:
- The last verdict is \`$vline\` (\`$vsha\`), an ancestor of this head.
- There are no merge commits since it. The $commits commit(s) after it change only DRAFT markers: $total line(s) each equal their old selves minus the marker, and no other line, file, mode or newline changed.
- CI \`gates\` = success on \`$head\`."
    if [ $DRY = 1 ]; then echo "(dry run) would post to #$n:"; echo "$body"
    else gh api "repos/$REPO_SLUG/issues/$n/comments" -f body="$body" -q .html_url; fi
  fi
done
