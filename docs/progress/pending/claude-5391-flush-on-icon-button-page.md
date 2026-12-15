## (2026-12-14) — Flush Icon Button moves to the Icon button page (#5391)

The owner decided on 2026-12-14 that Flush Icon Button belongs on the Icon button page. Finding it under Subcomponents surprised them. Its three sets (`flush-icon-button`, `-destructive`, `-neutral`) now follow Icon Button's three on `↳ Icon button`, in the leaf's build order. The separate page is gone from the taxonomy, and the def stays its own component (Q283.3 A).

### Existing files

`FORMER_PAGES` gains `Flush Icon Button`, so Update and Set up file move the three sets, with their own labels and usage panel, through `page-moves.ts` (#2989). The nodes move and keep every id.

**The trap the move had.** In a real file, every component page carries the page header a build placed. `relocateSets` reported a former page only when it held nothing, so a page left holding just its header was never named. That applied to this page and to Breadcrumb Item, Code Cell and Image Placeholder before it. The owner chose (on #5391) to count a page that holds only its own untagged page header as empty. The header stays, the page is never deleted, and the existing wording names it: "Flush Icon Button is now empty, safe to delete." A designer's node, or a block header tagged for another def, still keeps the page off the list. Brand marks is now named by both the set move and its header's move, so both report sites dedupe (`update-apply.ts`, and Set up file in `main.ts`).

Clean up (prune) has no page arm. The plugin never deletes a page (#2989), so an emptied page is reported and left for the owner.

### Studio

The flush sets sit in Icon button's family row under Other components. They are alphabetical by component name, as every family's sets are (note 2), so in the list they read before IconButton. On the canvas they follow it.

### The usage panel and Related lists

Icon button's page has one usage panel, led by `icon-button` (#2927). It now merges the flush three's Do and Don't lines: 5 Do and 6 Don't, of which it shows 4 each with its count line. The cutoff hides two flush-only Don'ts, "Add a fill or a wash to the flush shape on hover or press…" and "Use it on its own in a toolbar…". It also hides a reworded copy of the destructive-confirm Do. Related lists name a member by its family (#2970 Q5 A), so Dialog's close now reads "Built from: Icon button". Both are the family rule applied as it stands, and both are held for the owner in the PR.

### Gates

`test-file-setup.ts` section 9 types the placement from the decision. Reverting to the old leaf fails twelve arms by name, from `flush/page (#5391)` to `flush/due`. Dropping the header-only rule fails `flush/emptied (#5391)`. Dropping the dedupe fails `blocks/page kept` and `blocks/verdict` in `test-update-apply.ts`. `lint-figma-destination` checks token collections, not pages, so it is unchanged. `test-canvas-furniture.ts` runs one page fewer in its clearance loop, so its floor in `apps/plugin/suites.json` drops from 742 to 741.
