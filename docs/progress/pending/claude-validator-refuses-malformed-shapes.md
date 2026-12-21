## (2026-12-21) — The validator refuses a malformed `gradient`, `directionWhen` or `builtSize` by name (#3811)

`validateComponentDef` threw a `TypeError` for a part carrying `gradient: { stops: [] }`, `directionWhen: { axis: 'size' }` or `builtSize: { grow: 'x' }`: the content checks read `matchAll`, `Object.keys` and `Object.entries` of members the value did not have. Reproduced on main for all three on every kind, a `box` included (the issue had not tried one). The same gradient read sits in `paintKeyErrors`' far-stop exemption, which threw first.

Each field now has a shape guard (`partFieldShapeErrors` in `component-schema.ts`) that runs before the content checks. A missing or mistyped member returns a refusal naming the part, the field and the member, and that field's content checks are skipped, so one malformed field gives one refusal rather than a cascade. The kind refusal for a `gradient` on a non-box part still fires beside it. The far-stop exemption skips a malformed gradient, and the field's own block reports it.

`test.ts` gains nine probes (three kinds of malformed value across `gradient`, `directionWhen` and `builtSize`), each run on all seven kinds. The expected refusal text is typed in the arm, not read from the validator (docs/34).

Mutation: removing the `builtSize` guard (so the content checks read the raw value) makes the `#3811 'builtSize' …` probes fail by name; likewise for the other two fields. No emitted output, `EXECUTOR_REVISION` or contract name moves: only a def that was already invalid changes behavior, from a throw to a refusal.
