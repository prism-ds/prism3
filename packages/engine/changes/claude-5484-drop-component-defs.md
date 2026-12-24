---
engine: minor
---
`component-defs.json` is no longer written (#5484, owner decision Q-EX14 A). Read `component-contracts.json` instead: it
has been written beside the old file since 0.239.0 with the same bytes, so a reader changes the file name and nothing
else. For one brand, `<id>.component-defs.json` becomes `<id>.component-contracts.json`. To get it, run
`cli.ts <design.md> --out <dir> --component-specs`, call the MCP tool `export_theme` with `componentSpecs` in `include`,
or download Component specs from Studio's Export page. All of them stopped writing the old name, and so did `regen`
under `out/components/`. `component-defs.specs.json`, the same data in the Specs format, keeps its name. The `format`
stamp inside the file, `prism3-component-defs/1.10`, does not move.
