## (2026-11-30) — The banner's entrance names its token, and the motion gate holds every governed entrance to one (#4554)

The banner's `motion.enter` read only "Fades in.", while its exit, the toast and badge, and its own code-only motion
note all named a token. The prism3-motion "Toast and banner" recipe settles which one: the banner "fades in, on the
`fade` preset", so the entrance now reads "Fades in on motion.preset.fade.", the phrasing the toast and badge use.

### The gate

No gate saw it. `lint-motion-literals.ts` read the def's entrance for literals (there were none) and its
`reduceMotion` against the recipe, but nothing asked that the entrance name a token at all. Half 4 now does, for
every def a recipe governs (`RECIPE_DEFS`): a `motion.enter` that is not only "none" names a `motion.*` token, or
fails as DEF ENTER UNNAMED naming the def. All 14 governed defs pass today. Mutation: the banner's entrance back to
"Fades in." fails DEF ENTER UNNAMED naming `banner`; three self-check fixtures pin the fire and no-fire cases.

Limits, stated in the gate's header: it asks that a token is named, not that it is the recipe's one; and `motion.exit`
is not held, because a governed exit legitimately says "None", runs "the same timing" back, or leaves with its host.

### Found, not fixed

The banner's `motion.exit` names `motion.duration.fast` with `motion.easing-role.exit`, where the recipe and the
banner's own code-only note name `motion.preset.fade.exit`. Filed as #4740 rather than changed here (one concern).
The issue's text says the exit cites `motion.transition.exit`; no such token exists in any brand.
