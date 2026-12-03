## (2026-11-29) — A gate holds the reference trees together: parse, aliases, and the variableId linkage (#4703)

`CLAUDE.md` lists the validations for the hand-built trees under `reference/`, and until now nothing ran them. Each
rename phase of #4645 proved them with a scratch script that was never committed, and reviewing #4702 a committed
mutation (one DTCG `variableId`, one raw-figma `alias.name`) passed every gate.

### What landed

- **`packages/engine/lint-reference-trees.ts`** reads the JSON under `reference/` with `fs` and nothing from the
  engine (docs/34 shape 2). Brands are discovered, one per directory under `reference/`, so #4702's re-root needs no
  edit here; the gate passes on `main` and on #4702's head. It fails by name on: `PARSE`, `NOT JSON`, `SHAPE`,
  `RAW ID` (one id, two names), `RAW NAME DUP` (one name, two variables in one collection and mode), `RAW ALIAS ID`, `RAW ALIAS NAME`, `DTCG ALIAS`, `VARIABLEID`, `VARIABLEID DUP`,
  `VARIABLEID NAME`, `VARIABLEID MISSING`, `COMPOSITE PARTS`, `RAW ORPHAN`, `ALIAS AGREE` and `UNREPRESENTED`.
- **Wired** into `verify.ts`, `ci.yml`, `CONTRIBUTING.md` §3, the PR template and the `CLAUDE.md` engine gate list.

### Two checks beyond the issue's list, and why

- **`VARIABLEID NAME`.** A `variableId` moved onto another real variable still exists in raw-figma, so the issue's
  "exists and is unique" passes it whenever the target id is otherwise unused (docs/34 shape 5). The gate compares the
  token's path with the raw variable's name, segment by segment, case-folded, numeric segments by value, with or
  without the wrapper key. Measured: every one of the 2,321 linked tokens across both brands matches.
- **`ALIAS AGREE`.** "Change a value in both" had no check: a DTCG alias retargeted to another real token resolves.
  For each variable in each mode (raw `$mode` against the DTCG file's `$extensions.figma.mode`), the DTCG alias and
  the raw-figma alias must name the same target. Measured: all 2,321 pairs agree today.

### Alias scope, measured before choosing it

A mode file resolves against its mode plus `shared/`. A `shared/` file resolves against `shared/` plus each mode in
turn: both brands' shared typography aliases font sizes or families that only the mode files define, so "shared
resolves in shared" would have failed 325 aliases that are correct, and "resolve anywhere in the brand" would pass an
alias only one mode can satisfy.

### Both directions of the linkage, by structure

Review found that checking DTCG → raw-figma alone let the most basic break pass: deleting a token's `variableId`, or
the linked token itself. The reverse is now asserted by the shape of the files, with no list of exceptions:

- **`VARIABLEID MISSING`.** A token with no `variableId` must carry a `styleId` (a text or effect style: 115 in
  Prism2, 29 in `ref-legacy`) or be a composite, a token whose path is the parent of at least one raw-figma
  variable's name and at which no token, in any mode, carries a `variableId` (Prism2's 15
  `motion.transition.<name>` tokens across its three mode files). Without that last condition, a token that lost its
  id in one mode plus a stray raw variable under its name hid each other: each error made the other look like a
  composite and its part.
- **`COMPOSITE PARTS`.** Which parts a composite has is structure the files already carry: its `$value` keys
  (`duration`, `delay`, `timingFunction`) must be exactly the last name segments of its part variables in the same
  mode, both ways. Deleting one part variable fails by name instead of passing while another part remains.
- **`RAW NAME DUP`.** Within one collection and one mode (raw `$collection` + `$mode`, gathered across all of a
  brand's raw files), a name held by more than one variable fails; Figma does not allow it. Names are compared by the
  same `norm` the parts use (by segment, case-folded, numeric segments by value), so `…/delay` and `…/Delay`, or `01`
  and `1`, are one name held twice. Without it, `COMPOSITE PARTS` collected part names into a set, so a second raw
  variable named after an existing part, or a part renamed onto a sibling's name, collapsed into one part and passed.
  Measured: no collection in either brand holds a duplicate name today.
- **`COMPOSITE PARTS` counts, too.** It also counts the raw variables behind each part key and fails a key held by
  more than one. The two arms key a part the same way, so each catches a collapse on its own, and the count also
  catches the one `RAW NAME DUP` can't: the same name in two collections of one mode.
- **`RAW ORPHAN`.** Every raw-figma variable is named by some token's `variableId`, or is a part of such a
  composite: its name minus the last segment is the composite's path (Prism2's 15 transition part variables).

### What it doesn't check

Values (`ref-legacy-regression.ts` holds the ones the engine reproduces), and a composite part's value or alias
against the composite's matching `$value` key, since parts are not linked by id: swapped part names, or a part
aliasing a different duration, pass. Filed as #4725. Which parts exist is checked.

### Mutations, each failing by name

Break a DTCG alias (`DTCG ALIAS`, `ALIAS AGREE`); change a raw-figma alias id (`RAW ALIAS ID`); change a raw-figma
alias name (`RAW ALIAS NAME`); change a `variableId` to one that doesn't exist (`VARIABLEID`) and to a real one used
elsewhere (`VARIABLEID DUP`, `VARIABLEID NAME`); retarget a DTCG alias to another real token (`ALIAS AGREE` alone);
drop a brand from the walk (`UNREPRESENTED`, against `git ls-files reference/`); rename a brand's `raw-figma/` folder
(`UNREPRESENTED`); delete one token's `variableId` (`VARIABLEID MISSING`, `RAW ORPHAN`); delete a linked DTCG token
(`RAW ORPHAN`); delete one token's `variableId` in one mode and add a raw variable under its name
(`VARIABLEID MISSING`, `RAW ORPHAN`); delete one composite part variable from every mode (`COMPOSITE PARTS`), or
from one mode only (`COMPOSITE PARTS`, that mode); add a second raw `…/transition/enter/delay` with a new id in
each mode (`RAW NAME DUP` ×3, `COMPOSITE PARTS` ×3); rename raw `…/transition/enter/delay` to `…/transition/exit/delay` and drop `delay`
from `enter.$value` (`RAW NAME DUP` ×3, `COMPOSITE PARTS` ×3). Second review: a case-only second
`…/enter/Delay` in one mode (`RAW NAME DUP`, `COMPOSITE PARTS`); rename to `…/exit/Delay` and drop `delay` from
`enter.$value` (`RAW NAME DUP` ×3, `COMPOSITE PARTS` ×3); the duplicate in a second file with the same `$collection`
and `$mode` (`RAW NAME DUP` ×3, `COMPOSITE PARTS` ×3); parts `…/enter/01` and `…/enter/1` with `1` added to
`enter.$value` (`RAW NAME DUP`, `COMPOSITE PARTS`). With either arm switched off, the other still fails each one.
