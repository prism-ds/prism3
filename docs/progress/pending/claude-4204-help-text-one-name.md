## (2026-12-27) — Helper text is `helpText` on the choice rows, groups and tiles (#4204)

**What changed.** The `description` prop is `helpText` on Checkbox.Row, Radio.Row, Switch.Row, Checkbox.Group,
Radio.Group, ChoiceTile and ChoiceTile.Group, as on the ten fields. Their token keys are `help-text.*`, and their guidance says "helper text". In
Figma the switch is `help` and its text `↳ help text`, following #5577's rule that a text is named `<switch> text`. No alias is kept.

**What a file that holds an older set does.** `COMPONENT_RENAMES` renames both properties in place, so they keep their ids and a
placed copy keeps its switch and its words. `test-help-text-name.ts` builds each of the seven sets and the six right-to-left ones under
the old names, then updates them: a second run finds nothing, a stop at any pause finishes on the next run, and Keep and Overwrite do
what they say to a recolored variant.

**What a diff can't show.**

- **The layers keep the name `description`.** Renaming them was built and backed out. Update writes over a variant's own edit on a
  renamed layer even under Keep, and still reports it kept (#6652, open). The new suite failed on exactly that. Once #6652 is fixed,
  the layers can follow with a `part` entry each. Until then the anatomy lists on the component pages say "Description".
- **Words typed on the set's own property go back to "Supporting text".** That isn't the rename: an update puts back the
  default of every property Prism3 made. The suite runs the same edit with no rename and gets the same answer. The open issue is #6417.
- **`description` stays on Dialog and Menu.Item.** Dialog's says what the dialog is for, and Menu.Item's is a second line of the
  command. `test.ts` "#4204 one name" types that list, so a choice component going back to the old name fails there by name.
- `helpText` is `node` on these seven and `string | node` on the fields, as it was. No type moved.
