## (2026-12-09) — Skills: a register of hard-won rules, and routing cases held against each skill's front matter (#5226)

The skills' scopes overlap, and nothing caught an agent reaching for the wrong one, or an edit that dropped a rule a
skill had learned the hard way. `lint-skills.ts` gains two checks.

### What changed

- **Rule phrases (check 8d).** `RULE_PHRASES` registers 21 rules. Each gives the skill, the section the rule sits
  in, its key phrase as one or more patterns, and where the rule came from. A rule's source is the decision or issue
  the skill cites beside it, or, where the skill cites none, the PR that wrote the rule in (`git log -S`). The
  register runs through the owner-rule check's own function, `ownerRuleFindings`, so a dropped or moved phrase fails
  by the rule's id the same way an owner rule does. The wiring floor counts both registers. It starts where the
  owner-rule register held nothing:
  - `prism3-theme` (3): the #471 personality vocabulary, the stale workflow that started this gate, and the
    compile-loop rule not to move the primary;
  - `prism3-build-component` (12): token names, never values; the wireframe rule; and its owner decisions on
    naming and binding;
  - the founding rule of each other skill (6): build-ui's "never invent a token", "primitives are private" and "never
    copy a resolved hex"; rebind's never-detach; motion's no-step and focus rules.
- **Routing (check 11).** `packages/engine/skill-routing.json` lists 22 prompts across the seven skills. Each case
  gives the skill the prompt should start, the words in it that should route it there, and the skills it must not
  start. The check needs no model call. Each term must be in its own prompt, in the right skill's `description` or
  `when_to_use`, and in no wrong skill's. Every skill must be the right answer for two cases and a wrong one for two.

### Three choices worth knowing

- **A term must be in its prompt.** Without that, a case could pass on a word lifted from the description it tests.
  That would make the gate derived from its subject (docs/34).
- **A term must start at a word boundary.** The first version matched a raw substring, and review showed what that
  cost. `prism3-build-screens` says "a workflow", so its "flow" case kept passing after "a flow" was deleted from its
  `when_to_use`. Nothing is required after the term, so a plural still counts: "anchor" in "anchors".
- **A `Not for …` sentence is cut before matching.** `prism3-build-screens` says it is not for "moving an existing
  Figma file onto Prism3". That sentence points the case to `prism3-rebind`; it doesn't claim the case. The
  "onto Prism3" case exercises this cut on the real skills. Backticks are dropped too, so "the `motion` field" matches
  "motion field".

### What it cannot see

Words present and absent are a proxy for how a model weighs the descriptions, not a measurement of it. A live harness
that asks a model to pick a skill per prompt would measure it. It is not built here; it is #5233, filed under #5061.
