## (2027-01-02) — Approved words lose their draft marks; Studio's refusal card says "brand color"

**What changed.** The code comments and page comments that marked wording as awaiting approval no longer do,
where the owner has approved the words. Where a mark covered approved and unapproved strings it now names the ones still
waiting. Studio's short refusal card for a color that doesn't fit its palette says "brand color", as the engine's message
already does (the owner's Q4 on #7237).

**Why / what a diff cannot show.** A mark stays on words added or reworded after the 2026-12-31 list, on words that were
never on it, and on rows waiting for an executor revision, whose follow-up changes them. Marks about names, values,
placement or artwork are not wording and are untouched. The mark removals are comment edits: the executor's code, every
emitted file and every version are unchanged. Release records keep their marks: `lint-release-notes.ts`
holds each record to the change note its fold folded, so a hand edit there fails the gate.
