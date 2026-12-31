## (2026-12-31) — Retaking a guide picture says when it is too heavy (#6535)

**What changed.** `test-start-here.ts --shots` fails a picture over 100 KB by name, with its size, as it writes it.

**Why / what a diff cannot show.** The limit lives in `apps/studio/test-docs-route.ts`, so a heavy retake failed only later, in CI. Start's picture still comes out at about 115 KB and has to be saved again with a 256-color palette; having `--shots` do that itself would need a PNG encoder in the test.
