#!/usr/bin/env bash
# Q503 A — the `gates` job's deciding step: green only when every gate job it waits on finished `success`.
#
# Run by ci.yml's "Every gate job succeeded" step, with NEEDS set to `${{ toJSON(needs) }}`:
#   {"engine":{"result":"success","outputs":{}}, "chrome":{"result":"failure",...}, ...}
# and DOCS_ONLY set to the docs-only decision `gates` made itself, from its own checkout.
#
# WHY A SCRIPT AND NOT `needs:` ALONE. A job whose `needs` failed is SKIPPED, and a required check that
# reads `skipped` lets the PR merge. So the `gates` job runs `if: always()` and decides here. Every result
# other than `success` fails it, by job name: `failure`, `cancelled`, and `skipped` (a gate job that did
# not run is not a pass). An empty or unreadable NEEDS fails too, so the step cannot pass by reading
# nothing. Which jobs NEEDS must hold is `lint-doc-gates.ts`'s check, against the workflow's own job list.
#
# THE ONE NAMED EXEMPTION (#3698 R4, #4108). On a docs-only pull request a browser job skips its steps, ends `success`
# and outputs `docs_only: true`. That success is not a pass until its reason holds: the job must be in EXEMPT_JOBS, and
# this job's own decision must be exactly `true` too. Then it prints as EXEMPT with the exemption's name, and the run's
# summary records it, so a green `gates` over a job that ran nothing always says why. No job may be `skipped`.
# `lint-doc-gates.ts` holds EXEMPT_JOBS to the jobs in ci.yml whose steps carry the exemption, in both directions.
#
# The test is `.github/scripts/test-all-gates.sh` (the base cases) and `.github/scripts/test-docs-only.sh` (the
# exemption's cases).
set -u

EXEMPTION='DOCS-ONLY EXEMPTION (#3698 R4)'
EXEMPT_JOBS="studio plugin plugin-shim chrome surfaces"

if ! count=$(printf '%s' "${NEEDS:-}" | jq -e 'if type == "object" then length else error("not an object") end' 2>/dev/null); then
  echo "::error::NEEDS is not a JSON object of job results, so no gate job can be read: ${NEEDS:-<unset>}"
  exit 1
fi
if [ "$count" -eq 0 ]; then
  echo "::error::NEEDS lists no jobs, so this step would pass having read nothing."
  exit 1
fi

agreed=false; if [ "${DOCS_ONLY:-}" = true ]; then agreed=true; fi
exempt_json=$(printf '%s' "$EXEMPT_JOBS" | jq -R 'split(" ")')
# `claims`: the job says it skipped its steps as docs-only. `held`: it may, and this job agrees that the change is docs.
read_needs() { # a jq filter over to_entries, with claims and held defined
  printf '%s' "$NEEDS" | jq -r --argjson agreed "$agreed" --argjson ex "$exempt_json" "
    def claims: .value.outputs.docs_only == \"true\";
    def held: claims and \$agreed and (.key as \$k | \$ex | index(\$k) != null);
    $1"
}

read_needs 'to_entries[] | "  \(.key): \(.value.result)\(if .value.result == "success" and held then " — EXEMPT" else "" end)"'
bad=$(read_needs '[to_entries[] | select(.value.result != "success") | "\(.key) (\(.value.result))"] | join(", ")')
if [ -n "$bad" ]; then
  echo "::error::Not every gate job succeeded: $bad"
  exit 1
fi
unheld=$(read_needs '[to_entries[] | select(claims and (held | not)) | .key] | join(", ")')
if [ -n "$unheld" ]; then
  echo "::error::Skipped without a reason that holds: $unheld skipped its steps as docs-only, and either it is not in EXEMPT_JOBS or this job's own decision is '${DOCS_ONLY:-<unset>}'"
  exit 1
fi
exempted=$(read_needs '[to_entries[] | select(held) | .key] | join(", ")')
if [ -n "$exempted" ]; then
  line="$EXEMPTION: skipped the steps of $exempted, because every changed file is docs (each job's decision step lists them)."
  echo "$line"
  if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then echo "$line" >> "$GITHUB_STEP_SUMMARY"; fi
  echo "Every gate job of $count succeeded or was exempt by name."
  exit 0
fi
echo "All $count gate jobs succeeded."
