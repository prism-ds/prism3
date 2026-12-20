## (2026-12-18) — Clean up offers a former component page a move left empty, only when truly empty (#5392)

### What changed

- Owner decision (2026-12-17, on #5392): Clean up lists an emptied former component page as removable, and only while it is truly empty. Before this, Update file and Set up file named such a page as "safe to delete", and nothing in the plugin could act on it.
- A page is offered only if both of these hold:
  - its name is one `FORMER_PAGES` lists (Breadcrumb Item, Code Cell, Brand marks, Image Placeholder, Flush Icon Button);
  - nothing is on it, or only the untagged page header a build placed there (#5391), the same test `relocateSets` already uses for "empty".
- A page of any other name, a divider, or a former page holding anything else (a designer's frame, a tagged block header, a set not yet moved) is never offered.
- `emptyFormerPages` (`apps/plugin/src/page-moves.ts`) reads the list. The prune puts it in its preview's `groups.pages`, its summary, its count and its hash, and gives it to the agent link's data as `emptyPages`.
- On confirm, `removeEmptyFormerPages` runs last, after the named version is saved:
  - It tests each page again, itself, and removes it only while it is still an empty former page, so a page something was placed on since the check stays.
  - Figma lets two pages share a name, so an offered name never removes a page by it that holds work or is a divider (review, must-fix 1). A name is offered once however many empty pages carry it; a hold holds them all.
  - The page open in Figma stays and is named, because Figma can't remove the current page (the precedent is `runCleanupPage` in `mcp-steps.ts`).
  - Each removal is tried on its own.
- Studio's Clean up draws a Pages group, last. It has one row per page, named as the file's page list shows it, and each row can be held like any other.
- New strings, all `DRAFT (#5392)`:
  - the group name "Pages";
  - the row's line and word;
  - the note under the group;
  - the preview's, the removal's and the open page's sentences.

### Decisions left to the owner

The two details the decision left open are listed as readings on the PR, with reading A being what's built:
- A page holding only its own header counts as empty, and the header goes with the page.
- The confirm is Clean up's own: the row is listed, checked like every other row, and removed by Remove. A named version is saved first.

### How it is held

- `apps/plugin/test-file-setup.ts` `#5392 pages/…` covers what is offered: nothing before the move; the header-only page after it; never another name or a divider; and never a page with a designer's note.
  - It also covers the removal: a held page stays, the open page stays, a page filled since the check stays, a removal that throws doesn't stop the rest, only the empty pages by a shared name go (`pages/same name`), and a page with no `remove` is reported, never counted removed.
  - It also covers the copy.
- `apps/plugin/test-prune-main.ts` `#5392 main/…` runs the same through the real `main.ts`:
  - the preview's pages and sentence;
  - the hash moving with the pages;
  - a confirm that holds one page;
  - the open page staying, with its sentence.
- `apps/studio/test-update-file.ts` `#5392 …` covers the rows, the held page sent to the prune by its full name, and the boundary parser.

### Trap for whoever re-verifies

The page shim in `test-file-setup.ts` keeps a page's nodes in `_kids`, and only `pageOf` gives a page Figma's `children`. A page made with a bare `createPage()` reads as empty however many nodes it holds, so an arm built on one passes for the wrong reason.
