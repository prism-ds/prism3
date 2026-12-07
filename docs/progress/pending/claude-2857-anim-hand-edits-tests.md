## (2026-12-07) — Animation styles: the kept-edit record's independence pinned, and two stated rules given arms (#2857)

The two should-fixes of #5102's review (comment 7474268867), closed under Q503 A by this lane's own tests plus green CI.
No behavior changed: `apps/plugin/src/write-animation-styles.ts` is untouched. What moved is what the suite can tell.

### The shim echoed the write, so the record's independence was unpinned (docs/34)

`applyAnimationStylesPlan` reads its record off the HOST after each write (`entriesPrint(s)`), never off the plan, for
`member-baseline.ts`'s reason (docs/34 shape 11). The suite could not tell: `ShimAnimationStyle.addAnimationEntryAsync`
froze exactly the props it was handed, so a style's read-back was byte-equal to the plan's props and a record built from
the plan agreed with every plan. The reviewer's mutation M1 — the record as `canon(wrote)`, the props as passed in —
survived all 78 assertions. On a real host that rounds or fills in a value, that record would never match, and every
style would be kept forever and reported as "Kept your edits to 61 animation styles".

So the shim takes a `fill` option: props the host adds on add where the write left them out. Only the Q-MF4 arms use it,
through a local `filling(vars)` helper — applied globally it breaks three exact-props assertions that read the shim's
echo on purpose (#4690 Scale, #4690 fade, #4761 cross-fade). One new arm asserts the filling host's read-back really
does differ from the plan, so the option cannot quietly stop filling and leave the rest passing.

### Two stated rules had no assertion

- **Where two styles share a name, the marked one is written.** A new arm makes Prism3's marked `Toast/enter/default`
  and then a team's unmarked style under the same name, and asserts the marked one is rewritten (fresh entry ids) while
  the unmarked one keeps its entries, description and lack of a mark, with `theirs` empty.
- **Only the entries are compared, so a description edit is replaced.** A new arm edits only
  `Toast/enter/default`'s description and asserts the style is rewritten and its description is Prism3's again, with
  `kept` empty.

### Mutations

Three, each on a `wip:` commit then `git reset --hard`, none pushed. Every one fails BY NAME:

- the record built from the plan (`canon(wrote)`, the reviewer's M1): 6 Q-MF4 assertions fail, from "a style Prism3
  wrote and nobody changed is rewritten when the brand changes";
- the same-name preference dropped, last wins (M2): "where a marked and an unmarked style share a name, the marked one
  is written and the unmarked one is untouched";
- the description added to the record and the comparison (M3): "a description edit alone is replaced and the style is
  rewritten, not kept".

### Correction to the 2026-12-07 entry, "Animation styles: hand edits kept, a stranger's same-named style left alone (#2857 B part 3)"

Its "Tests and mutations" section says "Three mutations fail by name: the record ignored, the unmarked check dropped,
and the kept line dropped." That PR ran four: the fourth was the stranger's report line dropped, as its body listed.
The entry it corrects stays as written. With this lane's three arms the suite now runs 81 assertions, not 78.
