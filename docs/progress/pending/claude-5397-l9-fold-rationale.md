## (2026-12-16) — The gate reference points at a gate's header where the header already says it (#5397 L9)

**What changed.** #5398 moved every per-gate note from `CONTRIBUTING.md` §3 into `docs/gates-reference.md` whole, and #5399 appended `tools/CLAUDE.md`'s per-tool notes to each tool's README, so the same rationale often sat in two places.
- **The gate reference:** 61 entries whose gate header carries every claim the entry made are now one line, "The rationale is in the gate's own header", with a link to the gate file. Each of the 99 entries with a gate file was compared, claim by claim, with that file's header: issue numbers, decision ids, constants, ordering, environment needs and docs/34 citations. An entry is folded only when the header carries every one. The 35 where the header lacks a claim keep their text, and so do three that were close calls:
  - `lint-locale-order.ts`, whose text `test.ts` reads (#4203);
  - `lint-release-bundle.ts` and `lint-sandbox-reject.ts`, whose headers carry the claim only indirectly.

  Entries with no gate file (the `npm run` scripts) are unchanged.
- **The READMEs:** in `tools/conformance-scan/README.md` (three paragraphs) and `tools/binding-audit/README.md` (one), each appended paragraph that the README already said above in full is removed. `tools/block-capture/README.md`'s appended section is removed whole. It pointed at "this README" from inside it, and its other claims were about #946 (closed) and a `tools/CLAUDE.md` role that file no longer has. The other appended paragraphs each carry something the README does not say elsewhere, and stay.

**Found and filed:** eight entries contradict their header rather than duplicate it. They are left as written and filed as #5457.
