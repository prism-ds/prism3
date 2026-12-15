#!/bin/bash
# mechcheck.sh [flags] [--post] N... : owner decision 2026-11-21 (#4106). For each PR, decide whether every
# push since its last "## ... MERGE @ <sha>" verdict is a purely mechanical refresh. Prints MECH or NOT with
# the reason. --post: on MECH, post "## Mechanical refresh: MERGE @ <head>" with the evidence (--dry-run
# prints it instead). Flags and environment: lib.sh.
set -u
. "$(dirname "$0")/lib.sh"
orch_parse_flags "$@" || exit $?
for n in ${ARGS[@]+"${ARGS[@]}"}; do
  head=$(gh api "repos/$REPO_SLUG/pulls/$n" -q .head.sha)
  vline=$(orch_last_verdict "$n")
  orch_is_merge "$vline" || { echo "$n NOT last verdict is not MERGE: $vline"; continue; }
  vsha=$(echo "$vline" | grep -oE '[0-9a-f]{40}' | head -1)
  [ "$vsha" = "$head" ] && { echo "$n NOT already verdict at head"; continue; }
  git fetch -q origin "refs/pull/$n/head" 2>/dev/null; git fetch -q origin "$vsha" 2>/dev/null
  git merge-base --is-ancestor "$vsha" "$head" || { echo "$n NOT verdict sha not an ancestor of head (rewritten?)"; continue; }
  nonmerge=$(git rev-list --no-merges --first-parent "$vsha..$head" | wc -l | tr -d ' ')
  [ "$nonmerge" -gt 0 ] && { echo "$n NOT $nonmerge non-merge commit(s) since verdict"; continue; }
  bad=""; files_all=""
  for m in $(git rev-list --merges --first-parent "$vsha..$head"); do
    files=()   # bash 3.2 (macOS) has no mapfile
    while IFS= read -r f; do [ -n "$f" ] && files+=("$f"); done < <(git show --remerge-diff --format= --name-only "$m" | sort -u)
    files_all="$files_all ${files[*]+"${files[*]}"}"
    for f in ${files[@]+"${files[@]}"}; do
      case "$f" in
        packages/engine/test-arms.txt) ;;
        packages/engine/test-arms/*)
          # #4501's per-arm registry: mechanical only if the file is the one line its name encodes
          b=$(basename "$f"); want="$(echo "${b%__*}" | sed 's#__#/#g') #${b##*__}"
          got=$(git show "$head:$f" 2>/dev/null)
          [ -z "$got" ] || [ "$got" = "$want" ] || bad="$bad $f(arm-content)";;
        docs/public/guides/*.md)
          # citation-only: the conflicted hunk's lines must be equal once path:lines#hash stamps are normalized
          d=$(git show --remerge-diff --format= "$m" -- "$f" | grep -E '^[+-][^+-]' | grep -vE '^-(<<<<<<<|=======|>>>>>>>)' | sed -E 's/:[0-9]+(-[0-9]+)?(,[0-9]+(-[0-9]+)?)*(#[0-9a-f]{6,})?/:N/g')
          plus=$(echo "$d" | grep '^+' | sed 's/^+//' | sort -u); minus=$(echo "$d" | grep '^-' | sed 's/^-//' | sort -u)
          [ "$plus" = "$minus" ] || bad="$bad $f(non-citation)";;
        packages/engine/out/*|packages/engine/schema/lever-manifest.json|*/commands.json|*.generated.*) ;;
        *) bad="$bad $f";;
      esac
    done
  done
  [ -n "$bad" ] && { echo "$n NOT hand-resolved outside mechanical set:$bad"; continue; }
  g=$(orch_gates "$head")
  [ "$g" != success ] && { echo "$n NOT gates=$g at head"; continue; }
  echo "$n MECH ${head:0:8} (since ${vsha:0:8}; remerge files:$(echo $files_all | tr '\n' ' ' | sed 's/^ *//'))"
  if [ $POST = 1 ]; then
    body="## Mechanical refresh: MERGE @ \`$head\`

Per the owner decision of 2026-11-21 (#4106), this push needs no reviewer session:
- There are no non-merge commits since the last verdict, \`$vline\` (\`$vsha\`).
- The only hand-resolved files in the remerge-diffs are: $(echo $files_all | tr '\n' ' '). That's test-arms, citation-only guide lines (identical once the stamps are normalized) or regenerated artifacts.
- CI \`gates\` = success on \`$head\`."
    if [ $DRY = 1 ]; then echo "(dry run) would post to #$n:"; echo "$body"
    else gh api "repos/$REPO_SLUG/issues/$n/comments" -f body="$body" -q .html_url; fi
  fi
done
