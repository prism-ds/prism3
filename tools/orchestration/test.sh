#!/bin/bash
# test.sh — offline tests for enqueue.sh, mechcheck.sh, stripcheck.sh (#5397 C3).
#
#   tools/orchestration/test.sh               run every case against the committed scripts
#   tools/orchestration/test.sh --mutations   also mutate each script and require a named case to fail
#
# No network, no real `gh`: a stub `gh` answers from fixture files, and the git half runs in a throwaway
# repo under $TMPDIR. Each case prints `PASS name` or `FAIL name: why`; exit 1 on any FAIL.
#
# Independence (docs/34-gate-independence.md): the expected line of every case is written out by hand
# below, and every repo state is built with plain git and printf — never with the script's own helpers
# or regexes. The mutation battery is what proves that: `--mutations` copies the scripts, breaks one
# decision per copy, and requires the case named beside it to FAIL. A case that stays green under its
# mutation is a case that does not test that decision.
set -u
SRC=$(cd "$(dirname "$0")" && pwd)
ORCH=${ORCH_DIR:-$SRC}
T=$(mktemp -d "${TMPDIR:-/tmp}/orch-test.XXXXXX"); trap 'rm -rf "$T"' EXIT
export GIT_AUTHOR_NAME=t GIT_AUTHOR_EMAIL=t@example.test GIT_COMMITTER_NAME=t GIT_COMMITTER_EMAIL=t@example.test
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_SYSTEM=/dev/null
export FIX="$T/fix" STUB_REPO=test/repo ORCH_SLEEP=0
mkdir -p "$FIX" "$T/bin"

# ---- the stub gh: `gh api [-X M] [--paginate] [-f k=v] [-q jq] PATH`, answered from $FIX ---------------
cat >"$T/bin/gh" <<'STUB'
#!/bin/bash
M=GET; Q=; F=(); P=; PG=0
while [ $# -gt 0 ]; do
  case "$1" in
    --paginate) PG=1;;
    api|-i|--include) ;;
    -X) M=$2; shift;;
    -q|--jq) Q=$2; shift;;
    -f|-F) F+=("$2"); shift;;
    *) P=$1;;
  esac; shift
done
[ "$M" = GET ] && [ ${#F[@]} -gt 0 ] && M=POST   # like gh: a field makes it a POST
case "$P" in repos/$STUB_REPO/*) ;; *) echo "stub gh: unexpected path $P" >&2; exit 1;; esac
p=${P#repos/$STUB_REPO/}; p=${p%%\?*}
if [ "$M" != GET ]; then
  echo "$M $p ${F[*]:-}" >>"$FIX/writes.log"
  out='{"html_url":"https://example.test/comment/1","enabled":true}'
else
  case "$p" in
    pulls/*)             f=$FIX/pulls_${p#pulls/}.json;;
    issues/*/comments)   f=$FIX/comments_$(echo "$p" | cut -d/ -f2).json;;
    issues/*/timeline)   f=$FIX/timeline_$(echo "$p" | cut -d/ -f2).json;;
    commits/*/check-runs) f=$FIX/checks_$(echo "$p" | cut -d/ -f2).json;;
    *) echo "stub gh: no route for $p" >&2; exit 1;;
  esac
  if [ -r "$f" ]; then out=$(cat "$f"); else case "$p" in commits/*) out='{"check_runs":[]}';; *) out='[]';; esac; fi
fi
# Pages: like gh, --paginate with -q runs the filter once PER PAGE, not once over the whole list.
if [ -n "${STUB_PAGE:-}" ] && printf '%s' "$out" | jq -e 'type == "array"' >/dev/null 2>&1; then
  len=$(printf '%s' "$out" | jq length); i=0
  while :; do
    chunk=$(printf '%s' "$out" | jq -c ".[$i:$((i + STUB_PAGE))]")
    if [ -n "$Q" ]; then printf '%s' "$chunk" | jq -r "$Q"; else printf '%s\n' "$chunk"; fi
    i=$((i + STUB_PAGE)); [ "$PG" = 1 ] && [ "$i" -lt "$len" ] || break
  done
  exit 0
fi
if [ -n "$Q" ]; then printf '%s' "$out" | jq -r "$Q"; else printf '%s\n' "$out"; fi
STUB
chmod +x "$T/bin/gh"; export PATH="$T/bin:$PATH"

# ---- fixtures -------------------------------------------------------------------------------------
PRN=100
newpr() { PRN=$((PRN+1)); N=$PRN; }
# pr N HEAD STATE [merged=false] [auto=false]
pr() { jq -n --arg h "$2" --arg s "$3" --argjson m "${4:-false}" --argjson a "${5:-false}" \
  '{head:{sha:$h},mergeable_state:$s,merged_at:(if $m then "2026-12-15T00:00:00Z" else null end),auto_merge:(if $a then {merge_method:"squash"} else null end)}' >"$FIX/pulls_$1.json"; }
# comments N "heading line"...   (one comment per argument; the first line is the heading)
comments() { local n=$1; shift; comments_as "$n" MEMBER "$@"; }
comments_as() { local n=$1 a=$2; shift 2; printf '%s\n' "$@" | jq -R --arg a "$a" '{body:., author_association:$a}' | jq -s . >"$FIX/comments_$n.json"; }
comments_mixed() { local n=$1; shift; printf '%s\n' "$@" | jq -R 'split("|") as $p | {author_association:$p[0], body:($p[1:]|join("|"))}' | jq -s . >"$FIX/comments_$n.json"; }
# timeline N event...
timeline() { local n=$1; shift; printf '%s\n' "$@" | jq -R '{event:.}' | jq -s . >"$FIX/timeline_$n.json"; }
# gates SHA conclusion|none     ("in_progress" is a status, not a conclusion)
gates() { case "$2" in in_progress|queued) jq -n --arg s "$2" '{check_runs:[{status:$s,conclusion:null}]}';; none) echo '{"check_runs":[]}';; *) jq -n --arg c "$2" '{check_runs:[{status:"completed",conclusion:$c}]}';; esac >"$FIX/checks_$1.json"; }
writes() { cat "$FIX/writes.log" 2>/dev/null; }
reset_writes() { rm -f "$FIX/writes.log"; }

# ---- the case runner ------------------------------------------------------------------------------
FAILS=0
pass() { echo "PASS $1"; }
fail() { echo "FAIL $1: $2"; FAILS=$((FAILS+1)); }
# expect NAME REGEX OUTPUT   — OUTPUT must match REGEX (ERE) in full-line form
expect() { if printf '%s\n' "$3" | grep -Eq -- "$2"; then pass "$1"; else fail "$1" "wanted /$2/, got: $(printf '%s' "$3" | head -3 | tr '\n' '|')"; fi; }
# expect_no_writes NAME / expect_writes NAME REGEX
expect_no_writes() { if [ -z "$(writes)" ]; then pass "$1"; else fail "$1" "wrote: $(writes | tr '\n' '|')"; fi; }
expect_writes() { if writes | grep -Eq -- "$2"; then pass "$1"; else fail "$1" "wanted a write /$2/, got: $(writes | tr '\n' '|')"; fi; }

SHA_A=aaaaaaaa11111111111111111111111111111111
SHA_B=bbbbbbbb22222222222222222222222222222222
V_OK="## Review @ $SHA_A — MERGE"

# ======================================================================================================
# enqueue.sh  (no git needed: a repo with a github-style origin, to prove the slug comes from `origin`)
# ======================================================================================================
E="$T/enq"; git init -q "$E" && git -C "$E" remote add origin git@github.com:test/repo.git
enq() { (cd "$E" && "$ORCH/enqueue.sh" "$@" 2>&1); }
good_pr() { newpr; pr $N $SHA_A clean; comments $N "$V_OK"; timeline $N; gates $SHA_A success; }

echo "# enqueue.sh"
printf '%s\n' 7 8 700 >"$T/holds.txt"
pr 7 $SHA_A clean; comments 7 "$V_OK"; gates $SHA_A success
expect enq-held "^7 SKIP held" "$(enq --holds "$T/holds.txt" --repo test/repo 7)"
expect enq-held-by-env "^7 SKIP held" "$(ORCH_HOLDS="$T/holds.txt" enq 7)"
pr 70 $SHA_A clean; comments 70 "$V_OK"; timeline 70
expect enq-hold-needs-exact-line "^70 ENQUEUE" "$(enq --holds "$T/holds.txt" --dry-run 70)"

printf '%s\n' "9 $SHA_A" >"$T/qfail.txt"
pr 9 $SHA_A clean; comments 9 "$V_OK"
expect enq-qfail-same-head "^9 SKIP queue-failed at this head" "$(enq --qfail "$T/qfail.txt" 9)"
pr 9 $SHA_B clean; comments 9 "## Review @ $SHA_B — MERGE"; gates $SHA_B success
expect enq-qfail-other-head "^9 ENQUEUE \(dry run\) $SHA_B" "$(enq --qfail "$T/qfail.txt" --dry-run 9)"

newpr; pr $N $SHA_A clean true; expect enq-merged "^$N MERGED" "$(enq $N)"
newpr; pr $N $SHA_A blocked false true; expect enq-already-queued "^$N already queued \(blocked\)" "$(enq $N)"
good_pr; timeline $N added_to_merge_queue; expect enq-in-merge-queue "^$N in merge queue" "$(enq $N)"
good_pr; timeline $N added_to_merge_queue removed_from_merge_queue; expect enq-removed-from-queue-proceeds "^$N ENQUEUE" "$(enq --dry-run $N)"
good_pr; gates $SHA_A failure; expect enq-gates-failure "^$N SKIP gates=failure" "$(enq $N)"
good_pr; gates $SHA_A in_progress; expect enq-gates-pending "^$N SKIP gates=in_progress" "$(enq $N)"
good_pr; gates $SHA_A none; expect enq-gates-none "^$N SKIP gates=none" "$(enq $N)"
good_pr; pr $N $SHA_A dirty; expect enq-state-dirty "^$N SKIP state=dirty" "$(enq $N)"
good_pr; pr $N $SHA_A unknown; expect enq-state-unknown "^$N SKIP state=unknown" "$(enq $N)"
good_pr; comments $N "## Review @ $SHA_A — CHANGES"; expect enq-verdict-changes "^$N SKIP no MERGE verdict at head aaaaaaaa" "$(enq $N)"
good_pr; comments $N "## Review @ $SHA_B — MERGE"; expect enq-verdict-other-head "^$N SKIP no MERGE verdict at head aaaaaaaa" "$(enq $N)"
good_pr; comments $N "## Review @ $SHA_A — MERGE" "## Review @ $SHA_A — CHANGES"; expect enq-latest-verdict-wins "^$N SKIP no MERGE verdict" "$(enq $N)"
good_pr; comments $N "## Ready @ $SHA_A"; expect enq-no-verdict "^$N SKIP no MERGE verdict" "$(enq $N)"
# a verdict counts only from the repo's owner, members and collaborators: this repo is public
good_pr; comments_as $N CONTRIBUTOR "$V_OK"; expect enq-outsider-merge-ignored "^$N SKIP no MERGE verdict" "$(enq $N)"
good_pr; comments_as $N NONE "$V_OK"; expect enq-stranger-merge-ignored "^$N SKIP no MERGE verdict" "$(enq $N)"
good_pr; comments_mixed $N "MEMBER|## Review @ $SHA_A — CHANGES" "NONE|$V_OK"; expect enq-outsider-cannot-override-changes "^$N SKIP no MERGE verdict" "$(enq $N)"
for role in OWNER MEMBER COLLABORATOR; do good_pr; comments_as $N $role "$V_OK"; expect "enq-verdict-from-$role-counts" "^$N ENQUEUE" "$(enq --dry-run $N)"; done
# the verdict word is the one the heading gives, not any MERGE in it
good_pr; comments $N "## Review @ $SHA_A — CHANGES (was MERGE)"; expect enq-heading-both-words "^$N SKIP no MERGE verdict" "$(enq $N)"
good_pr; comments $N "## Review @ $SHA_A — MERGE (was CHANGES)"; expect enq-heading-merge-then-changes "^$N ENQUEUE" "$(enq --dry-run $N)"
# more than one page of comments: the newest verdict on the LAST page decides, one line, no "null"
good_pr; comments $N "$V_OK" "## Review @ $SHA_A — CHANGES"; expect enq-paginated-newest-wins "^$N SKIP no MERGE verdict" "$(STUB_PAGE=1 enq $N)"
good_pr; comments $N "## Ready @ $SHA_A" "$V_OK" "just a comment"; expect enq-paginated-verdict-mid-list "^$N ENQUEUE \(dry run\) $SHA_A" "$(STUB_PAGE=1 enq --dry-run $N)"
for st in clean blocked unstable has_hooks; do good_pr; pr $N $SHA_A $st; expect "enq-state-$st-ok" "^$N ENQUEUE" "$(enq --dry-run $N)"; done
good_pr; reset_writes; out=$(enq --dry-run $N)
expect enq-dry-run-says-so "^$N ENQUEUE \(dry run\) $SHA_A" "$out"; expect_no_writes enq-dry-run-no-write
good_pr; reset_writes; out=$(enq $N)
expect enq-enqueue "^$N ENQUEUE $SHA_A " "$out"
expect_writes enq-enqueue-clears-then-sets "^DELETE pulls/$N/ccr/auto_merge" ; expect_writes enq-enqueue-squash "^PUT pulls/$N/ccr/auto_merge merge_method=squash"
good_pr; expect enq-uses-origin-slug "^$N ENQUEUE" "$(cd "$E" && env -u ORCH_REPO "$ORCH/enqueue.sh" --dry-run $N 2>&1)"
expect enq-repo-flag "^$N ENQUEUE" "$(enq --repo test/repo --dry-run $N)"
expect enq-unknown-flag "unknown flag" "$(enq --bogus 1)"

# ======================================================================================================
# the git half: mechcheck.sh and stripcheck.sh
# ======================================================================================================
O="$T/origin.git"; W="$T/work"
git init -q --bare "$O"; git init -q -b main "$W"; git -C "$W" remote add origin "$O"
g() { git -C "$W" "$@"; }
commit() { g add -A && g commit -q -m "$1"; }
put() { mkdir -p "$(dirname "$W/$1")"; printf '%s\n' "$2" >"$W/$1"; }   # put FILE LINE...: one line
put_lines() { local f=$1; shift; mkdir -p "$(dirname "$W/$f")"; printf '%s\n' "$@" >"$W/$f"; }
head_of() { g rev-parse HEAD; }

ARM=packages/engine/test-arms/foo__bar__12
GUIDE=docs/public/guides/g.md
put src/b.ts "const b = 1;"; put notes.txt "plain"; put "packages/engine/out/foo.json" x
put "$ARM" base; put "$GUIDE" "see a.ts:1-2#aaaaaa here"
put_lines src/a.ts \
  'const a = 1; // DRAFT (#5316)' \
  '// DRAFT (#5316): the words' \
  'const keep = 2;' \
  '/** DRAFT (#5316): doc */' \
  '// DRAFT (#5316)' \
  'tail'
put docs/row.md '| row text <!-- DRAFT (#5316) --> <!-- src: x -->'
put_lines docs/dd.md 'x // DRAFT (#5316)' '-- the reviewer must see this line go' 'end'
put_lines docs/pp.md 'y // DRAFT (#5316)' 'end'
put docs/hb.md 'md line  '
put_lines src/str.ts 'const s = "// DRAFT (#5316): hi";' 'const h = "<!-- DRAFT (#5316) -->";'
put docs/span.md 'show `<!-- DRAFT (#5316) -->` here'
put docs/apos.md "| don't skip <!-- DRAFT (#5316) -->"
put docs/plain.md 'DRAFT (#5316): visible words'
put src/c.ts "f(); // it's done <!-- DRAFT (#5316) -->"
put src/q.ts 'const q = "a \" b"; // DRAFT (#5316)'
: >"$W/empty.txt"; printf '%s' 'tail // DRAFT (#5316)' >"$W/nonl.txt"; printf '%s\n' 'tail2 // DRAFT (#5316)' >"$W/withnl.txt"
commit base; g branch -q base
BASE=$(head_of)

# pr_from NAME: branch NAME from base
branch() { g checkout -q -B "$1" "$BASE"; }
# publish N: push the branch head as refs/pull/N/head to origin, and make the PR fixture point at it
publish() { g push -q "$O" "HEAD:refs/pull/$1/head" -f 2>/dev/null; }
# verdict_at N SHA [heading]  — the last review verdict names SHA
verdict_at() { comments "$1" "${3:-## Review @ $2 — MERGE}"; }

# conflict_merge BRANCH FILE PRVAL MAINVAL RESOLVED : V = the PR's edit of FILE; then main edits it
# differently and is merged in with RESOLVED by hand. Sets V and H.
conflict_merge() {
  branch "$1"; put "$2" "$3"; commit "pr edit"; V=$(head_of)
  g checkout -q -B "m$1" "$BASE"; put "$2" "$4"; commit "main edit"
  g checkout -q "$1"; g merge -q --no-edit "m$1" >/dev/null 2>&1; put "$2" "$5"; g add -A; g commit -q --no-edit; H=$(head_of)
}
mc() { (cd "$W" && "$ORCH/mechcheck.sh" --repo test/repo "$@" 2>&1); }
sc() { (cd "$W" && "$ORCH/stripcheck.sh" --repo test/repo "$@" 2>&1); }
# setup_pr: N = fresh PR number pointing at the current HEAD H with gates success and a MERGE verdict at V
setup_pr() { newpr; H=$(head_of); publish $N; pr $N "$H" clean; verdict_at $N "$V"; gates "$H" success; }

echo "# mechcheck.sh"
# ---- MECH: generated artifact conflict, hand-resolved
conflict_merge m-out "packages/engine/out/foo.json" p m r; setup_pr
expect mech-generated "^$N MECH ${H:0:8} \(since ${V:0:8}; remerge files:.*packages/engine/out/foo.json" "$(mc $N)"
# ---- MECH: the reviewer's heading form AND our own "## X: MERGE @ sha" form both count as a verdict
verdict_at $N "$V" "## Mechanical refresh: MERGE @ \`$V\`"; expect mech-own-verdict-form "^$N MECH" "$(mc $N)"
# ---- --post / --dry-run
verdict_at $N "$V"; reset_writes
out=$(mc --post --dry-run $N); expect mech-post-dry-run "^\(dry run\) would post to #$N" "$out"; expect mech-post-dry-run-body "^## Mechanical refresh: MERGE @ \`$H\`" "$out"; expect_no_writes mech-post-dry-run-no-write
out=$(mc --post $N); expect mech-post-writes "^POST|^https://example.test/comment/1" "$out"; expect_writes mech-post-comment-path "^POST issues/$N/comments body=## Mechanical refresh: MERGE @ \`$H\`"
reset_writes; mc $N >/dev/null; expect_no_writes mech-no-post-without-flag
# ---- the test-arms registry
conflict_merge m-arm1 "$ARM" one two "foo/bar #12"; setup_pr; expect mech-arm-ok "^$N MECH" "$(mc $N)"
conflict_merge m-arm2 "$ARM" one two "something else"; setup_pr; expect mech-arm-content "^$N NOT hand-resolved outside mechanical set: $ARM\(arm-content\)" "$(mc $N)"
# ---- guides: citation-only
conflict_merge m-g1 "$GUIDE" "see a.ts:10-20#abc123 here" "see a.ts:12-22#def456 here" "see a.ts:14-24#999999 here"; setup_pr; expect mech-guide-citation-ok "^$N MECH" "$(mc $N)"
conflict_merge m-g2 "$GUIDE" "see a.ts:10-20#abc123 here" "see a.ts:12-22#def456 here" "see a.ts:12-22#def456 and more"; setup_pr; expect mech-guide-noncitation "^$N NOT hand-resolved outside mechanical set: $GUIDE\(non-citation\)" "$(mc $N)"
# ---- hand-resolved source file
conflict_merge m-src src/b.ts "const b = 2;" "const b = 3;" "const b = 4;"; setup_pr; expect mech-hand-resolved "^$N NOT hand-resolved outside mechanical set: src/b.ts" "$(mc $N)"
# ---- non-merge commit since the verdict
conflict_merge m-nm "packages/engine/out/foo.json" p m r; put notes.txt changed; commit "hand edit"; setup_pr; expect mech-nonmerge-commit "^$N NOT 1 non-merge commit\(s\) since verdict" "$(mc $N)"
# ---- gates
conflict_merge m-gt "packages/engine/out/foo.json" p m r; setup_pr; gates "$H" failure; expect mech-gates-failure "^$N NOT gates=failure at head" "$(mc $N)"
gates "$H" in_progress; expect mech-gates-pending "^$N NOT gates=in_progress at head" "$(mc $N)"
# ---- verdict states
verdict_at $N "$V" "## Review @ $V — CHANGES"; gates "$H" success; expect mech-verdict-changes "^$N NOT last verdict is not MERGE" "$(mc $N)"
comments $N "## Ready @ $V"; expect mech-no-verdict "^$N NOT last verdict is not MERGE" "$(mc $N)"
verdict_at $N "$H"; expect mech-verdict-at-head "^$N NOT already verdict at head" "$(mc $N)"
verdict_at $N "$V" "## Review @ $V — CHANGES (was MERGE)"; expect mech-heading-both-words "^$N NOT last verdict is not MERGE" "$(mc $N)"
comments_as $N NONE "## Review @ $V — MERGE"; expect mech-outsider-verdict-ignored "^$N NOT last verdict is not MERGE" "$(mc $N)"
# ---- verdict sha not an ancestor of head (history rewritten)
g checkout -q -B m-rw "$BASE"; put notes.txt other; commit "unrelated"; UNREL=$(head_of)
g checkout -q m-nm >/dev/null 2>&1; g checkout -q -B m-rw2 "$BASE"; put notes.txt more; commit "rewritten"; H=$(head_of); publish 900; pr 900 "$H" clean; gates "$H" success; verdict_at 900 "$UNREL"
expect mech-not-ancestor "^900 NOT verdict sha not an ancestor of head" "$(mc 900)"

echo "# stripcheck.sh"
# strip_pr NAME: branch with the verdict point V = base (markers present); the caller commits the push(es) after it
spr() { branch "$1"; V=$BASE; }
STRIP_A="$T/a.ts.stripped"
do_strip_a() {
  put_lines src/a.ts \
    'const a = 1;' \
    '// the words' \
    'const keep = 2;' \
    '/** doc */' \
    'tail'
  put docs/row.md '| row text <!-- src: x -->'
}
spr s-ok; do_strip_a; commit strip; setup_pr; out=$(sc $N)
expect strip-ok "^$N STRIP ${H:0:8} \(since ${V:0:8}; 1 commit\(s\), 5 line\(s\) lost a marker\)" "$out"
reset_writes; out=$(sc --post --dry-run $N); expect strip-post-dry-run "^## Marker strip: MERGE @ \`$H\`" "$out"; expect_no_writes strip-post-dry-run-no-write
out=$(sc --post $N); expect_writes strip-post-comment "^POST issues/$N/comments body=## Marker strip: MERGE @ \`$H\`"
reset_writes; sc $N >/dev/null; expect_no_writes strip-no-post-without-flag
# a split strip (two commits, both pure) still passes; the count is across both
spr s-two; put_lines src/a.ts 'const a = 1;' '// DRAFT (#5316): the words' 'const keep = 2;' '/** DRAFT (#5316): doc */' '// DRAFT (#5316)' 'tail'; commit one
put_lines src/a.ts 'const a = 1;' '// the words' 'const keep = 2;' '/** doc */' 'tail'; put docs/row.md '| row text <!-- src: x -->'; commit two; setup_pr
expect strip-two-commits "^$N STRIP .*2 commit\(s\), 5 line\(s\)" "$(sc $N)"
# the marker-only line may go; nothing else may
spr s-delonly; put_lines src/a.ts 'const a = 1; // DRAFT (#5316)' '// DRAFT (#5316): the words' 'const keep = 2;' '/** DRAFT (#5316): doc */' 'tail'; commit del; setup_pr
expect strip-marker-only-line-deleted "^$N STRIP .*1 line\(s\) lost a marker" "$(sc $N)"
# ---- NOT: a changed non-marker line
spr s-chg; do_strip_a; put_lines src/a.ts 'const a = 1;' '// the words' 'const keep = 99;' '/** doc */' 'tail'; commit strip; setup_pr
expect strip-changed-other-line "^$N NOT changes more than markers: ${H:0:8}: a changed line is not its old self minus the marker in src/a.ts" "$(sc $N)"
spr s-chg2; put_lines src/a.ts 'const a = 2;' '// DRAFT (#5316): the words' 'const keep = 2;' '/** DRAFT (#5316): doc */' '// DRAFT (#5316)' 'tail'; commit edit; setup_pr
expect strip-marker-line-also-edited "^$N NOT changes more than markers" "$(sc $N)"
spr s-chg3; put_lines src/a.ts 'const a = 1; // DRAFT (#5316)' '// DRAFT (#5316): the words' 'const keep = 2;' '/** DRAFT (#5316): doc */' '// DRAFT (#5316)' 'tail' 'new line'; commit add; setup_pr
expect strip-added-line "^$N NOT changes more than markers" "$(sc $N)"
spr s-chg4; put_lines src/a.ts 'const a = 1;' '// the words' 'const keep = 2;' '/** DRAFT (#5316): doc */' '// DRAFT (#5316)' 'tail'; commit half; put notes.txt edited; commit other; setup_pr
expect strip-second-commit-bad "^$N NOT changes more than markers: ${H:0:8}:" "$(sc $N)"
spr s-chg5; put_lines src/a.ts 'const a = 1; // DRAFT (#5316)' '// DRAFT (#5316): the words' 'const keep = 2;' '/** DRAFT (#5316): doc */' 'tail'; put docs/row.md '| row text <!-- DRAFT (#5316) --> <!-- src: y -->'; commit mix; setup_pr
expect strip-other-text-in-marker-line "^$N NOT changes more than markers" "$(sc $N)"
# ---- NOT: new file / deleted file
spr s-new; do_strip_a; mkdir -p "$W/src"; : >"$W/src/new.ts"; commit strip; setup_pr; expect strip-new-file "^$N NOT changes more than markers: .*file added, deleted, renamed, mode-changed or binary" "$(sc $N)"
spr s-del; do_strip_a; g rm -q empty.txt; commit strip; setup_pr; expect strip-deleted-file "^$N NOT changes more than markers: .*file added, deleted" "$(sc $N)"
spr s-mode; do_strip_a; chmod +x "$W/notes.txt"; commit strip; setup_pr; expect strip-mode-change "^$N NOT changes more than markers: .*file added, deleted, renamed, mode-changed or binary" "$(sc $N)"
# a file with no newline at the end: stripped on both sides is a pure strip; adding the newline is not
spr s-noeol; do_strip_a; printf '%s' 'tail' >"$W/nonl.txt"; commit strip; setup_pr; expect strip-no-eol-both-sides "^$N STRIP .*6 line\(s\)" "$(sc $N)"
spr s-eol; do_strip_a; printf '%s\n' 'tail' >"$W/nonl.txt"; commit strip; setup_pr; expect strip-eof-newline-added "^$N NOT changes more than markers" "$(sc $N)"
# ---- NOT: a merge commit since the verdict
spr s-mrg; g checkout -q -B ms-mrg "$BASE"; put notes.txt main; commit m; g checkout -q s-mrg; g merge -q --no-ff --no-edit ms-mrg >/dev/null 2>&1; do_strip_a; commit strip; setup_pr
expect strip-merge-commit "^$N NOT 1 merge commit\(s\) since verdict \(use mechcheck.sh\)" "$(sc $N)"
# ---- NOT: nothing stripped
spr s-none; g commit -q --allow-empty -m empty; setup_pr; expect strip-no-marker-removed "^$N NOT no marker removed since verdict" "$(sc $N)"
# ---- NOT: a deleted line starting "-- " or an added line starting "++ " shows in the diff as "--- "/"+++ ";
# only the file's own header lines (before its first @@) are headers
spr s-dd; put_lines docs/dd.md 'x' 'end'; commit strip; setup_pr; expect strip-dashdash-line-deleted "^$N NOT changes more than markers: .*in docs/dd.md" "$(sc $N)"
spr s-pp; put_lines docs/pp.md 'y' '++ added unseen' 'end'; commit strip; setup_pr; expect strip-plusplus-line-added "^$N NOT changes more than markers: .*in docs/pp.md" "$(sc $N)"
# ---- NOT: trailing whitespace trimmed on a line that held no marker (a markdown hard break is content)
spr s-hb; do_strip_a; put docs/hb.md 'md line'; commit strip; setup_pr; expect strip-trailing-space-unrelated "^$N NOT changes more than markers: .*in docs/hb.md" "$(sc $N)"
# ---- NOT: a marker inside a string literal or a markdown code span is content, not a comment
spr s-str; put_lines src/str.ts 'const s = "// hi";' 'const h = "<!-- DRAFT (#5316) -->";'; commit strip; setup_pr; expect strip-marker-in-string "^$N NOT changes more than markers: .*in src/str.ts" "$(sc $N)"
spr s-str2; put_lines src/str.ts 'const s = "// DRAFT (#5316): hi";' 'const h = "";'; commit strip; setup_pr; expect strip-html-marker-in-string "^$N NOT changes more than markers: .*in src/str.ts" "$(sc $N)"
spr s-span; put docs/span.md 'show `` here'; commit strip; setup_pr; expect strip-marker-in-md-code-span "^$N NOT changes more than markers: .*in docs/span.md" "$(sc $N)"
spr s-apos; put docs/apos.md "| don't skip"; commit strip; setup_pr; expect strip-md-apostrophe-ok "^$N STRIP .*1 line\(s\) lost a marker" "$(sc $N)"
# a "DRAFT (#N): " prefix counts only right after a comment opener; bare, it is visible prose
spr s-plain; put docs/plain.md 'visible words'; commit strip; setup_pr; expect strip-prefix-without-comment-opener "^$N NOT changes more than markers: .*in docs/plain.md" "$(sc $N)"
# once a comment has opened, an apostrophe in it does not open a string; an escaped quote does not close one
spr s-cmt; put src/c.ts "f(); // it's done"; commit strip; setup_pr; expect strip-apostrophe-in-comment-ok "^$N STRIP .*1 line\(s\) lost a marker" "$(sc $N)"
spr s-esc; put src/q.ts 'const q = "a \" b";'; commit strip; setup_pr; expect strip-escaped-quote-before-marker-ok "^$N STRIP .*1 line\(s\) lost a marker" "$(sc $N)"
# ---- NOT: gates, verdicts, ancestry
spr s-gt; do_strip_a; commit strip; setup_pr; gates "$H" failure; expect strip-gates-failure "^$N NOT gates=failure at head" "$(sc $N)"
gates "$H" none; expect strip-gates-none "^$N NOT gates=none at head" "$(sc $N)"
gates "$H" success; verdict_at $N "$V" "## Review @ $V — CHANGES"; expect strip-verdict-changes "^$N NOT last verdict is not MERGE" "$(sc $N)"
verdict_at $N "$H"; expect strip-verdict-at-head "^$N NOT already verdict at head" "$(sc $N)"
verdict_at $N "$V" "## Review @ $V — CHANGES (was MERGE)"; expect strip-heading-both-words "^$N NOT last verdict is not MERGE" "$(sc $N)"
comments_as $N NONE "## Review @ $V — MERGE"; expect strip-outsider-verdict-ignored "^$N NOT last verdict is not MERGE" "$(sc $N)"
verdict_at $N "$UNREL"; expect strip-not-ancestor "^$N NOT verdict sha not an ancestor of head" "$(sc $N)"

echo; if [ $FAILS -gt 0 ]; then echo "$FAILS case(s) FAILED"; else echo "all cases passed"; fi
RC=$FAILS

# ======================================================================================================
# --mutations: break one decision per copy of the scripts; the named case must be among the failures
# ======================================================================================================
if [ "${1:-}" = --mutations ] && [ -z "${ORCH_DIR:-}" ]; then
  echo; echo "# mutations (each copy must FAIL the case named beside it)"
  MUT=0; MISS=0
  # mut FILE OLD NEW CASE — OLD must occur exactly once in FILE
  mut() {
    MUT=$((MUT+1)); local d="$T/mut$MUT"; mkdir -p "$d"; cp "$SRC"/*.sh "$SRC"/*.py "$d"/
    if ! python3 - "$d/$1" "$2" "$3" <<'PY'
import sys
p, old, new = sys.argv[1:]
s = open(p).read()
if s.count(old) != 1: sys.exit('mutation target occurs %d times' % s.count(old))
open(p, 'w').write(s.replace(old, new))
PY
    then echo "BROKEN-MUTATION $1: $2"; MISS=$((MISS+1)); return; fi
    local out; out=$(ORCH_DIR="$d" "$SRC/test.sh" 2>&1)
    if printf '%s\n' "$out" | grep -q "^FAIL $4:"; then echo "CAUGHT $4  <=  $1: $2 -> $3"
    else echo "MISSED $4  <=  $1: $2 -> $3"; MISS=$((MISS+1)); fi
  }
  mut enqueue.sh 'orch_in_file "$HOLDS" "^$n\$" &&' 'false &&' enq-held
  mut enqueue.sh '"^$n\$" && {' '"^$n" && {' enq-hold-needs-exact-line
  mut enqueue.sh 'orch_in_file "$QFAIL" "^$n $h0" &&' 'false &&' enq-qfail-same-head
  mut enqueue.sh '[ "$merged" = true ]' '[ "$merged" = never ]' enq-merged
  mut enqueue.sh '[ "$am" = true ]' '[ "$am" = never ]' enq-already-queued
  mut enqueue.sh '[ "$inq" = added_to_merge_queue ]' '[ "$inq" = never ]' enq-in-merge-queue
  mut enqueue.sh ' or .event=="removed_from_merge_queue"' '' enq-removed-from-queue-proceeds
  mut enqueue.sh '[ "$g" != success ]' '[ "$g" != "$g" ]' enq-gates-failure
  mut enqueue.sh 'clean|blocked|unstable|has_hooks)' 'clean|blocked|unstable|has_hooks|dirty)' enq-state-dirty
  mut enqueue.sh 'grep -q "${h:0:8}"' 'grep -q ""' enq-verdict-other-head
  mut enqueue.sh 'orch_is_merge "$v" &&' 'true &&' enq-verdict-changes
  mut enqueue.sh 'if [ $DRY = 1 ]; then echo "$n ENQUEUE' 'if [ 0 = 1 ]; then echo "$n ENQUEUE' enq-dry-run-no-write
  mut enqueue.sh '-X DELETE' '-X GET' enq-enqueue-clears-then-sets
  mut enqueue.sh 'merge_method=squash' 'merge_method=merge' enq-enqueue-squash
  mut lib.sh 's#\.git$##' 's#\.nope$##' enq-uses-origin-slug
  mut mechcheck.sh 'git merge-base --is-ancestor "$vsha" "$head" ||' 'true ||' mech-not-ancestor
  mut mechcheck.sh '[ "$nonmerge" -gt 0 ]' '[ "$nonmerge" -gt 99 ]' mech-nonmerge-commit
  mut mechcheck.sh '*) bad="$bad $f";;' '*) ;;' mech-hand-resolved
  mut mechcheck.sh '[ -z "$got" ] || [ "$got" = "$want" ] ||' 'true ||' mech-arm-content
  mut mechcheck.sh '[ "$plus" = "$minus" ] ||' 'true ||' mech-guide-noncitation
  mut mechcheck.sh '[ "$g" != success ]' '[ "$g" != "$g" ]' mech-gates-failure
  mut mechcheck.sh 'orch_is_merge "$vline" ||' 'true ||' mech-verdict-changes
  mut mechcheck.sh '[ "$vsha" = "$head" ] &&' 'false &&' mech-verdict-at-head
  mut mechcheck.sh 'packages/engine/out/*|' '' mech-generated
  mut mechcheck.sh 'if [ $POST = 1 ]' 'if [ 1 = 1 ]' mech-no-post-without-flag
  mut mechcheck.sh 'if [ $DRY = 1 ]; then echo "(dry run)' 'if [ 0 = 1 ]; then echo "(dry run)' mech-post-dry-run-no-write
  mut mechcheck.sh '-f body="$body"' '-f body="x"' mech-post-comment-path
  mut stripcheck.sh 'git merge-base --is-ancestor "$vsha" "$head" ||' 'true ||' strip-not-ancestor
  mut stripcheck.sh '[ "$merges" -gt 0 ]' '[ "$merges" -gt 99 ]' strip-merge-commit
  mut stripcheck.sh '[ "$total" -eq 0 ]' '[ "$total" -eq 99 ]' strip-no-marker-removed
  mut stripcheck.sh '[ "$g" != success ]' '[ "$g" != "$g" ]' strip-gates-failure
  mut stripcheck.sh 'orch_is_merge "$vline" ||' 'true ||' strip-verdict-changes
  mut stripcheck.sh '[ -n "$why" ] &&' 'false &&' strip-changed-other-line
  mut stripcheck.sh '[ "$vsha" = "$head" ] &&' 'false &&' strip-verdict-at-head
  mut stripcheck.sh 'for c in $(git rev-list --reverse "$vsha..$head"); do' 'for c in $(git rev-list --reverse "$vsha..$head" | head -1); do' strip-second-commit-bad
  mut stripcheck.sh 'if [ $POST = 1 ]' 'if [ 1 = 1 ]' strip-no-post-without-flag
  mut stripcheck.sh 'if [ $DRY = 1 ]; then echo "(dry run)' 'if [ 0 = 1 ]; then echo "(dry run)' strip-post-dry-run-no-write
  mut stripdiff.py "ok = len(want) == len(got) and all(w == g or (marked and w.rstrip() == g) for (w, marked), g in zip(want, got))" 'ok = True' strip-changed-other-line
  mut stripdiff.py 'elif in_header and HEADER_BAD.match(raw):' 'elif False:' strip-new-file
  mut stripdiff.py 'elif in_header and HEADER_BAD.match(raw):' 'elif False:' strip-mode-change
  mut stripdiff.py "ok = ok and noeol['-'] == noeol['+']" 'pass' strip-eof-newline-added
  mut stripdiff.py "    line = sub_outside_strings(HTML, '', line, md)
" '' strip-ok
  mut stripdiff.py 'if s != m and ONLY.match(m):' 'if False:' strip-marker-only-line-deleted
  # ---- #5401 review: verdict authors, the verdict word, pages, diff headers, whitespace, strings
  AUTH='select((.author_association // "") as $a | ["OWNER", "MEMBER", "COLLABORATOR"] | index($a))
        | '
  mut lib.sh "$AUTH" '' enq-outsider-merge-ignored
  mut lib.sh "$AUTH" '' enq-outsider-cannot-override-changes
  mut lib.sh "$AUTH" '' mech-outsider-verdict-ignored
  mut lib.sh "$AUTH" '' strip-outsider-verdict-ignored
  mut lib.sh '["OWNER", "MEMBER", "COLLABORATOR"]' '["OWNER", "MEMBER"]' enq-verdict-from-COLLABORATOR-counts
  mut lib.sh "split(\"\\n\")[0]' | tail -1" "split(\"\\n\")[0]'" enq-paginated-newest-wins
  mut lib.sh "grep -oE '(— |: )(MERGE|CHANGES)' | head -1 | grep -q MERGE" 'grep -q MERGE' enq-heading-both-words
  mut lib.sh "grep -oE '(— |: )(MERGE|CHANGES)' | head -1 | grep -q MERGE" 'grep -q MERGE' mech-heading-both-words
  mut lib.sh "grep -oE '(— |: )(MERGE|CHANGES)' | head -1 | grep -q MERGE" 'grep -q MERGE' strip-heading-both-words
  mut stripdiff.py "elif in_header and (raw.startswith(('index ', '--- ', '+++ ')) or raw == ''):" "elif (raw.startswith(('index ', '--- ', '+++ ')) or raw == ''):" strip-dashdash-line-deleted
  mut stripdiff.py "elif in_header and (raw.startswith(('index ', '--- ', '+++ ')) or raw == ''):" "elif (raw.startswith(('index ', '--- ', '+++ ')) or raw == ''):" strip-plusplus-line-added
  mut stripdiff.py '(marked and w.rstrip() == g)' 'w.rstrip() == g' strip-trailing-space-unrelated
  mut stripdiff.py 'm.group(0) if in_string(line, m.start(), md) else m.expand(repl)' 'm.expand(repl)' strip-html-marker-in-string
  mut stripdiff.py 'm.group(0) if in_string(line, m.start(), md) else m.expand(repl)' 'm.expand(repl)' strip-marker-in-md-code-span
  mut stripdiff.py "PREFIX = re.compile(r'(//|/\*\*?|\*|#|<!--)(\s*)DRAFT" "PREFIX = re.compile(r'()()DRAFT" strip-prefix-without-comment-opener
  mut stripdiff.py 'm.group(0) if in_string(line, m.start(), md) else m.expand(repl)' 'm.expand(repl)' strip-marker-in-string
  mut stripdiff.py "quotes = '\`' if md else" "quotes = '\"\\'\`' if md else" strip-md-apostrophe-ok
  mut stripdiff.py '            return False          # a comment opened' '            pass          # a comment opened' strip-apostrophe-in-comment-ok
  mut stripdiff.py "                i += 2
                continue" '                pass' strip-escaped-quote-before-marker-ok
  echo; echo "$MUT mutations, $MISS not caught"
  [ $MISS -eq 0 ] || RC=1
fi
exit $((RC > 0 ? 1 : 0))
