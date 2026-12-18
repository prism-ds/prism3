## (2026-12-17) — An icon-only button's name: aria-label or aria-labelledby, never both (#4250)

**What changed.** The owner's decision Q4250.1 A. Tooltip's label mode (K6 B) names an icon-only trigger through `aria-labelledby`, with no `aria-label`. IconButton, FlushIconButton and ToggleIconButton, with their Destructive and Neutral siblings, still declared `aria-label` as `required: true`, so a typed implementation couldn't build what K6 B asks for. Each of the seven now declares `aria-label` and a new `aria-labelledby` as one required choice. Their `aria`, `content.labelPattern`, `docs.contentGuidelines` and code-only notes now say "one of the two, never both". Engine {{ENGINE_VERSION}}.

**Why a schema field, not prose.** The owner's A keeps the name required at the type level. With prose only, both props would read `required: false`, and the contract would lose the requirement entirely. So a prop can now state `requiredOneOf: '<group>'`:
- A group needs two or more props, and none of them may be `required` alone. `validateComponentDef` refuses either mistake.
- The group reaches `components.ai.json`, the defs export (`prism3-component-defs/1.10`), the component docs (`prism3-component-docs/1.5`, where the Required column reads "one of `aria-label` or `aria-labelledby`"), the Specs extension and the component contract.

**The contract classes a choice as a group.**
- A choice means exactly one prop, so an existing prop that lands in one can break a consumer who set two.
- A required prop loosened into a choice whose other props are all new is MINOR, so this change is 5.6.0 → 5.7.0.
- A new choice over existing props is MAJOR: a new requirement, or props a consumer may set together.
- A new prop joining a choice is MINOR. An existing prop joining one is MAJOR, and so is a prop leaving one.
- A choice renamed with the same props is MINOR, and so is a choice removed.
- `CONTRACT_VERSION` doesn't move.

**The arms.** In `packages/engine/test.ts`, all labeled `#4250`:
- The seven defs are named, not derived. The oracle is Tooltip's `kind` prop: while label mode exists, each of the seven must offer `aria-labelledby` in the same choice as `aria-label`, with neither required.
- A second arm holds the schema's two refusals.
- A third holds the five contract classes.
