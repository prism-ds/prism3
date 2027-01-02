# Build style guides

<!-- DRAFT for owner review: only what was added or changed after 2026-12-31 (#2637, lane 4; corrected to Documentation and Update file for #3264). -->

Style guides are sheets that show the file's own variables, text styles, effect styles, gradient styles, grid styles and animation styles. Each group of tokens is a table, drawn as a section of its sheet. A rerun updates each one in place. <!-- src: apps/studio/src/shell/documentation.ts@"guides: 'The file’s colors"#28b97ba9 -->
They are in the Figma plugin only. You choose what to draw in the **Docs** area, and **Update file** draws it. <!-- src: apps/studio/src/state/update-file.ts@"guides: 'Style guides".."go: 'Update file'," --> <!-- src: apps/studio/src/shell/pages.ts@"{ id: 'documentation" -->

Because the tables read the file rather than Studio, they show what the file holds right now, including anything you edited by hand. <!-- src: apps/plugin/src/style-guide.ts@"/**\n * THE STYLE-GUIDE GENERATOR (#259, phases 1–2: COLOR; DIMENSION, FONT VARIABLES, TEXT STYLES) — a table per token".."import { contrast, composite"#03df865a -->

## Before you draw

The tables need the pages that [setup](file-setup.md) adds. The first run that draws a table also builds the parts the sheets are made from. On a file that isn't set up, Docs says "This file isn't set up yet. The first Update file sets it up." <!-- src: apps/studio/src/shell/documentation.ts@"notSetUp: 'This file" -->

Write the theme first if you want the color sheets to show contrast. They read it from the brand saved in the file; without one, each contrast reads "—". <!-- src: apps/plugin/src/style-guide-sheet.ts@"export const contrastLine"#606ddd46 -->

## Choose what to draw

In a file with no docs yet, Docs offers **Add recommended docs**: every style guide, usage for every component, and a cover, with specs left off. It makes those choices and draws nothing until you choose Update file. <!-- src: apps/studio/src/shell/documentation.ts@"offer: 'Add recommended docs'," -->

1. Open **Docs** in the rail. Its first row is **Style guides**, which says what this file holds: how many sheets are up to date, out of date, to draw or left out. <!-- src: apps/studio/src/shell/pages.ts@"{ id: 'documentation" --> <!-- src: apps/studio/src/state/docs-page.ts@"export const docsLines" -->
2. Choose what this file keeps. <!-- src: apps/studio/src/shell/documentation.ts@"choice: { none: 'None', all: 'All', chosen: 'Chosen' }"#a5649dfd -->
   - **None**: Update file draws no sheets. Sheets already drawn stay until you remove them in the Updates drawer's **Clean up** tab.
   - **All**: Update file keeps every sheet, and draws new ones as tokens are added.
   - **Chosen**: Update file keeps the sheets you tick. Choose **Change** to open the list, and search it by name. <!-- src: apps/studio/src/shell/documentation.ts@"change: 'Change'," --> The list is remembered while another choice is on.
3. Choose **Options** to set how the sheets are drawn, below. Changing one asks for the sheets already drawn again, so the next Update file draws them with it. <!-- src: apps/studio/src/shell/documentation.ts@"options: 'Options'," -->

Docs saves each change in the file, and draws nothing until you ask it to. A kept table that someone deletes is drawn again by the next Update file. <!-- src: apps/studio/src/state/style-guides.ts@"export const guidesMissingOf".."export const guidesRunOf"#7825e9d4 --> A file set up by an older version starts with the tables it holds as its chosen ones. <!-- src: apps/studio/src/state/style-guides.ts@"export const guidesChoiceOf"#0af55161 -->

## Draw the tables

From Docs, choose **Update file** at the foot of the page. It draws what Docs says is to draw or out of date, and nothing else: not the theme, and not the components. The Updates drawer opens on the run. <!-- src: apps/studio/src/state/docs-page.ts@"  go: 'Update file'," -->

Or draw them with the rest of an update:

1. Choose **Updates** in the top bar.
2. Make sure **Style guides** is checked, under **Docs**: "Drawn with the settings in Docs. A rerun updates each one in place." <!-- src: apps/studio/src/state/update-file.ts@"guides: 'Style guides".."guidesSub: 'Drawn with" --> The row is listed, in the Queue, while there are tables to draw, a table the file keeps is missing, or a table the file holds no longer matches its tokens, such as after a theme change or a renamed variable. Otherwise it isn't listed, so a first run with nothing chosen draws no tables. <!-- src: apps/studio/src/state/style-guides.ts@"export const guidesQueuedOf".."export const guidesDrawOptions"#76f03f18 --> <!-- src: apps/studio/src/state/update-scope.ts@"export const guidesTickedOf"#4c496a7e --> Under it, the row says how many tables the run will draw, such as "2 tables". <!-- src: apps/studio/src/state/update-file.ts@"guidesCount: (n: number" -->
3. Choose **Update file** at the drawer's foot.
   A table it draws leaves the Queue, and the file goes on keeping it. <!-- src: apps/studio/src/state/style-guides.ts@"export const addedAfter"#012123d6 -->

The drawer's receipt says "Style guides drawn" when the run ends, and History lists each table. If the run went wrong, History's **Update again** opens the Updates drawer again. <!-- src: apps/studio/src/state/status-strip.ts@"done: { setup: 'File".."updated: (n: number)" --> <!-- src: apps/studio/src/shell/activity.ts@"update: 'Update again" -->

![Docs in a file with no docs: the Add recommended docs card, then the Style guides row with its state, its choice and Options.](img/style-guides-light.png)

## What you get

Each sheet is on the brand's own page color, and the sheets sit side by side on their page. The Overview is 2200px wide, and the others 1720px. <!-- src: packages/engine/style-guide-groups.ts@"export const STYLE_GUIDE_GROUPS".."];"#60d23a3f -->

| Page | Sheets |
|---|---|
| `↳ Primitive tokens` | Palettes, Dimensions, Fonts |
| `↳ Semantic tokens` | Overview, Color, Interactive color, Inverse color, Overlays, Modes, Type, Space and size, Shape and depth, Motion |
| `↳ Grids & layouts` | Grids and layouts |

**Overview** comes first and shows the brand at a glance, with no variable names or contrast figures: a card in use on a page and on an inverse surface, each color family from light to dark, the main type, space, corners, shadows, and how long movement lasts. Where the file has Prism3's button, badge and divider, the card uses them. You can choose or leave out each of its sections, and in a file whose choice is all style guides, **Update file** lists it to draw. <!-- src: packages/engine/style-guide-groups.ts@"id: 'overview', tier: 'semantic', title: 'Overview'" --> <!-- src: apps/studio/src/state/update-file.ts@"go: 'Update file'," -->

Under each other sheet's header are two short notes, **How to choose** and **Watch for**, about what is on that sheet. <!-- src: apps/plugin/src/style-guide-sheet.ts@"[['How to choose', choose]" --> A card called "How to read these" comes first on `↳ Semantic tokens`. It explains the names, swatches and contrast lines once, for every sheet. <!-- src: apps/plugin/src/style-guide-sheet.ts@"['How to read these', 'Every swatch" -->

- The color sheets have a row for each role: its short name, then its value in Light and in Dark, with a swatch, the palette step it comes from, and its contrast, such as "6.79:1, needs 4.5". <!-- src: apps/plugin/src/style-guide-sheet.ts@"export const contrastLine" --> Overlays holds the scrim and veil.
- Modes shows every color role in every mode, such as high contrast. With more than one brand, the roles that change with the brand come first, with each brand's modes side by side. A file with Light and Dark alone, and one brand, doesn't need this sheet and doesn't get it. <!-- src: apps/plugin/src/style-guide.ts@"const planModes = (".."return [];"#6bb779e8 -->
- Palettes shows each palette as a line of swatches in the order of its steps.
- Type shows each text style in its own font, with its size and line height. In a file with Arabic, the Arabic sits in the same row. <!-- src: apps/plugin/src/style-guide-sheet.ts@"const ledeOf".."};"#d7301cad -->
- Space and size draws bars at four times their size, so small steps can be told apart. A long set of steps is drawn at a smaller scale. The line under each title says which.
- Shape and depth, Motion, and Grids and layouts show each corner, line, shadow, animation and grid on a stage, with its name and value under it.

Samples are bound to the brand's variables and styles, so a new brand repaints the sheets without a rerun. A rerun refreshes the values.

Words you change on a title, on a sheet's notes or on the card stay there through every rerun. If you delete the card, it stays deleted.

Rows are drawn again each time, and keep the notes and links people put on them: annotations, web links on a row's text, prototype links, and links added in Dev Mode. Each one follows its token, so it stays with the row when the row moves. If the token, mode or brand it was on is gone, the run's result names the note or link it couldn't keep. <!-- src: apps/plugin/src/style-guide-notes.ts@"export const writeCarried".."return lost;"#e1deece4 --> A lock or a color you put on a row isn't kept.

Words you type on a row stay with the section they're on, and so does a layer you add among the rows or in a sample. The next run that draws that section moves the one you changed, whole, into a frame called "Earlier docs" at the bottom of the page, with "(edited)" after its name, and draws a new one in its place. A section an earlier version drew is kept the same way, with "(kept)" after its name, where Prism3 can't tell whether anybody typed on it. The run's result names each one. <!-- src: apps/plugin/src/shown-words.ts@"export const ASIDE" --> Copy out what you need, then remove it in the Updates drawer's **Clean up** tab.

If your file has tables drawn by an earlier version, nothing changes until you run **Update file**, which lists them as ready to draw again. <!-- src: apps/studio/src/state/update-file.ts@"go: 'Update file'," --> The run draws the sheets where the tables were and removes each table nobody changed. A table someone edited, moved or renamed rows in is kept whole in a frame called "Earlier docs", at the bottom of the page. <!-- src: packages/engine/style-guide-groups.ts@"title: 'Earlier docs'" --> The Updates drawer's **Clean up** tab then offers to remove it. <!-- src: apps/studio/src/state/update-file.ts@"tabClean: 'Clean up'" --> If the run stops partway, the tables it didn't reach stay, and the next one finishes.

If your file has sheets with a column of text at their left, the next **Update file** lists some of their sections as ready to draw again. <!-- src: apps/studio/src/state/update-file.ts@"go: 'Update file'," --> That run replaces the column with the two notes on every sheet of the page. Anything you wrote, changed or added in the column is kept under the notes, and the result names the sheet. A section you changed by hand isn't drawn again. If every section on a page was changed by hand, its sheets keep the column until one is drawn again. If the run stops partway, the next one finishes.

## Options

Under **Options** on the Style guides row in Docs. Change one, and the sheets already drawn are drawn again with it on the next **Update file**.

| Option | What it does | Shown when the file keeps |
|---|---|---|
| **Aliases** | Names the token each value comes from. | Colors, gradients, font variables or grids |
| **REM** | Shows each length in REM too, at a 16px base. | Lengths or grids |
| **Color value** | **Hex**, **RGB-A**, **HSL** or **HSB**. | Colors, gradients or effects |
| **Color sample** | How each swatch is drawn: from each token's role, as a generic sample, or as text, border, icon or transparency. | Colors |
| **Font sample** | Which property a font variable's sample is bound to. By default, the one it is for. | Font variables |

<!-- src: apps/studio/src/shell/style-guides.ts@"const from = [".."lever('Font sample" -->

## Where the tables go

Primitive collections, such as the palette ramps, go on `↳ Primitive tokens`. Semantic ones, such as color roles, space and radius, go on `↳ Semantic tokens`. Grid styles go on `↳ Grids & layouts`. If the page is missing, the table is skipped and the result says so, and the plugin never creates the page itself. <!-- src: apps/plugin/src/style-guide.ts@"export const PRIMITIVE_PAGE".."export const GRIDS_PAGE" --> <!-- src: apps/plugin/src/file-taxonomy.ts@"{ page: 'Primitive tokens', defs".."{ page: 'Grids & layouts" -->

## Running it again

A rerun finds each table it drew before and updates it in place, reporting tokens added, removed and changed. <!-- src: apps/plugin/src/style-guide.ts@"*   4. RERUN updates".."*      added, removed"#b3321de3 -->
A table whose group is gone is deleted only if the plugin drew it and nobody has changed it since. A table someone edited, moved or copied is left in place and reported. <!-- src: apps/plugin/src/style-guide.ts@"*   5. A SUPERSEDED ".."*      it and nothing"#6e73227e -->
A run limited to chosen tables never deletes another table. <!-- src: tools/figma-mcp/README.md@"is reported in `result.verdict.summary`".."table as stale; run "#f8c24fdb -->

Tables for groups Prism3 no longer draws are offered for removal in the Updates drawer's **Clean up** tab. <!-- src: apps/studio/src/state/update-file.ts@"tabClean: 'Clean up'" --> See [Update a Figma file](update-a-file-safely.md#remove-what-the-brand-no-longer-uses). When Docs keeps no style guides, every table is listed. <!-- src: apps/plugin/src/style-guide.ts@"export const offTables".."return out;"#33572a0d --> One someone edited, annotated, moved or copied starts unchecked, as **Edited**, and stays unless you check it. <!-- src: apps/studio/src/state/update-file.ts@"cleanWhy: { edited".."cleanTableEdited: 'Edited" --> Prism3 can't read comments, so a table with only a comment on it isn't told apart: check for those yourself first.
