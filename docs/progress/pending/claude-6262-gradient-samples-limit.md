## (2026-12-24) — A gradient writes at most 32 stops for Figma, and the metadata names its worst point (#6262)

**What changed.** `samples` takes 2 to 32, in the schema and in `brand-shape.ts` (owner decision 1 A). `buildGradient` holds a saved brand to the same limits, since one never meets the schema: more than 32 is written as 32, as a part number was already rounded down. The three sentences in `ai-metadata.ts`, and the descriptions in its schema, say "at its worst point" and "everywhere on the gradient" (2 A).

**The tool list doesn't grow.** `maximum` is paid for by a shorter description of `samples`.

**Also corrected.** The header of `lint-tool-neutral-prose.ts` said its recompute reads only the sampled stops. It reads the brand's own stops too, and not the blend between them.
