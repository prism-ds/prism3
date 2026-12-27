## (2026-12-24) — Update file leaves a set alone when someone added a variant property to it (#5928)

**What changed.** A designer's own variant property on a Prism3 set, with one value, was taken off by the next update, which said only "45 renamed". The set is now refused, and the check and the result name the property.

**How it tells.** The plan's axes are known, and every axis Prism3 has taken off a component is in `COMPONENT_RENAMES`: `lint-component-renames` fails a def that loses one without an entry. So an axis that is in neither is someone's own. No new record on the set was needed, and it covers files built before now.

**Only on a set Prism3 built.** A designer's own set can share a component's name, with properties of its own and nothing of Prism3's on it. The first version refused those too, and Adopt with them. Review and `test-open-large-file` caught it.

**A renamed one is told apart.** Prism3's own `size`, renamed `Scale`, is in neither list too, and removing it would leave Tag's 45 variants with 15 names between them. One of Prism3's is missing then, and the unknown one shares its values, so the reason names both and says to rename it back. Found in review.

**Two values were worse than the issue says.** The set was refused only where two variants differed by nothing but the designer's value, and that line blamed "an axis Prism3 removed". Where the designer had split the variants between the two values, the property went as silently as with one. Both cases are refused by name now.

**What could refuse a set wrongly.** A brand setting that makes an axis disappear from a plan. Turning sizes off is the one that narrows a plan, and `#5928 sizes off` holds that no component loses an axis to it.

**Refused, not kept and updated.** An update names each variant by the plan's axes, so it can't yet carry one it doesn't know. The wording is DRAFT.
