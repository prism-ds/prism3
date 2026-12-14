## (2026-12-13) — Each schema field gets its own example; file-facts-cli names the missing `styles.<list>` (#5330)

**What changed.** The refusal phrase was keyed by schema pattern, so fields sharing a pattern shared one example: a custom mode's `brand` and an icon glyph name both got "high-contrast", and a `modePalettes` key, its value and an easing-curve name all got "accent". `FIELD_TAKES` (emit-dtcg.ts) now holds seven rows keyed by the field's schema path; a row wins over `PATTERN_TAKES`, and a field with neither falls back to the regex, which `test.ts` fails by path. The shared `^[a-z0-9]+(-[a-z0-9]+)*$` row went, because both of its fields have their own. To know the path, `validate` carries a schema path (`sp`) beside the data path: the one mechanism small enough, since the data path (`modePalettes.dark.x`) cannot name the schema node.

**file-facts-cli.** `styles` present with a list absent or not an array said "it has no styles". It now names the list: "it has no styles.grid", or "styles.paint is a string, not a list". The same clause covers `collections`, `variables` and `pages` when present but not lists.

**Verification.** `test.ts` asserts each row by schema path, reading the pattern from the schema file and typing the example as a literal, and runs the all-patterns walk with the schema path. Every new string was approved by the owner on 2026-12-13.
