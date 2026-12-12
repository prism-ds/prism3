## (2026-12-11) — A weight a known typeface lacks is refused or moved, never passed through (#5224)

Owner decisions on #5224: option 1 with refuse and A (2026-12-10), and A for the picker samples plus the Ships string
(2026-12-11). The trigger was #5205: Prism3 asked Instrument Serif, which ships only 400, for 500 and 600. Figma skipped
those styles, and browsers faked the weight.

### The change

- **One list, in the engine.** `KNOWN_WEIGHTS`, `knownWeightsOf`, `nearestWeight`, `nearestCut` and `faceLacks` live in
  `packages/engine/face-weights.ts`, exported through `@prism3/engine`. Studio's `fonts.ts` re-exports them and no longer
  has its own copy. A tie now goes to the heavier weight in both. An unknown or variable face is never refused or moved.
- **Refused: an explicit pick.** A role listed in `typography.weights.<type>` whose number the face lacks, in the base or
  in any mode with its own faces or weights, is refused by name (`theme-brand.ts`, through `faceLacks`). A lock listed
  explicitly counts as derived, since the author can't drop it.
- **Moved: a derived weight.** A type's default set when the brand leaves it unset, plus the locks (`REQUIRED_WEIGHT_ROLES`
  and label's `default`), moves to the nearest weight the face has. The composite carries `weightTarget`: the weight role
  carrying that number, or the number itself when none does. `weightTargetByMode` holds each mode whose target differs.
  `tree.ts` writes the alias or the literal, and the per-mode variant into `$extensions.prism3.modes`. A composite with a
  `facePin` is left as pinned. Each move adds one theme note, per type, role and mode (DRAFT wording, in the PR).
- **Figma.** A cut variable is keyed by the style's own weight name (`$extensions.prism3.weightRole`), and its value
  follows the number the style resolves to in each mode. The text style's unbound `fontWeight` follows the same number.
  No new variable names. `subNode` reads a number as its own node, so the preview and the visualizer read a literal.
- **Type page.** A Ships box whose number the face lacks is disabled with "<Face> has no <N> weight." (owner-approved).
  A tick never writes a weight the face lacks, except the type's required weight, which the engine moves. In the Weights
  picker, a name display or title ships draws its samples in that heading face, any other name in the body face, each step
  at the nearest weight a known face has, synthesis off.

### Why these choices

- **The cut is keyed by the name, not the alias.** All composites of one (type, role, italic) move the same way, since a
  move depends only on the type's face and the role's number, so one variable per slot still holds, and a per-mode move
  needs no second variable.
- **Byte-identical corpus.** No example brand asks a known face for a weight it lacks, so `regen.ts` moves nothing, and
  `token-contract.ts --check` is unchanged.

### Tests and fixtures

- `test.ts`, `#5224 refusal`/`snap`/`tie`/`literal`/`per-mode`, all literals. Mutations, each failing by name: the
  refusal skipped, the snap skipped, the tie to the lighter, the literal replaced by the asked role, and the mode pass
  dropped.
- `D-typo(c)` moved on purpose: its dark Georgia (400, 700) with dark `strong` at 500 now moves display's derived
  `strong` to `default` in dark. The arm asserts that variant exactly.
- `test-chrome.mjs`: #831's style-count check moved from display to eyebrow, since display's other boxes are now off on
  Prism3. New arms check display's subtle and strong boxes (off, with the reason, and a click writes nothing), and the
  heading and body picker samples.
