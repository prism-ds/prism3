# `tools/sd-version-matrix/`

Moved from `tools/CLAUDE.md` (#5397), which now only indexes the tools.

Runs the stock platform config (`packages/tokens/sd.platforms.mjs`) under several Style Dictionary
versions and records, per version, platform and DTCG `$type`, whether each token is emitted,
transformed, broken or lost (#2424). `--write` regenerates `packages/tokens/sd-version-matrix.md`.
Each version is installed into its own directory under the OS temp dir, never into this repo's
`node_modules` or lockfile.

**Its gate sibling is `packages/tokens/check-platforms.mjs`**, the `tools/exporter-comparison/` split
again. Both import the same judging (`packages/tokens/platform-outcomes.mjs`). The gate runs only the
version the lockfile installs, because the matrix needs the network and a few minutes. So a gate
failure says the installed version moved, and rerunning the matrix says whether other versions moved
with it. One run is not stock and is labeled everywhere it prints: 3.x over a copy with the DTCG keys
renamed, to measure what a preset would and would not fix.
