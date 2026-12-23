#!/usr/bin/env bash
# #3698 R4 — the test for the docs-only exemption: the classifier (`docs-only.sh`) and the aggregator's half of it
# (`all-gates.sh`). No git, no network: the classifier reads FILES, the aggregator reads NEEDS.
#
#   bash .github/scripts/test-docs-only.sh
#
# Every expected verdict is typed here, per case, never computed from the classifier's own rule (docs/34).
#
# Cases, by name:
#   classify/…   one file list each → the `docs_only` the classifier must write.
#                The load-bearing one is classify/docs+app: a docs change that ALSO touches an app file is not exempt.
#   event/…      a push, a merge-queue run and an unset event are never exempt, whatever the files.
#   aggregate/…  NEEDS and `gates`' own decision → all-gates.sh's exit, and the EXEMPT record when the exemption applies.
#   scope/…      each prose gate (`lint-us-english`, `lint-voice`) lists what it scans (`--files`), and the classifier
#                must call EVERY one of those files not docs: a PR that touches a prose gate's subject is never exempt,
#                so the prose gates still run on it. The list is the gate's own, never the classifier's (docs/34), so a
#                surface either side adds is checked without editing this file. Needs `npx tsx` (CI's engine job).
# Mutations, each failing here by name (measured when this was added):
#   - `is_docs_file`'s `apps/*|packages/*|skills/*) return 1` line deleted → classify/docs+app-md, classify/docs+design-md,
#     classify/skills.
#   - the per-file verdict removed (no file counted as not docs) → classify/docs+app, classify/docs+app-md,
#     classify/docs+design-md, classify/docs-public, classify/skills, classify/code.
#   - all-gates.sh's own decision ignored (`agreed` always true) → aggregate/claimed-not-docs, aggregate/one-claims,
#     aggregate/decision-absent.
#   - all-gates.sh's `unheld` test removed → the same three, and aggregate/engine-never-exempt.
#   - `engine` added to all-gates.sh's EXEMPT_JOBS → aggregate/engine-never-exempt.
#   - `is_docs_file`'s `README.md) return 1` line deleted (the verdict on #3735, blocking 1) → classify/root-readme,
#     scope/lint-us-english.
#   - all-gates.sh's `DOCS_ONLY` = true loosened to != false (an absent decision read as an exemption) →
#     aggregate/decision-absent.
#   - `skipped` let through (`select(.value.result != "success" and .value.result != "skipped")`) → aggregate/bare-skip.
set -u

HERE=$(cd "$(dirname "$0")" && pwd)
CLASSIFIER="${CLASSIFIER:-$HERE/docs-only.sh}"
AGGREGATOR="${AGGREGATOR:-$HERE/all-gates.sh}"
fails=0
check() { # name, condition-result (0 = held)
  if [ "$2" -eq 0 ]; then echo "  ok   $1"; else echo "  FAIL $1"; fails=$((fails + 1)); fi
}
classify() { # event, files → sets `verdict` from the GITHUB_OUTPUT line
  local out; out=$(mktemp)
  EVENT="$1" FILES="$2" GITHUB_OUTPUT="$out" bash "$CLASSIFIER" > /dev/null 2>&1
  verdict=$(sed -n 's/^docs_only=//p' "$out"); rm -f "$out"
}
nl=$'\n'

classify pull_request "docs/34-gate-independence.md${nl}docs/progress/pending/x.md"
check 'classify/docs' "$([ "$verdict" = true ]; echo $?)"
classify pull_request "CONTRIBUTING.md${nl}tools/x/README.md${nl}.github/ISSUE_TEMPLATE/bug.md"
check 'classify/root-and-tool-md' "$([ "$verdict" = true ]; echo $?)"
classify pull_request "README.md"
check 'classify/root-readme' "$([ "$verdict" = false ]; echo $?)"
classify pull_request "docs/progress/pending/x.md${nl}apps/studio/src/main.ts"
check 'classify/docs+app' "$([ "$verdict" = false ]; echo $?)"
classify pull_request "docs/progress/pending/x.md${nl}apps/plugin/README.md"
check 'classify/docs+app-md' "$([ "$verdict" = false ]; echo $?)"
classify pull_request "docs/progress/pending/x.md${nl}packages/engine/examples/harbor.design.md"
check 'classify/docs+design-md' "$([ "$verdict" = false ]; echo $?)"
classify pull_request "docs/public/guides/index.md"
check 'classify/docs-public' "$([ "$verdict" = false ]; echo $?)"
classify pull_request "skills/prism3-theme/SKILL.md"
check 'classify/skills' "$([ "$verdict" = false ]; echo $?)"
classify pull_request "docs/x.md${nl}.github/workflows/ci.yml"
check 'classify/code' "$([ "$verdict" = false ]; echo $?)"
classify pull_request ""
check 'classify/empty' "$([ "$verdict" = false ]; echo $?)"

for e in push merge_group ""; do
  classify "$e" "docs/x.md"
  check "event/${e:-unset}" "$([ "$verdict" = false ]; echo $?)"
done

# A docs-only PR must still run the prose gates on what it touches: no file a prose gate scans may classify as docs.
# Each gate's `--files` exits before scanning and prints repo-relative paths; a floor guards an empty list (a gate that
# listed nothing would pass this vacuously).
ROOT=$(cd "$HERE/../.." && pwd)
for gate in lint-us-english lint-voice; do
  list=$(cd "$ROOT" && npx tsx "packages/engine/$gate.ts" --files 2>/dev/null)
  n=$(grep -c . <<<"$list")
  docs=$(EVENT=pull_request FILES="$list" bash "$CLASSIFIER" 2>/dev/null | sed -n 's/^  docs      //p')
  [ -z "$docs" ] || echo "       $gate scans file(s) the classifier calls docs: $(tr '\n' ' ' <<<"$docs")"
  check "scope/$gate" "$([ "$n" -ge 100 ] && [ -z "$docs" ]; echo $?)"
done

run() { out=$(NEEDS="$1" DOCS_ONLY="$2" bash "$AGGREGATOR" 2>&1); code=$?; }
ok='{"result":"success","outputs":{}}'
skip='{"result":"skipped","outputs":{}}'
docs='{"result":"success","outputs":{"docs_only":"true"}}'
ran='{"result":"success","outputs":{"docs_only":"false"}}'
browser="\"studio\":$docs,\"plugin\":$docs,\"plugin-shim\":$docs,\"chrome\":$docs,\"surfaces\":$docs"

run "{\"engine\":$ok,$browser}" true
check 'aggregate/exempt/exit' "$([ "$code" -eq 0 ]; echo $?)"
check 'aggregate/exempt/recorded' "$(grep -q 'DOCS-ONLY EXEMPTION (#3698 R4): skipped the steps of studio, plugin, plugin-shim, chrome, surfaces' <<<"$out"; echo $?)"
check 'aggregate/exempt/per-job' "$([ "$(grep -c ' — EXEMPT$' <<<"$out")" -eq 5 ]; echo $?)"
run "{\"engine\":$ok,$browser}" false
check 'aggregate/claimed-not-docs' "$([ "$code" -eq 1 ] && grep -q 'Skipped without a reason that holds: studio, plugin, plugin-shim, chrome, surfaces' <<<"$out"; echo $?)"
run "{\"engine\":$ok,\"studio\":$ran,\"chrome\":$docs}" false
check 'aggregate/one-claims' "$([ "$code" -eq 1 ] && grep -q 'reason that holds: chrome skipped' <<<"$out"; echo $?)"
run "{\"engine\":$ok,$browser}" ""
check 'aggregate/decision-absent' "$([ "$code" -eq 1 ] && grep -q "decision is '<unset>'" <<<"$out"; echo $?)"
run "{\"engine\":$docs,$browser}" true
check 'aggregate/engine-never-exempt' "$([ "$code" -eq 1 ] && grep -q 'reason that holds: engine skipped' <<<"$out"; echo $?)"
run "{\"engine\":$ok,\"studio\":$skip,\"chrome\":$docs}" true
check 'aggregate/bare-skip' "$([ "$code" -eq 1 ] && grep -q 'studio (skipped)' <<<"$out"; echo $?)"
run "{\"engine\":$ok,\"studio\":{\"result\":\"failure\",\"outputs\":{\"docs_only\":\"true\"}},\"chrome\":$docs}" true
check 'aggregate/exempt-job-failed' "$([ "$code" -eq 1 ] && grep -q 'studio (failure)' <<<"$out"; echo $?)"
run "{\"engine\":$ok,\"studio\":{\"result\":\"cancelled\",\"outputs\":{\"docs_only\":\"true\"}},\"chrome\":$docs}" true
check 'aggregate/exempt-job-canceled' "$([ "$code" -eq 1 ] && grep -q 'studio (cancelled)' <<<"$out"; echo $?)"
run "{\"engine\":$ok,\"studio\":$ran,\"chrome\":$ran}" false
check 'aggregate/no-skip-no-record' "$([ "$code" -eq 0 ] && ! grep -q 'EXEMPT' <<<"$out"; echo $?)"

if [ "$fails" -gt 0 ]; then echo "✗ $fails case(s) failed"; exit 1; fi
echo "✓ all cases hold"
