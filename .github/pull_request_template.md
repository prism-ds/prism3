<!--
  One concern per PR. Keep the change surgical; edit only what the task needs.
  Fill the sections below — the Gates block is the load-bearing part: this repo's
  correctness contract is "regenerate out/*, then prove the gates green."
-->

## Summary

<!-- One or two sentences: what this changes and why. -->

## The change

<!-- What was wrong / missing, and the approach. Note any decision worth recording
     (it likely also belongs in the progress fragment below). -->

<!-- #1807: this PR writes its OWN files, never the shared lines (CONTRIBUTING.md §2).
     - Progress entry: docs/progress/pending/<branch-with-slashes-as-dashes>.md — one entry,
       `## (YYYY-MM-DD) — <title>`. Do not write at the top of docs/00-progress.md.
     - Engine bump, when owed: packages/engine/changes/<same slug>.md with `engine: minor`, or `patch` when no
       committed artifact changes, and the changelog prose. Do not edit ENGINE_VERSION, its changelog
       (CHANGELOG.md), or the out/ stamps; the fold assigns the number. A contract change
       adds `token-contract:` or `component-contract:` (fix | additive | breaking) to the note, with its --accept;
       the fold assigns that number too. -->

- [ ] Progress fragment: `docs/progress/pending/…md`
- [ ] Engine bump: `packages/engine/changes/…md` declaring `engine: …` — or none owed, because …
- [ ] Reader summary: a line in the change note for each component set a person would see change (`packages/engine/changes/README.md`) — or nothing a reader would notice
- [ ] Reuse: the existing mechanism this reused — or, for a new gate, script or helper, why nothing fit

## Escape review

<!-- Required when this PR closes a `type:bug` issue whose bug reached the owner or real Figma
     (#3240, CONTRIBUTING.md §4 "Running a lane"). Otherwise write "Not a bug fix." -->

- **Which check should have caught it, and why didn't it?**
- **What was added, or filed, so it can't escape that way again?**

## Gates

<!-- A build lane runs the gates its change touches, plus a mutation that fails one by name; CI's `gates` job on the
     exact head runs every gate (CLAUDE.md principle 4). Paste the runner's own summary line. A SKIP is not a pass:
     clear the reason it gives and rerun. Why each gate exists: docs/gates-reference.md. -->

- [ ] `npx tsx verify.ts <id> …` (or `npm run verify` for all of them) → _N PASS · 0 FAIL · 0 SKIP_, and the ids run
- [ ] Mutation: _what was broken_ → _the gate or test that failed, and its line_

<details>
<summary>Every gate by its own command, for a red one you want to run alone</summary>

```bash
npx tsx packages/engine/test.ts
npx tsx packages/engine/mcp-test.ts
npx tsx packages/engine/ref-legacy-regression.ts
npx tsx packages/engine/emit-dtcg.ts
npx tsx packages/engine/regen.ts --check
npx tsx packages/engine/token-contract.ts --check
npx tsx packages/engine/lint-contract-version.ts
npx tsx packages/engine/component-contract.ts --check
npx tsx packages/engine/emit-agent-reference.ts --check
npx tsx packages/engine/emit-figma-conventions.ts --check
npx tsx packages/engine/lint-skills.ts
npx tsx packages/engine/lint-motion-literals.ts
npx tsx packages/engine/lint-doc-gates.ts
npx tsx packages/engine/lint-layout-claims.ts
npx tsx packages/engine/lint-context-nodes.ts
npx tsx packages/engine/lint-ratio-truth.ts
npx tsx packages/engine/lint-description-claims.ts
npx tsx packages/engine/lint-emission-version.ts
npx tsx packages/engine/lint-component-surface.ts
npx tsx packages/engine/lint-materialization-renames.ts
npx tsx packages/engine/lint-component-renames.ts
npx tsx packages/engine/lint-axis-values.ts
npx tsx packages/engine/lint-decisions-index.ts
npx tsx packages/engine/lint-progress-order.ts
npx tsx packages/engine/lint-payload-manifest.ts
npx tsx packages/engine/lint-overlay-completeness.ts
npx tsx packages/engine/lint-overlay-provenance.ts
npx tsx packages/engine/lint-figma-destination.ts
npx tsx packages/engine/lint-stranded-collections.ts
npx tsx packages/engine/lint-ramp-steps.ts
npx tsx packages/engine/lint-ramp-values.ts
npx tsx packages/engine/lint-shape-index.ts
npx tsx packages/engine/lint-schema-classification.ts
npx tsx packages/engine/lint-paint.ts
npx tsx packages/engine/lint-paint-placement.ts
npx tsx packages/engine/lint-rung-names.ts
npx tsx packages/engine/lint-absolute-inset.ts
npx tsx packages/engine/lint-lineheight-bake.ts
npx tsx packages/engine/lint-cut-binding.ts
npx tsx packages/engine/lint-size-override-coherence.ts
npx tsx packages/engine/lint-standalone-floor.ts
npx tsx packages/engine/lint-glyph-geometry.ts
npx tsx packages/engine/lint-icon-count.ts
npx tsx packages/engine/lint-icon-cap.ts
npx tsx packages/engine/lint-tile-glyphs.ts
npx tsx packages/engine/lint-icon-provenance.ts
npx tsx packages/engine/lint-mark-provenance.ts
npx tsx packages/engine/lint-mark-colors.ts
npx tsx packages/engine/lint-mark-slots.ts
npx tsx packages/engine/lint-nesting.ts
npx tsx packages/engine/lint-property-order.ts
npx tsx packages/engine/lint-conventions-properties.ts
npx tsx packages/engine/lint-hit-target.ts
npx tsx packages/engine/lint-lever-sweep.ts
npx tsx packages/engine/lint-figma-descriptions.ts
npx tsx packages/engine/lint-tool-neutral-prose.ts
npx tsx packages/engine/lint-consumer-build.ts
npx tsx packages/engine/lint-advisory-expiry.ts
npx tsx packages/engine/lint-component-docs.ts
npx tsx packages/engine/lint-ecosystem.ts
npx tsx packages/engine/lint-guide-claims.ts
npx tsx packages/engine/lint-release-notes.ts
npx tsx packages/engine/lint-naming.ts
npx tsx packages/engine/lint-fill-under-hug.ts
npx tsx packages/engine/lint-token-consumers.ts
npx tsx packages/engine/lint-code-only-classes.ts
npx tsx packages/engine/lint-locale-order.ts
npx tsx packages/engine/lint-design-md-round-trip.ts
npx tsx packages/engine/lint-engine-facade.ts
npx tsx packages/engine/lint-theme-split.ts
npx tsx packages/engine/lint-part-union.ts
npx tsx packages/engine/lint-projector-def-ids.ts
npx tsx packages/engine/lint-control-shape-reach.ts
npx tsx packages/engine/lint-test-arms.ts
npx tsx packages/engine/lint-format-history.ts
npx tsx packages/engine/lint-client-ids.ts
npx tsx packages/engine/lint-reference-trees.ts
npx tsx packages/engine/shadcn-vars.ts --check
npx tsx packages/engine/lint-shadcn-contract.ts
npx tsx packages/engine/lint-shadcn-contrast.ts
npx tsx packages/engine/lint-shadcn-roundtrip.ts
npx tsx packages/engine/lint-mobile-type.ts
npx tsx packages/engine/lint-brand-css.ts
npx tsx packages/engine/lint-spec-supplement.ts
npx tsx packages/engine/typecheck-components.ts
npm run -w @prism3/studio typecheck
npm run -w @prism3/studio test
npm run -w @prism3/studio build
npm run -w @prism3/studio test:smoke
npm run -w @prism3/studio check:ignore
npm run -w @prism3/studio test:chrome
npm run -w @prism3/studio test:chrome-shards
npm run -w @prism3/studio test:export-parity
npm run -w @prism3/studio test:plays-the-data
npm run -w @prism3/studio lint:contrast
npx tsx apps/studio/lint-messages.ts
npx tsx packages/engine/lint-folded-tree.ts
npm run -w @prism3/studio lint:live-css
npm run -w @prism3/studio check:live-css-accept
npm run -w @prism3/plugin typecheck
npm run -w @prism3/plugin test
npm run -w @prism3/plugin build
npm run -w @prism3/plugin build:release
npm run -w @prism3/plugin test:start
npm run -w @prism3/plugin test:open-speed
npm run -w @prism3/plugin test:roundtrip
npm run -w @prism3/plugin test:verdict
npx tsx apps/plugin/lint-unclaimed-defaults.ts
npx tsx apps/plugin/lint-sandbox-reject.ts
npx tsx packages/engine/lint-push-base.ts
npx tsx apps/plugin/lint-executor-revision.ts
npx tsx apps/plugin/lint-executor-reach.ts
npx tsx apps/plugin/lint-older-file-due.ts
npx tsx apps/plugin/lint-bundle-prose.ts
npx tsx apps/plugin/lint-bundle-prose.ts --web
npx tsx apps/plugin/lint-release-bundle.ts
npx tsx apps/plugin/lint-network-reach.ts
npm run -w @prism3/tokenpress test
npm run -w @prism3/tokenpress lint
npm run -w @prism3/tokenpress build
npx tsx tools/exporter-comparison/gate.ts
npm run -w @prism3/plugin test:readback-parity
npm run -w @prism3/tokens check:consumability
npm run -w @prism3/tokens check:dtcg-shape
npm run -w @prism3/tokens check:package
npm run -w @prism3/tokens check:shadcn
npm run -w @prism3/tokens check:bound-loads
npx tsx packages/engine/lint-us-english.ts
npx tsx packages/engine/lint-voice.ts
sh tools/claude-md-freshness/mutations.sh
bash .github/scripts/test-docs-only.sh
bash .github/scripts/test-all-gates.sh
bash .github/scripts/test-queue-exit.sh
bash .github/scripts/test-push-relies.sh
npx tsx .github/scripts/test-deploy-freshness.ts
npx tsx .github/scripts/test-registry-served.ts
bash .github/scripts/test-install-chromium.sh
```

</details>

## out/* + fixtures

<!-- State the output impact explicitly:
     - byte-identical (validation-only / metadata change), OR
     - regenerated — and what changed and why (which brands/axes/files).
     If a fixture's byte-repro target moved, say so and why. -->

## Notes

<!-- Cross-lane coordination, follow-ups parked, issues opened/closed, screenshots. -->
