## (2026-12-05) — Badge leaves on the fade preset's exit half, and the recipes are read against R3

Fixes #4939 under owner decision A. The Badge recipe in `skills/prism3-motion/SKILL.md` and `badge.ts`'s `motion.exit` bound the exit to `motion.duration.fast` with `motion.easing-role.exit`, beside a `fade` entrance. R3 binds an exit to its preset's exit half. Both now name `motion.preset.fade.exit`. The reduced form follows the preset: `motion.preset.fade.duration-reduced` entering and `motion.preset.fade.exit.duration-reduced` leaving, the same as the dialog's content track. It replaces `motion.duration-reduced.normal` both ways, so the reduced exit is one step shorter (normal → fast). A changed count's number keeps `motion.duration-reduced.normal`. The recipe now names that role, instead of saying "the same role", which no longer pointed at one. No token was added and `CONTRACT_VERSION` is unchanged.

### Why the badge got past the gate

`lint-motion-literals.ts` took each recipe as the oracle for its defs. DEF EXIT OFF-RECIPE asks whether a def's exit names what its recipe binds. On the banner (#4740) the recipe was right and the def had drifted, so the arm caught it. On the badge the recipe itself broke R3, and the def agreed with it, so the arm passed. A gate whose oracle is the recipe can't see a wrong recipe.

### The new arm (half 4e)

Every recipe table with an Exit (or Close) column is read row by row. Where a row's entrance names a preset that carries an exit half, the exit names no `motion.duration.*` step and no `motion.easing-role.*` role, or it fails as RECIPE EXIT OFF-PRESET. Every `motion.preset.<name>.exit` a recipe binds must also appear as `motion.preset.<name>.exit.duration-reduced` in its **Reduced:** form, or it fails as RECIPE REDUCED OFF-PRESET. The set of presets with an exit half is read from each brand's emission, not from the skill. A floor of 5 rows (Dialog's backdrop and content, toast, banner, badge) keeps a parse that stopped reaching the tables from passing. Its limit: a row's exit is read only against the same row's entrance.

Before the fix, the arm failed on `main` by name: `RECIPE EXIT OFF-PRESET: the "Badge" recipe's Count or dot exit names motion.duration.fast and motion.easing-role.exit`.
