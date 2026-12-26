## (2026-12-24) — `component-defs.json` is no longer written (#5484)

**What changed.** The component export was written twice, once as `component-contracts.json` and once under its old name with the same bytes, "for one release" (#1325). That was 0.239.0. The owner decided to drop the old name (Q-EX14 A), so every writer stops: `regen`, `cli.ts --component-specs`, the MCP's `export_theme` (both the brand's name and the unprefixed one), and Export in Studio and the plugin. For the harbor example, `cli.ts --component-specs` wrote 10.3 MB in 3 files and now writes 6.9 MB in 2.

**Why / what a diff cannot show.** Three things keep the old words on purpose, because none of them is that file: `component-defs.specs.json`, the `prism3-component-defs/1.11` format stamp with its schema, and the engine modules named for the export. The gates that read the old file (`lint-component-docs.ts`, `check-specs.mjs`, the engine test) now read `component-contracts.json`, so nothing they checked is lost, only the check that the two copies matched.

**If `regen --check` counts one file too many,** a checkout made before this still holds `packages/engine/out/components/component-defs.json`. It isn't ignored any more, so `git status` shows it. Delete it.
