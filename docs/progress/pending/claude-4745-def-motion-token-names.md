## (2026-12-02) — The motion gate resolves every motion.* name a def cites (#4745)

`lint-motion-literals.ts` held each governed def's `motion.enter` to *naming* a `motion.*` token (#4554), and held the
skill's names to resolving, but nothing resolved the names a **def** cites. A misspelling such as `motion.preset.fdae`
passed every gate and shipped into the component's `.md` and `components.ai.json` (found in the #4742 review).

### The change

- **Half 5, DEF RESOLUTION.** Half 2's resolver, `scanPaths`, now also runs over every registered def's motion prose:
  `motion.enter`, `motion.exit`, `motion.reduceMotion`, and each code-only note that names motion. These are the same
  texts half 1 reads, taken from one helper (`defMotionTexts`) so the two halves cannot drift apart. A name missing in
  any brand fails as `DEF UNRESOLVED PATH (<field>): def:<id> "<name> (missing in N of M brands)"`.
- **Independent of its subject (docs/34).** The token set is each brand's committed `out/<brand>.tokens.json`, the
  emission, read by the same `pathsOf` half 2 uses. Nothing is read from the defs the half checks.
- **Represented.** Each def `RECIPE_DEFS` governs must cite at least one name that resolves in every brand, or it
  fails as REPRESENTED by def and recipe. A floor of 150 names read across the registry (213 today, in 44 defs) keeps
  a rotted PATH from passing on zero. A resolved count is zero when there is no brand to resolve against, so an empty
  brand list cannot read as a pass.
- **Nothing was broken.** All 213 names the defs cite today resolve in all 5 brands, so no def changes and no
  artifact moves. No engine change note is owed.

### Mutations (each committed `wip:` first, restored with `git reset --hard`)

1. The banner's `motion.enter` token misspelled `motion.preset.fdae` →
   `DEF UNRESOLVED PATH (motion.enter): def:banner "motion.preset.fdae (missing in 5 of 5 brands)"`.
2. Every brand's path set emptied in the gate's reader → `DEF UNRESOLVED PATH` on every def citation, and
   `REPRESENTED: <id>, governed by the "<recipe>" recipe, cites no motion.* name that resolves` for each of the 14
   governed defs.

### Limits

- A name is checked for existence, not for its job: `motion.preset.fade` on an exit still passes (the header's
  standing limit).
- 26 defs have motion prose that cites no token, most of them "None." Two describe motion in prose alone outside any
  recipe (`field-message`'s fade, `tag`'s scale and fade). Half 5 cannot see those, and half 4 does not govern them. Filed as #4769, since
  which token each should bind to is the owner's call.
