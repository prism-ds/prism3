## (2026-12-05) — Update file draws Popover's and Menu's usage panels (#4928)

On the owner's Mac (JOB 129, and again in JOB 132 on main plus #4895), a duplicate of the template listed usage panels for Popover and Menu in Update file. The run drew neither, and its only panel line was `veil: … 1 usage panel drawn`.

### The cause

It was not the #4835 panel-ownership path. `panelFamily` and `leadsPanel` are right: Popover leads a family of one, Menu leads Menu item, Menu group and Menu, and Veil leads its own. Nothing writes a Popover or Menu panel row against Veil.

The cause is older. Update file reached a usage panel only through a set's canvas furniture:

- **The check** (`update-plan.ts`) read a set's panel inside `if (… && hasFurniture(t.def))`.
- **The apply** (`furnishUpdate`, `canvas-furniture.ts`) skipped every set with `!hasFurniture(o.def)` before it drew the labels and then the panel.

Popover and Menu are sets of one member. Since #4008 and #4007 they have no canvas furniture: there is no grid to label, so they are not in `CANVAS_FURNITURE`. `doc-panel.ts` says they keep their panel all the same. So the census (`panel-census.ts`, which asks only `leadsPanel`) listed both panels, the check read both sets as up to date, and the apply never reached them.

Veil's line was Veil's own panel, redrawn for Veil's own reason. On the Mac, Veil was due for its settings (#4895 changed its description). Nothing was credited to the wrong set.

### The fix

- **The check** reads the panel for every target that carries one (`t.doc`, a lead while panels are added), and the labels only for a set that has furniture. A set with no furniture starts from an empty `FurnitureDue`, so its only work can be its panel.
- **The apply** draws the panel on its own for a set with no furniture, when the run draws panels. It folds the panel into a bare furniture outcome, so the run's lines and the template notes read it as they read any other set's panel.

No executor file moved (`lint-executor-revision` holds at 77), so the executor revision and the reach file are unchanged.

### The test

`test-update-doc-block.ts` gets arm 7, through the real `main.ts` under the strict host. The file has Badge (which builds `_Doc-block`), Popover, Menu and Veil, with usage panels added. After the builds, Veil has its panel and Popover and Menu have none, and the census lists those two, as on the Mac. Update file runs over the three. The expected values are typed by hand:

- Popover and Menu read due, not up to date.
- The run's lines are `popover: 1 usage panel drawn.` and `menu: 1 usage panel drawn.`
- Each set has one live panel, tagged with its own set's id and on its own page.
- The next check reads all three up to date, and the census lists nothing.

The run's read searches a page at a time when each page has its own search, so the arm gives these pages one after the builds, as `test-update-kept-main.ts`'s pages have. Without it, the update reads the shim's stand-ins: arm 0b's "host limit". Veil's own state is not asserted, because in this host every set reads due straight after its build, Badge and Tag included.

Mutations, each failing by name:
- The check gated on furniture again (`|| t.doc` dropped) → `#4928 check: …` and `#4928 run: …`. The panels are still drawn under this mutation, because the apply visits every set in the run, up-to-date ones included. So `drawn` does not catch it, and `check` and `run` do.
- The apply's furniture skip restored (`labeled` alone) → `#4928 drawn: …` and `#4928 after: …`. `run` still passes under this one: the run's "1 usage panel drawn" line is read from the check's plan, not from what was drawn. That is a separate defect, filed as #4954.

The floor goes from 97 to 109.

### Left open

A **Build** of Popover or Menu with panels added draws no panel either: `buildOne` (`main.ts`) draws the panel only beside furniture it drew. The census then lists the panel, and Update file now draws it. This is a separate defect, filed as #4953.

The run's per-set furniture line (`furnitureParts(o.furniture, 'drawn', …)`, `update-apply.ts`) reports the check's count as drawn, whether or not the draw happened. The second mutation above shows that. Filed as #4954.
