# Build style guides

<!-- DRAFT for owner review (#2637, lane 4; corrected to Documentation and Update file for #3264). -->

Style guides are sheets that show the file's own variables, text styles, effect styles, gradient styles, grid styles and animation styles. Each group of tokens is a table, drawn as a section of its sheet. A rerun updates each one in place. <!-- src: apps/studio/src/shell/style-guides.ts@"const DOCS_INTRO = '"#dff07d61 --> <!-- src: apps/studio/src/shell/style-guides.ts@"const KIND_LABEL: Record"#1c1d3984 -->
They are in the Figma plugin only. You choose what to draw in the **Docs** area, and **Update file** draws it. <!-- src: apps/studio/src/state/update-file.ts@"guides: 'Style guides".."go: 'Update file'," --> <!-- src: apps/studio/src/shell/pages.ts@"{ id: 'documentation" -->

Because the tables read the file rather than Studio, they show what the file holds right now, including anything you edited by hand. <!-- src: apps/plugin/src/style-guide.ts@"/**\n * THE STYLE-GUIDE GENERATOR (#259, phases 1–2: COLOR; DIMENSION, FONT VARIABLES, TEXT STYLES) — a table per token".."import { contrast, composite"#03df865a -->

## Before you draw

The tables need the pages that [setup](file-setup.md) adds. The first run that draws a table also builds the parts the sheets are made from. On a file that isn't set up, Docs says "This file isn't set up yet. The first Update file sets it up." <!-- src: apps/studio/src/shell/style-guides.ts@"const DOCS_NOT_SET_UP" -->

Write the theme first if you want the color sheets to show contrast. They read it from the brand saved in the file; without one, each contrast reads "—". <!-- src: apps/plugin/src/style-guide-sheet.ts@"export const contrastLine"#606ddd46 -->

## Choose what to draw

First, choose which tables this file keeps.

- **None**: Update file draws no tables. Tables already drawn stay until you remove them in the Updates drawer's **Clean up** tab. <!-- src: apps/studio/src/shell/style-guides.ts@"const CHOICES: readonly".."];" -->
- **All tables**: Update file keeps every table, and draws new ones as tokens are added. <!-- src: apps/studio/src/shell/style-guides.ts@"const CHOICES: readonly".."];" -->
- **Chosen tables**: Update file keeps the tables you add, as below. <!-- src: apps/studio/src/shell/style-guides.ts@"const CHOICES: readonly".."];" --> The list is remembered while another choice is on, until you add tables while this file keeps none, which starts a new list. <!-- src: apps/studio/src/state/style-guides.ts@"export const withChoice".."export const withAdded"#4edeeac7 -->

A kept table that someone deletes is drawn again by the next Update file. <!-- src: apps/studio/src/state/style-guides.ts@"export const guidesMissingOf".."export const guidesRunOf"#7825e9d4 --> A file set up by an older version starts with the tables it holds as its chosen ones. <!-- src: apps/studio/src/state/style-guides.ts@"export const guidesChoiceOf".."export const withChoice"#76b0d966 -->

To choose tables:

1. Open **Docs** in the rail, then the **Style guides** tab. <!-- src: apps/studio/src/shell/pages.ts@"{ id: 'documentation" --> <!-- src: apps/studio/src/shell/pages.ts@"export const DOC_TABS".."] as const;" -->
2. Under **What to draw**, choose a **Collection** (or **Every collection**) and the **Kinds** to include, then tick the groups you want. **Mode**, beside Collection, always reads **Every mode**: each table shows every mode the brand has. One button works on the list in view: it reads **Select all**, or **Deselect all** once anything in view is ticked. <!-- src: apps/studio/src/shell/style-guides.ts@"const h2 = h('h2', 'p3-sg-sec-title', 'What".."btn('p3-btn p3-btn-page" --> What you see is what is drawn: with one collection chosen, only the tables ticked in it are drawn. <!-- src: apps/studio/src/state/style-guides.ts@"/** WHAT YOU SEE IS ".."};"#06623eb5 --> Tables ticked in another collection stay ticked, and **Every collection** draws them again. <!-- src: apps/studio/src/shell/style-guides.ts@"[['', 'Every collection" -->
3. Set the **Options**. <!-- src: apps/studio/src/shell/style-guides.ts@"const h2 = h('h2', 'p3-sg-sec-title', 'Options" --> Docs keeps your choices in the file. <!-- src: apps/studio/src/shell/documentation.ts@"/**\n * Documentation, the plugin rail's third area (#2909 IA v2 phase 1; owner decisions Q667 A, Q2909.21 A, Q2909.23 A, and".."*     settings-only "#c1d00ceb -->
4. Choose the add button, which counts the tables in view, such as "Add 2 tables to file". <!-- src: apps/studio/src/shell/style-guides.ts@"const addLabel = (n".."to file');" --> It adds those tables to the Queue in the Updates drawer, as the Components area adds sets. They take the place of any tables you added before from the collections in view. A table the file already holds is drawn again, with the options as they are when Update file runs. Changing a choice or an option adds nothing by itself. <!-- src: apps/studio/src/state/style-guides.ts@"export const addedWith".."export const guidesQueuedOf"#40490fb3 -->

## Draw the tables

1. Choose **Updates** in the top bar.
2. Make sure **Style guides** is checked, under **Docs**: "Drawn with the settings in Docs. A rerun updates each one in place." <!-- src: apps/studio/src/state/update-file.ts@"guides: 'Style guides".."guidesSub: 'Drawn with" --> The row is listed, in the Queue, while there are tables you added that Update file hasn't drawn since, a table the file keeps is missing, or a table the file holds no longer matches its tokens, such as after a theme change or a renamed variable. Otherwise it isn't listed, so a first run with nothing added draws no tables. <!-- src: apps/studio/src/state/style-guides.ts@"export const guidesQueuedOf".."export const guidesDrawOptions"#76f03f18 --> <!-- src: apps/studio/src/state/update-scope.ts@"export const guidesTickedOf"#4c496a7e --> Under it, the row says how many tables the run will draw, such as "2 tables". <!-- src: apps/studio/src/state/update-file.ts@"guidesCount: (n: number" -->
3. Choose **Update file** at the drawer's foot.
   A table it draws leaves the Queue, and the file goes on keeping it. <!-- src: apps/studio/src/state/style-guides.ts@"export const addedAfter"#012123d6 -->

The drawer's receipt says "Style guides drawn" when the run ends, and History lists each table. If the run went wrong, History's **Update again** opens the Updates drawer again. <!-- src: apps/studio/src/state/status-strip.ts@"done: { setup: 'File".."updated: (n: number)" --> <!-- src: apps/studio/src/shell/activity.ts@"update: 'Update again" -->

![The Style guides tab in Docs, with What to draw on the left and Options on the right.](img/style-guides-light.png)

## What you get

Each sheet is 1720px wide, on the brand's own page color, and the sheets sit side by side on their page. <!-- src: packages/engine/style-guide-groups.ts@"export const STYLE_GUIDE_GROUPS".."];"#a9f0eef3 -->

| Page | Sheets |
|---|---|
| `↳ Primitive tokens` | Palettes, Dimensions, Fonts |
| `↳ Semantic tokens` | Color, Interactive color, Inverse color, Overlays, Modes, Type, Space and size, Shape and depth, Motion |
| `↳ Grids & layouts` | Grids and layouts |

Under each sheet's header are two short notes, **How to choose** and **Watch for**, about what is on that sheet. <!-- src: apps/plugin/src/style-guide-sheet.ts@"[['How to choose', choose]" --> A card called "How to read these" comes first on `↳ Semantic tokens`. It explains the names, swatches and contrast lines once, for every sheet. <!-- src: apps/plugin/src/style-guide-sheet.ts@"['How to read these', 'Every swatch" -->

- The color sheets have a row for each role: its short name, then its value in Light and in Dark, with a swatch, the palette step it comes from, and its contrast, such as "6.79:1, needs 4.5". <!-- src: apps/plugin/src/style-guide-sheet.ts@"export const contrastLine" --> Overlays holds the scrim and veil.
- Modes shows every color role in every mode, such as high contrast. With more than one brand, the roles that change with the brand come first, with each brand's modes side by side. A file with Light and Dark alone, and one brand, doesn't need this sheet and doesn't get it. <!-- src: apps/plugin/src/style-guide.ts@"const planModes = (".."return [];"#6bb779e8 -->
- Palettes shows each palette as a line of swatches in the order of its steps.
- Type shows each text style in its own font, with its size and line height. In a file with Arabic, the Arabic sits in the same row. <!-- src: apps/plugin/src/style-guide-sheet.ts@"const ledeOf".."};"#f3a113cb -->
- Space and size draws bars at four times their size, so small steps can be told apart. A long set of steps is drawn at a smaller scale. The line under each title says which.
- Shape and depth, Motion, and Grids and layouts show each corner, line, shadow, animation and grid on a stage, with its name and value under it.

Samples are bound to the brand's variables and styles, so a new brand repaints the sheets without a rerun. A rerun refreshes the values.

Words you change stay. A title or a note you retype on a sheet is kept by every rerun, and so is a text on the card. If you delete the card, it stays deleted.

Rows are drawn again each time, and keep the notes and links people put on them: annotations, web links on a row's text, prototype links, and links added in Dev Mode. Each one follows its token, so it stays with the row when the row moves. If the token, mode or brand it was on is gone, the run's result names the note or link it couldn't keep. <!-- src: apps/plugin/src/style-guide-notes.ts@"export const writeCarried".."return lost;"#e1deece4 --> A lock, a color or a layer of your own on a row isn't kept.

If your file has tables drawn by an earlier version, nothing changes until you run **Update file**, which lists them as ready to draw again. <!-- src: apps/studio/src/state/update-file.ts@"go: 'Update file'," --> The run draws the sheets where the tables were and removes each table nobody changed. A table someone edited, moved or renamed rows in is kept whole in a frame called "Earlier docs", at the bottom of the page. <!-- src: packages/engine/style-guide-groups.ts@"title: 'Earlier docs'" --> The Updates drawer's **Clean up** tab then offers to remove it. <!-- src: apps/studio/src/state/update-file.ts@"tabClean: 'Clean up'" --> If the run stops partway, the tables it didn't reach stay, and the next one finishes.

If your file has sheets with a column of text at their left, the next **Update file** lists some of their sections as ready to draw again. <!-- src: apps/studio/src/state/update-file.ts@"go: 'Update file'," --> That run replaces the column with the two notes on every sheet of the page. Anything you wrote, changed or added in the column is kept under the notes, and the result names the sheet. A section you changed by hand isn't drawn again. If every section on a page was changed by hand, its sheets keep the column until one is drawn again. If the run stops partway, the next one finishes.

## Options

| Option | What it does |
|---|---|
| **Aliases** | On a color sheet, names the palette step each value comes from. |
| **REM** | Shows each length in REM beside its pixels, at a 16px base. |
| **Color value** | **Hex**, **RGB-A**, **HSL** or **HSB**. |
| **Color sample** | How each swatch is drawn: from each token's role, as a generic sample, or as text, border, icon or transparency. |

<!-- src: apps/studio/src/shell/style-guides.ts@"body.append(grp('sg-group-all".."lever('Text decoration"#2d85d92a -->
The other options in the panel were for the earlier tables. The sheets don't use them.
Options appear only for the kinds you picked. <!-- src: apps/studio/src/state/style-guides.ts@"/** The kinds a selection".."export const hasLengths"#865e16a3 -->

## Where the tables go

Primitive collections, such as the palette ramps, go on `↳ Primitive tokens`. Semantic ones, such as color roles, space and radius, go on `↳ Semantic tokens`. Grid styles go on `↳ Grids & layouts`. If the page is missing, the table is skipped and the result says so, and the plugin never creates the page itself. <!-- src: apps/plugin/src/style-guide.ts@"export const PRIMITIVE_PAGE".."export const GRIDS_PAGE" --> <!-- src: apps/plugin/src/file-taxonomy.ts@"{ page: 'Primitive tokens', defs".."{ page: 'Grids & layouts" -->

## Running it again

A rerun finds each table it drew before and updates it in place, reporting tokens added, removed and changed. <!-- src: apps/plugin/src/style-guide.ts@"*   4. RERUN updates".."*      added, removed"#b3321de3 -->
A table whose group is gone is deleted only if the plugin drew it and nobody has changed it since. A table someone edited, moved or copied is left in place and reported. <!-- src: apps/plugin/src/style-guide.ts@"*   5. A SUPERSEDED ".."*      it and nothing"#6e73227e -->
A run limited to chosen tables never deletes another table. <!-- src: tools/figma-mcp/README.md@"is reported in `result.verdict.summary`".."table as stale; run "#f8c24fdb -->

Tables for groups Prism3 no longer draws are offered for removal in the Updates drawer's **Clean up** tab. <!-- src: apps/studio/src/state/update-file.ts@"tabClean: 'Clean up'" --> See [Update a Figma file](update-a-file-safely.md#remove-what-the-brand-no-longer-uses). When Docs keeps no style guides, so is every table nobody has changed. A table someone edited, moved or copied stays. <!-- src: apps/plugin/src/style-guide.ts@"export const untouchedTables".."return out;"#01e0aa70 -->
