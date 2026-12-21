## (2026-12-21) — switch-row: a Save button stages a switch only when it commits these same controls (#5624)

Owner's answer A on JOB 142 Q1. A build-screens run had a Save button for a Profile section and instant-apply
switches in a Notifications section below a divider; `switch-row` said a Save button "anywhere in the flow" means a
Checkbox.Row, which raised a false conflict. The tell is now a Save or Submit button that commits these same controls.

### The change

- **Four statements in `switch-row.ts`** carried the "anywhere" idea, not three: the header note, the description's
  "Not a staged binary" clause, the usage do-not line and `avoidWhen`. All four now read "commits these same controls",
  and the description, usage and `avoidWhen` say a Save button that commits other fields does not count.
- **`checked` prop row left as is.** "a switch whose change is committed by a later Save button is a Checkbox.Row"
  already ties the Save button to the switch's own commit, so it reads right.
- **`switch-control.ts` and `checkbox-row.ts`** never stated the "anywhere" rule; unchanged. `prism3-build-component`
  (entry and packs) does not mention it either. `prism3-build-screens` step 4 used the Save-button conflict as its
  example; it now says the conflict exists only when the Save button commits the same switches.
- **Test.** A `test.ts` arm asserts the typed key phrase in the source, the def, `out/` page, `components.ai.json` and
  the skill, and that "sits anywhere" / "anywhere in the flow" appear in none (docs/34).

### Not moved

`CONTRACT_VERSION`, `EXECUTOR_REVISION` and the component contract (anatomy, properties, behavior) are unchanged. The
words are DRAFT, owner-approved; only prose and the generated pages moved.
