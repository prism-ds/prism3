## (2026-12-23) — The token check answers a wrong name by meaning, and stops flagging the font roles (#5995, #5994)

**What changed.** `packages/engine/suggest.ts` replaces the nearest-spelling answer in `scoreConsumption`. It reads a name as words, works out what they say (kind, status, rank, state, size, number) and builds the paths that say the same, keeping only the real ones. One path is a suggestion; several are the new `alternatives`, with none picked. `isPrimitiveRef` sets aside the font roles under `core`. The list is typed in `eval.ts`, because the component schema imports that file and can't take the metadata builder with it; a test holds it to every example brand's committed `.ai.json`. `get_component`'s "nearest ids" reads aliases and typos.

**Measured.** 308 wrong names, written by agents that had not seen the token list and graded by others that had not seen the suggestions, in `packages/engine/fixtures/wrong-token-names.json`. 288 of them mean a real token. Before: 35 right, 65 wrong, 188 with no answer. After: 254 right (216 alone, 38 in a short list), 10 wrong, 24 with no answer. On the 82 that were never looked at while the code was written: 10 right and 17 wrong before, 71 right and 4 wrong after. Quote that one: the other two sets shaped the word table.

**Found in review.** The first version read a word such as `container`, `subtle`, `accent` or `outline` and then dropped it, so `color.on-error-container` answered `text.on-danger`, which is 1.08:1 on the pale surface it was meant for. The review's fix is in, its 15 names are held exactly in the same fixture (set `review`), and none of the numbers above moved. The trap for the next word added to `WORDS`: every word a family accepts has to change the answer or block it.

**Decisions inside the lane.**
- A wrong answer costs more than none, because the agent swaps it in and the check goes green. So a word the code can't read means no answer, and `radius.card` gets none rather than a guess.
- `space.md` lists two steps. The space scale has no size names, and picking one would invent a rule.
- The word table stays inside the check. The published redirect list of #5163 is held by the owner (Q-C B), and nothing here emits one.
- Renaming `text.link.default` to `rest` (#4165, held) would remove one row's cause. The check follows whichever name the tree has.
