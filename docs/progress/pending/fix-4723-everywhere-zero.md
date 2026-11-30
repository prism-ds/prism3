## (2026-11-30) — The motion editor's "everywhere" button is disabled at 0 patterns (#4723)

The #4721 review found that on the prism3 example, crossfade, move and expand resolve to the same slots (normal, the
default easing role). So a tabs/select track switched from move to crossfade offered "move everywhere · 0 patterns":
true, but clicking it did nothing. Owner decision B (2026-11-30): disable the button when its count is 0, with no new
copy and the label kept.

### The change

- **`motion-stage.ts`**: the track editor sets the `disabled` attribute on the "everywhere" button when
  `edits.reach(from, to)` is 0, so assistive tech reads it as disabled too. No CSS was added: the existing
  `.p3-btn:disabled` rule styles it, and its hover rules already skip a disabled button.

### The tests

- **`test-chrome.mjs`, in the `4571` track-editor case** (both hosts): tabs/select's underline · transform track, move
  as crossfade, is disabled (attribute, plus Playwright's role query with `disabled: true`), and its label still
  reads "move everywhere · 0 patterns". Move as pop reads "5 patterns" and is enabled. Both counts are literals typed
  in the test.
- **`test-motion-input.ts` §7**: the 0 and 5 counts at the module, and the refusal fallback that #4721 left untested.
  A brand the engine refuses (an invalid tempo) counts every pattern fade plays in (8, exits included), not the 4
  entrances the same edit re-times on a brand that compiles, and the brand comes back byte for byte.

### Mutations (each fails by name)

- The `disabled` line dropped → `#4723 web/figma: move everywhere as crossfade re-times 0 patterns, so its button is
  disabled …`.
- The button always disabled → `#4723 figma: move everywhere as pop re-times 5 patterns, so its button is enabled`.
  On web the case stops earlier, at the existing click on "fade everywhere".
- The refusal fallback returning `[]` → `#4723 a brand the engine refuses counts every pattern fade plays in …`.

### Trap

`test-chrome.mjs` prints only failures. A one-section local run reports "passed" by the absence of `✗` lines for
that section, and the end-of-run checks fail by design because they read the whole sweep.
