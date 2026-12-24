# Build style guides

<!-- DRAFT for owner review (#2637, lane 4; corrected to Documentation and Update file for #3264). -->

Style guides are tables, one for each group of tokens in the file, drawn from the file's own variables, text styles, effect styles, gradient styles, grid styles and animation styles. A rerun updates each table in place. Color roles are drawn on sheets, below, where each table is a section. <!-- src: apps/studio/src/shell/documentation.ts@"guides: 'The file’s colors"#28b97ba9 -->
They are in the Figma plugin only. You choose what to draw in the **Docs** area, and **Update file** draws it. <!-- src: apps/studio/src/state/update-file.ts@"guides: 'Style guides".."go: 'Update file'," --> <!-- src: apps/studio/src/shell/pages.ts@"{ id: 'documentation" -->

Because the tables read the file rather than Studio, they show what the file holds right now, including anything you changed by hand. <!-- src: apps/plugin/src/style-guide.ts@"/**\n * THE STYLE-GUIDE GENERATOR (#259, phases 1–2: COLOR; DIMENSION, FONT VARIABLES, TEXT STYLES) — a table per token".."import { contrast, composite"#e7e5e523 -->

## Before you draw

The tables need the pages that [setup](file-setup.md) adds. The first run that draws a table also builds the cell components the tables are made from. On a file that isn't set up, Docs says "This file isn't set up yet. The first Update file sets it up." <!-- src: apps/studio/src/shell/documentation.ts@"notSetUp: 'This file" -->

Write the theme first if you want the color sheets to show contrast. They read it from the brand saved in the file; without one, each contrast reads "—". <!-- src: apps/plugin/src/style-guide-sheet.ts@"export const contrastLine"#606ddd46 -->

## Choose what to draw

1. Open **Docs** in the rail. Its first row is **Style guides**, which says what this file holds: how many sheets are up to date, out of date, to draw or left out. <!-- src: apps/studio/src/shell/pages.ts@"{ id: 'documentation" --> <!-- src: apps/studio/src/state/docs-page.ts@"export const docsLines" -->
2. Choose what this file keeps. <!-- src: apps/studio/src/shell/documentation.ts@"choice: { none: 'None', all: 'All', chosen: 'Chosen' }"#a5649dfd -->
   - **None**: Update file draws no sheets. Sheets already drawn stay until you remove them in the Updates drawer's **Clean up** tab.
   - **All**: Update file keeps every sheet, and draws new ones as tokens are added.
   - **Chosen**: Update file keeps the sheets you tick. Choose **Change** to open the list, and search it by name. <!-- src: apps/studio/src/shell/documentation.ts@"change: 'Change'," --> The list is remembered while another choice is on.
3. Choose **Options** to set how the sheets are drawn, below. Changing one asks for the sheets already drawn again, so the next Update file draws them with it. <!-- src: apps/studio/src/shell/documentation.ts@"options: 'Options'," -->

Docs saves each change in the file, and draws nothing itself. A kept table that someone deletes is drawn again by the next Update file. <!-- src: apps/studio/src/state/style-guides.ts@"export const guidesMissingOf".."export const guidesRunOf"#7825e9d4 --> A file set up by an older version starts with the tables it holds as its chosen ones. <!-- src: apps/studio/src/state/style-guides.ts@"export const guidesChoiceOf"#0af55161 -->

## Draw the tables

1. Choose **Updates** in the top bar.
2. Check that **Style guides** is in the Queue, under **Docs · added**: "Drawn with the settings in Docs. A rerun updates each table in place." <!-- src: apps/studio/src/state/update-file.ts@"guides: 'Style guides".."guidesSub: 'Drawn with" --> The row is listed, in the Queue, while there are tables to draw, a table the file keeps is missing, or a table the file holds no longer matches its tokens, such as after a theme change or a renamed variable. Otherwise it isn't listed, so a first run with nothing chosen draws no tables. <!-- src: apps/studio/src/state/style-guides.ts@"export const guidesQueuedOf".."export const guidesDrawOptions"#76f03f18 --> <!-- src: apps/studio/src/state/update-scope.ts@"export const guidesTickedOf"#4c496a7e --> Under it, the row says how many tables the run will draw, such as "2 tables". <!-- src: apps/studio/src/state/update-file.ts@"guidesCount: (n: number" -->
3. Choose **Update file** at the drawer's foot.
   A table it draws leaves the Queue, and the file goes on keeping it. <!-- src: apps/studio/src/state/style-guides.ts@"export const addedAfter"#012123d6 -->

The drawer's receipt says "Style guides drawn" when the run ends, and History lists each table. If the run went wrong, History's **Update again** opens the Updates drawer again. <!-- src: apps/studio/src/state/status-strip.ts@"done: { setup: 'File".."updated: (n: number)" --> <!-- src: apps/studio/src/shell/activity.ts@"update: 'Update again" -->

## The color sheets

Color roles are drawn on three sheets, side by side on the Semantic tokens page: "Color", "Interactive color" and "Inverse color". <!-- src: packages/engine/style-guide-groups.ts@"{ id: 'semantic-colors'".."{ id: 'inverse-colors'" --> Each sheet is on the brand's own page color, with a section for each family of roles and a row for each role.

- Each row gives the role's short name, then its value in Light and in Dark: a swatch, the value, the palette step it comes from, and its contrast, such as "6.79:1, needs 4.5". <!-- src: apps/plugin/src/style-guide-sheet.ts@"export const contrastLine" -->
- Swatches and text styles are the brand's. A new brand repaints the sheets without a rerun. A rerun refreshes the values.
- Other modes, such as high contrast, aren't on the sheets. Their values are on each variable. <!-- src: apps/plugin/src/style-guide-sheet.ts@"const columnOf"#9636f79c -->
- Words you change stay. A title or a text you retype on a sheet is kept by every rerun. Rows are drawn again each time.

If your file has the earlier color tables, nothing changes until you run **Update file**, which lists them as ready to draw again. <!-- src: apps/studio/src/state/update-file.ts@"go: 'Update file'," --> The run draws the sheets where the tables were and removes each table nobody changed. A table someone edited, moved or renamed rows in is kept whole in a frame called "Earlier docs", at the bottom of the page. <!-- src: packages/engine/style-guide-groups.ts@"title: 'Earlier docs'" --> The Updates drawer's **Clean up** tab then offers to remove it. <!-- src: apps/studio/src/state/update-file.ts@"tabClean: 'Clean up'" --> If the run stops partway, the tables it didn't reach stay, and the next one finishes.

*[Screenshot placeholder: Docs, with the Style guides row on Chosen and its options open.]*

## Options

| Option | What it does |
|---|---|
| **Table header** | **Dark** or **Light**: the header row's fill. |
| **Aliases** | Shows the variable each value aliases, as a chip beside it. |
| **Description** | Adds each variable's description to its row. |
| **Token names** | **Full path** prints each variable's whole name. **Short** drops the part the table's title already names. |
| **Name cell** | Adds a name you can edit to each row, such as "Text Primary". A rerun keeps your edits. |
| **REM** | Shows each length in REM too, in its own cell, at a 16px base. |
| **Color value** | **Hex**, **RGB-A**, **HSL** or **HSB**. |
| **Color sample** | How each swatch is drawn: from each token's role, as a generic sample, or as text, border, icon or transparency. |
| **Dimension display** | **Filled bar** or **Bracket**, drawn at the value. |
| **Font sample** | What each font variable's sample shows: family, size, weight, letter spacing or line height. |
| **Paragraph spacing**, **Text decoration** | Extra columns for text styles. |

<!-- src: apps/studio/src/shell/style-guides.ts@"body.append(grp('sg-group-all".."lever('Text decoration" -->
On the color sheets, **Aliases**, **Color value** and **Color sample** apply. The other options are for tables.
Options appear only for the kinds this file keeps. <!-- src: apps/studio/src/state/style-guides.ts@"/** The kinds a selection".."export const hasLengths"#865e16a3 -->

## Where the tables go

Primitive collections, such as the palette ramps, go on `↳ Primitive tokens`. Semantic ones, such as color roles, space and radius, go on `↳ Semantic tokens`. Grid styles go on `↳ Grids & layouts`. If the page is missing, the table is skipped and the result says so, and the plugin never creates the page itself. <!-- src: apps/plugin/src/style-guide.ts@"export const PRIMITIVE_PAGE".."export const GRIDS_PAGE" --> <!-- src: apps/plugin/src/file-taxonomy.ts@"{ page: 'Primitive tokens', defs".."{ page: 'Grids & layouts" -->

In a table, each mode gets its own column, side by side, and each swatch stays bound to its variable, so it updates with the file. <!-- src: apps/plugin/src/style-guide.ts@"*   2. MODES SIDE BY".."*      the value text"#2befb111 -->

## Running it again

A rerun finds each table it drew before and updates it in place, reporting tokens added, removed and changed. <!-- src: apps/plugin/src/style-guide.ts@"*   5. RERUN updates".."*      added, removed"#f5fe555c -->
A table whose group is gone is deleted only if the plugin drew it and nobody has changed it since. A table someone edited, moved or copied is left in place and reported. <!-- src: apps/plugin/src/style-guide.ts@"*   6. A SUPERSEDED ".."*      it and nothing"#bc3b7afd -->
A run limited to chosen tables never deletes another table. <!-- src: tools/figma-mcp/README.md@"is reported in `result.verdict.summary`".."table as stale; run "#f8c24fdb -->

Tables for groups Prism3 no longer draws are offered for removal in the Updates drawer's **Clean up** tab. <!-- src: apps/studio/src/state/update-file.ts@"tabClean: 'Clean up'" --> See [Update a Figma file](update-a-file-safely.md#remove-what-the-brand-no-longer-uses). When Docs keeps no style guides, so is every table nobody has changed. A table someone edited, moved or copied, or one with a Name column they changed, stays. So does a table with a Name column that an older version drew, since Prism3 can’t tell. <!-- src: apps/plugin/src/style-guide.ts@"export const untouchedTables".."return out;"#01e0aa70 -->
