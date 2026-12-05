## (2026-12-04) — Motion def prose: five defs name what their recipes bind, and the motion gate holds each

### What landed

- **Banner exit (#4740).** `motion.exit` named `motion.duration.fast` with `motion.easing-role.exit`; its recipe and
  its own code-only note bind `motion.preset.fade.exit`. It now names the preset.
- **Switch row (#3665).** The row's whole motion sat in `reduceMotion`, with `enter: 'none (present on mount)'`. It
  now names `motionOf(['switch/toggle'])`, as `switch-control` has since #4601, and keeps the async outcome as its
  own notes: the outcome under enter, the failed toggle's snap back under reduced motion.
- **Focus ring (#4528).** A `motion` field, per the skill's Focus recipe (Q-M4 A): no transition, no token.
  The owner approved its three sentences (2026-12-04).
- **Spinner and progress (#3486, the rest).** The spinner's enter names `motion.delay.show` for the host's wait; the
  progress's enter and exit name `motion.delay.show` and `motion.delay.min-show` as the defaults of `delay` and
  `minDisplay` (both are fixed constants, 400 and 500, equal to the props' typed defaults).

### Gate arms (`lint-motion-literals.ts`)

- **DEF EXIT OFF-RECIPE** — each motion.* name a governed def's `motion.exit` cites is one its recipe section binds,
  as a path or as "the `<name>` preset". Limit: the section is one bag of names, so an exit citing the recipe's
  entrance token passes.
- **DEF DELAY UNNAMED** — every `motion.delay.*` a recipe binds is named in each governed def's motion prose.
- **DEF MOTION MISSING / DEF STILL ANIMATES** — `STILL_DEFS` maps the Focus recipe to `focus-ring`.
- **DEF NESTED PATTERNS** — `NESTED_MOTION` maps `switch-row` to `switch-control`; their `motion.patterns` match.

### Other gates that moved

- `lint-token-consumers.ts`: the `motion.**` register drops from 47 unread tokens to 46, since progress now cites
  `motion.delay.min-show`. The gate caught it, independently of the motion gate.
- `test.ts` (#2857 Q-PT16 A): the typed set of defs that name patterns gains `switch-row: ['switch/toggle']`, as
  `menu` already names `popover`'s. The owner decided this (2026-12-04): switch-row joins the Q-PT16 A pattern owners. M4 (the row back to `enter: 'none'`) fails this arm too.

### Trap

A shallow clone (agent sessions clone about 50 deep) fails `lint-push-base`, `lint-progress-order`,
`lint-release-notes` and engine-test's replay sites as CANNOT RUN. `git fetch --unshallow` clears all four.

### Owner decisions (2026-12-04)

- Every DRAFT string was approved, with three tightenings: the spinner's "The host mounts it after
  `motion.delay.show`"; the progress exit's "(by default `motion.delay.min-show`)"; and the switch row's optimistic
  toggle "moves to the new state at once" in place of "snaps".
- switch-row joins the Q-PT16 A pattern owners, as `menu` names `popover`'s.
- The exit arm's header now states its full reach: it also accepts any shorter form of a name the recipe binds.

### Still open with the owner

- The spinner's recipe binds only `motion.delay.show`, while its code-only note says the host keeps a shown spinner
  about 500ms. The new exit arm refused `motion.delay.min-show` in the spinner's exit, because the recipe does not
  bind it, so the spinner names only the show delay. Whether the recipe should add `min-show` is the owner's call.

No `CONTRACT_VERSION` raise: no token name moves, and no motion token is added.
