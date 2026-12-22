## (2026-12-22) — The build-component skill keeps its settled rules as entries that cite a decision, and starts with a requirements split (#4443, #4448, #2677)

**What changed.** `skills/prism3-build-component/` gains six `rules-<concern>.md` files (props, anatomy, nesting, paint, slots, naming). Each entry states an obligation, the mistake it forbids and the decision that settled it. They hold what §5, §6 and the ruling half of §1 used to say in prose. `lint-skills.ts` check 14 fails a rule that names no decision, one whose decision isn't indexed, and an indexed component authoring decision that no rule cites. The entry's first step is now the requirements split (#4448), with the method in §0. The part fields the skill never named are in a table (#2677), and an `engine-test` arm holds the skill to the schema's own field lists.

**The index had none of these decisions.** #4443 asks that every cited decision exist in the decisions index. The index holds `Decided` headings, and Q345, Q346 and the rest lived only in issue comments and the progress log. So the 37 decisions are now recorded in `docs/28` §5.7, one heading each with its date and issue, and indexed in `docs/42` and `schema/decisions-index.json`. Each was read off the owner's comment on its issue, not off the skill, except §5.7.10 (a control selected in place). #1743 doesn't hold that one, so it is read off decision E in `packages/engine/components/tag.ts` and the 2026-09-29 Tag entry in the log.

**Why a question id always carries its issue.** `Q1` is on many issues. `Q1 on #4981` resolves to one row, and `Q1` alone is refused. A bare issue is refused too where it holds more than one decision, because it would count as citing them all: with `#1326` on both naming rules, `selection-axis-words` could be deleted and `boolean-prop-names` covered for it.

**What is not a rule, and why.** The nominal extent and the paint-key grammar stay in `styling.md` §5, and the closed axis and state lists and the sparse grid stay in `api-and-anatomy.md`. No decision was found that settled them as rules, so an entry would have had nothing true to cite.

**Three declined proposals are recorded:** a flush option on icon buttons (Q143), Counter following Control shape (Q-CS4), and, inside `selection-axis-words`, the checkbox spelling for a switch.

**#2677, checked against the audit's list.** Most of the build-component gaps had closed since October. Two of the audit's own notes had gone stale: `SIZE_BY_BUILT_WIDTH` is empty since Dialog's size left the variants (#3392), so the skill names `SIZE_IN_PROSE`; and definitions do bind `motion.*` now (#3408).

**Traps.** Eight `RULE_PHRASES` entries in `lint-skills.ts` moved to the new sections and lost the decision id from their phrase, because the citation is a field check 14 reads. `lint-naming.ts` still reads its lists from the heading `## 6. `, which is now in `rules-naming.md`: keep that heading.
