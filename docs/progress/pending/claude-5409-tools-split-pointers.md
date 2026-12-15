## (2026-12-15) — Pointers that the tools/CLAUDE.md split left pointing at the wrong file (#5409)

#5399 moved text verbatim out of `tools/CLAUDE.md` into per-tool READMEs. Four pointers still pointed at the file the
text came from, or at "this file" where that now meant a different one. Each now names where the text lives.

- **`apps/plugin/test-scan-facts.ts`** sent readers to `tools/CLAUDE.md` for the byte-cap rule. The rule is now in
  `tools/file-seed-comparison/README.md`.
- **`tools/block-capture/README.md`.** The notes moved from the index said "this file's standard" and "see its own
  `README.md`", which in the README meant itself. They now name `tools/CLAUDE.md` as the standard and say this README
  is the description.
- **`tools/claude-md-freshness/README.md`** cited "the split at the top of this file" for the tool/gate distinction,
  which sits at the top of `tools/CLAUDE.md`.
- **The figma-bridge line in the `tools/CLAUDE.md` index** said the port and the manifest's allowed domains change
  together. It now also names `ALLOWED` in `apps/plugin/lint-network-reach.ts`, which pins `ws://localhost:17331`
  and fails when the manifest disagrees.

No gate held any of these pointers.
