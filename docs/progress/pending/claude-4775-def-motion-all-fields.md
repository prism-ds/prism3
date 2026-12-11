## (2026-12-02) — The motion gate resolves motion.* names in every shipped def field (#4775)

#4772 resolved the `motion.*` names in a def's motion prose (`motion.enter`, `motion.exit`, `motion.reduceMotion` and
the code-only notes that name motion). Names a def cites in other shipped fields went unchecked. The tooltip's `delay`
and `closeDelay` prop descriptions cite `motion.delay.show` and `motion.delay.hide`, and the image's
`docs.implementation[5]` cites `motion.duration.fast`. A typo in any of them passed every gate and shipped into
`out/components/<id>.md` and `components.ai.json` (found in the #4772 review). Code-only notes that cite a token as
`var(--motion-…)` were read, but `PATH` does not match that spelling.

### The change

- **Every shipped prose field.** Half 5 of `lint-motion-literals.ts` now reads each entry of `SHIPPED_FIELDS`, a list
  typed by hand from the two emitters: `projectDef` (`components.ai.json`) and the doc section model (the `.md` page).
  It covers `summary`, `description`, prop types, defaults and descriptions, `accessibility.*`, `content.*`, `docs.*`,
  the prose fields of `ai.*`, the motion prose, `composition.replacesPatterns` and the `.md` page's anatomy captions.
  The code-only notes that name motion stay in scope. `notes.*` does not ship and is not read. A finding names the
  concrete field, for example `DEF UNRESOLVED PATH (props[5].description): def:tooltip`.
- **The `var(--motion-…)` spelling.** A custom property resolves when some path in the brand's emitted set, with each
  dot turned into a hyphen, spells it. That is how the emitted CSS names a token, behind the brand prefix
  (`--pds3-motion-duration-fast`).
- **Field names are not tokens.** `PATH` no longer stops partway through a name, so `motion.reduceMotion` is no longer
  read as `motion.reduce`. The def's own field names (`motion.enter`, `motion.exit`, `motion.reduceMotion`,
  `motion.patterns`) are typed in `DEF_FIELD_NAMES` and skipped. If a brand ever emits one of them as a token, the
  gate fails as `FIELD NAME IS A TOKEN`, so the skip cannot hide a real name. A fixture holds each of these.
- **Independent of its subject (docs/34).** The token set is still the emission, each brand's committed
  `out/<brand>.tokens.json`.
  - **COVERAGE** reads the committed `components.ai.json` and requires every string field it ships to be in
    `SHIPPED_FIELDS` or in `NOT_PROSE`. `NOT_PROSE` is the typed list of ids, names and enums, each with its reason.
    So a field the emitter starts to ship fails by name, and so does one dropped from the list.
  - **REPRESENTED** requires each `SHIPPED_FIELDS` entry to be read in at least one def.
  - **The floor** on names read rises from 150 to a typed 200. The count today is 240 names in 44 defs: 213 in the
    motion prose, 3 in props and docs, and 24 spelled `var(--motion-…)`.
- **Nothing was broken.** All 240 names resolve in all 5 brands, so no def changes and no artifact moves. The skill's
  own count stays at 118. No engine change note is owed.

### Mutations (each committed `wip:` first, restored with `git reset --hard`)

1. The tooltip's `delay` description misspelled `motion.delay.shwo` →
   `DEF UNRESOLVED PATH (props[5].description): def:tooltip "motion.delay.shwo (missing in 5 of 5 brands)"`.
2. The spinner's `var(--motion-duration-spin)` misspelled `…-sipn` →
   `DEF UNRESOLVED PATH (code-only note 1): def:spinner "--motion-duration-sipn (missing in 5 of 5 brands)"`.
3. `props[].description` dropped from `SHIPPED_FIELDS` →
   `COVERAGE: components.ai.json ships props[].description (in 74 defs), which SHIPPED_FIELDS does not scan and NOT_PROSE does not exclude`,
   plus two self-check failures. Dropping `docs.implementation[]` fails the same way (`in 40 defs`).
4. The image's `docs.implementation[5]` misspelled `motion.duration.fats` →
   `DEF UNRESOLVED PATH (docs.implementation[5]): def:image`.
5. `PATH`'s end-of-name lookahead removed → `SELF-CHECK: a def field name is read as a token path` (`motion.reduce`).
   Emptying `DEF_FIELD_NAMES` fails the same self-check on `motion.enter`, `motion.exit` and `motion.patterns`.
6. The `*` key walk broken → `SELF-CHECK: fieldTexts no longer walks a * key` and
   `REPRESENTED: half 5 read no text at anatomy.parts.*.note in any of 74 defs`.
7. Control: a typo in the icon-button's `notes.unverified` passes, because `notes.*` does not ship.

### Limits

- A name is checked for existence, not for its job. That is the header's standing limit.
- The `.md`-only anatomy captions are held by the typed list and REPRESENTED alone, because `components.ai.json` does
  not carry them and COVERAGE cannot see them. A new `.md`-only field would need adding by hand.
- A `var(--motion-…)` that spells two paths the same way after hyphenation resolves if either exists. The emitted CSS
  has the same collision, so the gate is no looser than the property it checks.
