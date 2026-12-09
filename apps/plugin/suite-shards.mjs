/**
 * THE PLUGIN SHIM TESTS' SHARDS (#3039). `npm run -w @prism3/plugin test` (`run-suites.ts` over `suites.json`) runs as
 * one CI job per shard, side by side under the `gates` aggregator, with `SUITE_SHARD=<n>`: shard n runs the suites
 * listed here, in `suites.json`'s order. `npm run verify` runs the same shards side by side, reading these keys (as it
 * does `apps/studio/chrome-shards.mjs`). A bare `npm run -w @prism3/plugin test` runs every suite once and reads this
 * file only to check it.
 *
 * Every suite in exactly one shard. This file does not check that and is not trusted to: `run-suites.ts`
 * (`shardDefects`) holds it to `suites.json`, the chain `test` runs, on every run, sharded or whole, and fails by name
 * on a suite in no shard, a suite in two, and a file here that is not a suite there. So a suite added to `suites.json`
 * and not here fails. Which shards CI runs is the `plugin-test` job's matrix in `ci.yml`, held to these keys by
 * `shardMapProblems` (`verify.ts`, run by `lint-doc-gates.ts`).
 *
 * Balanced by measured time, and the measure is lopsided: on three main runs (2026-12-09) the `Plugin shim tests` step
 * took 1205-1782 s, and `test-write-components.ts` alone took 1177-1738 s of it, read off the step log's line times.
 * One file cannot be split by this map, so it is shard 1 by itself and every other suite is shard 2. A new suite goes
 * in shard 2 unless it is as slow.
 */
export const SHARDS = {
  // 1177-1738 s on CI, of the step's 1205-1782 s
  1: ['test-write-components.ts'],
  // the other suites: 28-44 s on CI together
  2: [
    'test-write.ts', 'test-apply-interrupted.ts', 'test-weight-fallback.ts', 'test-readback.ts', 'test-persist.ts',
    'test-write-float.ts', 'test-write-styles.ts', 'test-write-animation-styles.ts', 'test-write-grid-styles.ts',
    'test-style-renames.ts', 'test-write-typography.ts', 'test-write-preflight.ts', 'test-prune.ts',
    'test-prune-main.ts', 'test-list-fonts.ts', 'test-apply-summary.ts', 'test-stroke-in-layout.ts',
    'test-update-components.ts', 'test-update-apply.ts', 'test-update-kept-run.ts', 'test-update-kept-main.ts',
    'test-hand-edit-survival.ts', 'test-update-renamed-main.ts', 'test-update-file-command.ts',
    'test-update-description-main.ts', 'test-run-read.ts', 'test-as-built-ledger.ts', 'test-component-manifest.ts',
    'test-add-queue.ts', 'test-version-title.ts', 'test-component-specs-export.ts', 'test-reactions.ts',
    'test-build-telemetry.ts', 'test-file-setup.ts', 'test-file-components.ts', 'test-page-header.ts',
    'test-canvas-furniture.ts', 'test-cover-frame.ts', 'test-library-about.ts', 'test-doc-panel.ts',
    'test-native-slots.ts', 'test-pagination-underline.ts', 'test-tabs-indicator.ts', 'test-slot-migration.ts',
    'test-slot-constraints.ts', 'test-style-guide.ts', 'test-style-guide-page.ts', 'test-throttle.ts',
    'test-mcp-paste.ts', 'test-paste-reactions.ts', 'test-rename-parity.ts', 'test-paste-code-syntax.ts',
    'test-agent-link.ts', 'test-agent-link-kept.ts', 'test-panel-actions-command.ts', 'test-activity-parity.ts',
    'test-agent-bridge.ts', 'test-build-completed.ts', 'test-update-fresh.ts', 'test-fresh-file-due.ts',
    'test-update-doc-block.ts', 'test-components-page.ts', 'test-update-owner-run.ts', 'test-update-cover.ts',
    'test-run-progress.ts', 'test-open-large-file.ts', 'test-theme-pref.ts', 'test-show-set.ts', 'test-open-docs.ts',
    'test-activity-height.ts', 'test-manifest.ts', 'test-size-budget.ts', 'test-git-stamp.ts',
    'test-absolute-path.ts', 'test-loose-host.ts', 'test-file-kind.ts', 'test-consistency-audit.ts',
    'test-file-facts.ts', 'test-scan-facts.ts', 'test-report-redaction.ts', 'test-write-guards.ts',
    'test-main-thread.ts', 'test-file-records.ts',
  ],
};
