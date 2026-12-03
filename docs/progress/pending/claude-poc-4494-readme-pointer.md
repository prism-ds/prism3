## (2026-12-02) — Ejection, source mode: the CSS copies name their README by package, not by repo path (#4494, #3408)

**What changed.** #4494's option B. In source mode, `tools/poc-ejection/copy-source.mjs` now also rewrites the CSS
header's "Markup contract: packages/css/README.md" to "Markup contract: the @prism3/css README", in each copy. The
copy script leaves the README out, so the old line named a file the client doesn't have. The rewrite touches only the
package's own README path, and only inside the opening comment the provenance line already replaces part of. Every
other line is still copied byte for byte. The installed package and `packages/css/generate.ts` are unchanged. No engine
change.

**Source mode, measured:** count (a) fell from 5 to **0**, so the row reads OK. Package mode stays OK at 0.

**Checked:** the `eject.ts --self-test` copy case now scans the whole copy with the counter, not just its header, and
allows a line to differ from its source only where the counter flags that source line. Two mutations fail it by name:
the README path put back ("the copy still points into the repo: line 2: path naming a file in the repo
(packages/css/README.md)"), and an edit to a line the counter doesn't flag ("line 3 is not byte for byte its source").
`refs.ts` is unchanged.
