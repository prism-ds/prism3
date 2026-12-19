## (2026-12-18) — Studio's component specs download no longer fails silently when the exporter throws (#4561)

`exportComponentSpecs` caught a chunk that failed to load but not a throw from `exporter.files(...)`. The click calls it as `void exportComponentSpecs()`, so a throw became an unhandled rejection: no download and no trace.

### What changed
- `state/component-specs-export.ts`: `downloadComponentSpecs` holds the whole flow. The exporter's `files(...)` call sits inside a `try` with the chunk load, both log through `console.error` (the way the chunk-load failure already did), and every file is built before the first download starts, so a throw leaves no partial set. `main.ts`'s `exportComponentSpecs` is one call to it, with the input and slug still read at the click.
- `test-component-specs-download.ts` (in `suites.json`, floor 7): a failed chunk load, a throwing exporter, and a working exporter.

### Held for the owner
Nothing is shown in the dialog: the other exports show no message either (the only precedent is the console line), and words for the dialog would be new copy. The existing note on this (#3429, held for the owner) stands.

### How it is held
- Mutation: moving `files(...)` back outside the `try` fails `the download settles without throwing` and `one log line names the exporter` (section 2).
