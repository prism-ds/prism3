#!/usr/bin/env bash
# Vercel's Ignored Build Step (#474 follow-on). Decides whether a commit can change the deployed
# site at all; if it cannot, the build is skipped.
#
# EXIT CODES ARE INVERTED FROM INTUITION AND THIS IS THE WHOLE FOOTGUN:
#   exit 0 → SKIP the build      exit 1 → RUN the build
# Getting them backwards fails silently toward a stale site, which is exactly the defect #474/#475
# were about, so every path below normalizes to one of those two codes explicitly.
#
# WHY A SCRIPT AND NOT A ONE-LINER IN vercel.json. Same reason `headers` is documented in
# apps/studio/README.md: vercel.json is JSON and cannot hold the reasoning. The reasoning is the part that
# stops someone "simplifying" this into a stale deploy.
#
# WHAT CAN CHANGE THE SITE. Vercel runs `build:site --workspace @prism3/studio` (`build-site.mjs`). It bundles
# `apps/studio/src/entry.ts` (which imports `main.ts`) and the component specs chunk, runs its own build code and plugins
# (`apps/plugin/strip-maintainer-prose.mjs` among them), and copies `apps/studio/index.html`, all of `docs/public/`,
# each hosted registry item (`registry-hosted.mjs`) and all of `skills/` (`skills-hosted.mjs`). It is configured by files it never imports: `vercel.json`, the root
# `package.json` and `package-lock.json`, Studio's and the engine's `package.json`, and each `tsconfig.json` esbuild
# applies. Measured against esbuild's own metafile, the bundle's only out-of-`apps/studio/` inputs are
# `packages/engine/**`, `packages/engine/schema/**` and six plugin files. `apps/plugin/src/causes.ts`: the Activity
# cause phrases and their merge, which Studio imports at run time (#3326 PR 1); its own imports are type-only.
# `apps/plugin/src/agent-run-notice.ts` (an agent's run's words) and `apps/plugin/src/agent-stop.ts` (which runs offer
# Stop), which the Updates drawer's agent row reads (#4992 S5), and `apps/plugin/src/run-guard.ts`, which
# `agent-run-notice.ts` imports, and `apps/plugin/src/output-choice.ts` (None, All or Chosen), which Docs reads (#5410),
# and `apps/plugin/src/scrim-backdrops.ts` (which sets the canvas draws a Scrim behind), which the build queue reads (#6675).
# The rest of the Figma plugin is NOT part of this build and cannot affect the deployed
# site, so `apps/plugin/**` is absent from the trigger list except for those files. What is skipped is
# EXCLUDED (engine files) and EXCLUDED_PATHS (whole classes, #4921), below; `vercel-ignore-check.mjs` holds both against
# every one of those inputs.
#
# WHY EXCLUSIONS RATHER THAN A LIST OF BUNDLED FILES. Only some of the engine's `.ts` files are
# actually imported by the bundle; the rest are CLI entry points, emitters, gates and the test
# suite. Listing the imported ones would be more precise and would fail in the DANGEROUS direction: a new
# engine file that the bundle does import would be missing from the list, so its changes would skip
# the build and the site would go quietly stale. Listing the excluded ones (`EXCLUDED`, plus the
# `EXCLUDED_PATHS` classes) fails the other way — a new file is unlisted, so it triggers a build it may
# not need. A wasted build is cheap; a stale deploy is the bug we are fixing. This comment deliberately
# states no sizes for either list: they move with the engine (#4967). `apps/studio/vercel-ignore-check.mjs`
# gates both lists against the real metafile so an excluded file that later gets imported is caught in CI
# rather than in production.
#
# THREE FILES CAME OFF THIS LIST IN #804, and the reason is worth stating because the obvious reading
# of it is wrong. `apps/studio/src/main.ts` now imports `figmaAnatomySet` to derive which component defs
# can be materialized, which pulls in `anatomy-figma.ts` → `component-schema.ts` → `eval.ts`. The
# derivation is gated on `PRISM3_HOST === 'figma'`, so the *web* build eliminates the defs and almost
# all of the projector — measured, the gate takes the web bundle from 176KB gzip back to 147KB against a
# 140KB baseline.
#
# It does NOT eliminate all of it: 18KB of `anatomy-figma.ts` survives into the web output, because that
# module's top-level template constants are not provably side-effect-free and esbuild will not drop them.
# So a change to any of the three CAN change the deployed site, the gate is literally right, and the
# tempting fix — leaving them excluded because "the feature is Figma-only" — would be the #474 stale
# deploy with a rationale attached. Dead-code elimination is a size optimization, not a dependency
# boundary, and this list is about the boundary.
#
# UI REDESIGN S8.1 MOVED THAT IMPORT OUT OF THE WEB BUILD. The gate above had kept the reference out and three
# definition modules in (Button, IconButton and Icon), so the plugin now computes the catalog in its own
# entry and the web reads a generated copy (`apps/studio/gen-component-catalog.ts`). The three files stay
# OFF this list anyway: a file wrongly excluded skips a deploy, a file wrongly included costs one build, and
# the generated copy changes with the definitions, so a definition change still reaches the site through it.

set -uo pipefail

# --- begin excluded (engine files the deployed bundle does not import; gated by
# --- apps/studio/vercel-ignore-check.mjs, which fails CI if any of these becomes a bundle input)
EXCLUDED=(
  ai-metadata.ts
  cli.ts
  emit-brandinput.ts
  emit-dtcg.ts
  emit-figma-color.ts
  emit-figma-dims.ts
  emit-figma-font.ts
  emit-figma-styles.ts
  emit-figma.ts
  emit-levers.ts
  emit-preview.ts
  eval-run.ts
  fidelity.ts
  figma-animation-styles.ts
  index-harness.ts
  materialise-to-figma.ts
  mcp-test.ts
  mcp.ts
  ref-legacy-fixture.ts
  ref-legacy-regression.ts
  read-back.ts
  regen.ts
  shadcn-browser.ts
  test.ts
  token-contract.ts
  visualize.ts
  write-plan.ts
)
# --- end excluded

# WHOLE CLASSES THE SITE BUILD NEVER READS (#4921). Measured over 50 main commits: 44 deployed, and 19 of those built
# a site byte-identical to the commit before. Most of the 19 were triggered only by files of these classes, which most
# PRs now carry (a change note, a test arm) or which only CI runs (Studio's tests, the engine's gates). Each entry is a
# git `glob` pathspec, so `*` stops at a `/`: `apps/studio/test-*` is Studio's top-level test files, never a file under
# `src/`. `vercel-ignore-check.mjs` holds every entry against every input of the site build (the web bundle, the
# build's own code, the files it copies and the configs it reads) and fails, naming the file, if one of them falls
# under an entry here.
# --- begin excluded paths
EXCLUDED_PATHS=(
  # The docs' Unreleased page (#5983) does read these. They stay skipped so a merge that carries nothing else for the site
  # doesn't deploy: the page catches up at the next deploy.
  'packages/engine/changes/**'
  'packages/engine/test-arms/**'
  'packages/engine/lint-*.ts'
  'apps/studio/test-*'
  'apps/studio/suites.json'
  'apps/studio/suites/**'
  'apps/studio/README.md'
  # #660: the engine's top-level prose (its README, the CHANGELOG, the two committed reports). No site input is one,
  # and the check fails by name the day one becomes one. Top level only: `*` stops at a `/`, so engine markdown below
  # it (an example brand's `.design.md`, say) still builds, as before.
  'packages/engine/*.md'
)
# --- end excluded paths

# `docs/public` is copied whole to the site's `/docs` by `build-site.mjs` (#2637), so a docs change is a site change.
# So is a skill change: `skills/` is copied whole to `/.well-known/skills/` (#5168).
# `apps/plugin/src/causes.ts`, `agent-run-notice.ts`, `agent-stop.ts`, `run-guard.ts`, `output-choice.ts` and
# `scrim-backdrops.ts` are the plugin files the web bundle reads (#3326 PR 1, #4992 S5, #5410, #6675; see the header).
# `apps/plugin/strip-maintainer-prose.mjs` is a build plugin, not a bundle input: `build-site.mjs` runs it over the
# component specs chunk it deploys (#3429, `component-specs-build.mjs`), so a change to it alone changes the site.
# `apps/plugin/package.json` is the manifest esbuild reads for those plugin files (`type`, `sideEffects`), found by the
# check's nearest-config lookup (#4925 review).
PATHS=(apps/studio packages/engine/schema vercel.json package.json package-lock.json packages/engine docs/public skills apps/plugin/src/causes.ts apps/plugin/src/agent-run-notice.ts apps/plugin/src/agent-stop.ts apps/plugin/src/run-guard.ts apps/plugin/src/output-choice.ts apps/plugin/src/scrim-backdrops.ts apps/plugin/strip-maintainer-prose.mjs apps/plugin/package.json)
for f in "${EXCLUDED[@]}"; do PATHS+=(":(exclude)packages/engine/$f"); done
for p in "${EXCLUDED_PATHS[@]}"; do PATHS+=(":(exclude,glob)$p"); done

# WHAT THE DIFF IS AGAINST (#1953). Not `HEAD^`: a branch whose newest commit touches only docs (a progress
# fragment after the commit that changed the app) was skipped while its earlier commits changed the site, so
# a PR could have no preview at all. The base is the last commit Vercel successfully deployed for this
# branch, which Vercel provides as `VERCEL_GIT_PREVIOUS_SHA`. With no previous deploy (a new branch), or a
# previous SHA this clone does not have (a shallow clone, a force-push), there is nothing to compare with,
# so it builds. A build skipped here still counts against the daily deployment quota (Vercel's docs), so
# building more often costs build minutes, not quota.
# A previous SHA equal to HEAD is an empty diff, so it SKIPS (#1959). That is right for a redundant push.
# Whether Vercel runs this step on a dashboard Redeploy, which would then be skipped too, isn't confirmed.
BASE="${VERCEL_GIT_PREVIOUS_SHA:-}"
[ -n "$BASE" ] || exit 1
git cat-file -e "${BASE}^{commit}" 2>/dev/null || exit 1

# `--quiet` exits 0 when the diff is empty and 1 when it is not. Anything else (a bad ref) is an ERROR,
# not a "nothing changed" — so it must build. The `|| exit 1` catches every non-zero code, error and
# change alike, and only a genuinely empty diff reaches `exit 0`. Uncertainty always resolves toward
# building.
git diff --quiet "$BASE" HEAD -- "${PATHS[@]}" || exit 1
exit 0
