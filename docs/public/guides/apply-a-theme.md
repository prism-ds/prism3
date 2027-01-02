# Write the theme to a Figma file

<!-- DRAFT for owner review: only what was added or changed after 2026-12-31 (#2637, lane 4; retitled and rewritten around Update file for #3264). -->

To write the brand you set in Studio into the open Figma file, choose **Updates** in the plugin's top bar, check **Theme** in the Queue, and choose **Update file** at the foot of the drawer. <!-- src: apps/studio/src/state/update-file.ts@"button: 'Updates',".."groupTheme: 'Theme'," --> <!-- src: apps/studio/src/state/update-file.ts@"go: 'Update file'," -->
Its row, under **Theme**, reads "Variables and styles". <!-- src: apps/studio/src/state/update-file.ts@"themeRow: 'Variables and styles'," -->
It is checked when the drawer opens only if the file's variables differ from the brand. <!-- src: apps/studio/src/state/update-scope.ts@"/** The ticks the checklist".."return { setup: fresh, theme: fresh \u007c\u007c themeDueOf(live), guides: guidesTickedOf(guides), panels: panelSetsOf(catalog, f, queue).length > 0, specs: true, cover: !!f.cover, update: new Set(dueSetsOf(catalog, f)), handEdits: 'keep', kept: new Map() };\n};"#4c2431ee -->
When they already match, its row is unchecked and reads "Up to date". Check it to write the brand again. <!-- src: apps/studio/src/state/update-file.ts@"themeCurrent: 'Up to" -->
If the last run left text styles out because it couldn't use a font, the row names the font instead, and the theme is due again once the font is installed. <!-- src: apps/studio/src/state/update-file.ts@"themeFontsMissing: (f"#eb4ba875 -->
It is in the Figma plugin only: the web Studio has no file to write to. <!-- src: apps/studio/src/shell/bar.ts@"/** Update file, the"#1bd757c2 -->

Each run checks the file first and writes only once nothing conflicts, or once you have chosen what happens to each conflict. <!-- src: apps/plugin/src/apply-theme.ts@"// THE COLLISION CHOICE".."async () => {"#0536e719 --> <!-- src: apps/plugin/src/preflight.ts@"export const preflightApply".."};"#32a320c4 -->
A brand larger than 100 kB, usually one with a very large icon set, can't be saved in a Figma file, so the run stops and says its size before it writes anything. <!-- src: apps/plugin/src/brand-size.ts@"/** The size of a brand the file can't store"#7a82f865 -->
The rest of the Queue, and how a run works, is in [Update a Figma file](update-a-file-safely.md).

## What gets written

| In Figma | What Prism3 writes |
|---|---|
| Variable collections | `core`, holding the palette ramps, base dimensions and fonts; `color`, holding every color role; `layout`; `type-sets`; and one collection each for space, size, radius, border width, focus, opacity, blur, text spacing, motion, icon and control sizes. <!-- src: packages/engine/emit-figma.ts@"const artifacts: FigmaArtifact".."return { artifacts, summary };\n};" --> |
| The brand layer | In a file with more than one brand, a `brand` collection with one mode per brand, the file's own first. The `color` roles in light and dark, the font families, each shadow's color and blur, and any value a brand changes point into it, so switching the frame's brand switches them all. Its variables are hidden from publishing and from pickers. A file with one brand has no `brand` collection. <!-- src: packages/engine/emit-figma-brand.ts@"export const BRAND_COLLECTION = 'brand';" --> <!-- src: packages/engine/emit-figma-brand.ts@"export const APPEARANCE_COLLECTIONS: readonly string[] = ['color'];" --> <!-- src: packages/engine/emit-figma-brand.ts@"export const applyBrandLayer" --> |
| Modes | On `color`, one mode per appearance mode the brand ships, such as light, dark and the high-contrast pair. On `layout`, one mode per breakpoint. On `type-sets`, a desktop and a mobile mode. A mode with its own density, such as a compact Dark, is also a mode of `size` and `control`. <!-- src: packages/engine/emit-figma-dims.ts@"const densityModes = Object.keys" --> <!-- src: packages/engine/emit-figma.ts@"const artifacts: FigmaArtifact".."return { artifacts, summary };\n};" --> |
| Text styles | One per text role, bound to the font variables, so changing a variable restyles the text. <!-- src: apps/plugin/src/apply-theme.ts@"await pace?.stage('text".."// MOTION (#2412): TIMING"#87e20070 --> |
| Effect styles | The shadow ramp. <!-- src: apps/plugin/src/apply-theme.ts@"const guarded = await".."},\n  );"#95e63199 --> |
| Paint styles | Gradients, when the brand turns them on. <!-- src: apps/plugin/src/apply-theme.ts@"const guarded = await".."},\n  );"#95e63199 --> |
| Grid styles | One per breakpoint, from the same layout values as the `layout` collection. A grid style can't switch modes, so each breakpoint gets its own. <!-- src: packages/engine/emit-figma-styles.ts@"\nexport const buildFigmaGridStyles = (theme: Theme): FigmaGridStylesFile => {".."}]," --> |
| Animation styles | One for each motion pattern, in a folder holding its default style and its reduced one. Each is bound to the brand's motion presets, so changing a preset re-times every style that uses it. Hover and press have none, because no animation carries a fill color. The tab underline, the switch thumb, the segmented pill, a carousel step and a thing settling into place have none either: each moves between two places in the layout, and no token holds that distance. A line drawing on or off has none yet. A file that already holds a style for the tab underline, the switch thumb or the segmented pill keeps it. <!-- src: packages/engine/figma-animation-styles.ts@"grain: 'element', travelEntries: false"#ed2adaca --> <!-- src: apps/plugin/src/write-animation-styles.ts@"export const applyAnimationStylesPlan"#5cc2a3a7 --> <!-- src: packages/engine/figma-animation-styles.ts@"export const animationStyleName"#2f0ec230 --> |
| The brand itself | The settings you applied, saved in the file, so the plugin reopens on this brand next time. <!-- src: apps/plugin/src/apply-theme.ts@"// Persist the exact".."persistInput(host.root"#ede61fb0 --> <!-- src: apps/plugin/src/persist-figma.ts@"export const NS = 'prism3".."root.setSharedPluginData"#ba150bb3 --> |

Every collection and style Prism3 creates carries a small mark that says Prism3 made it. That mark is how later runs tell Prism3's content from yours. <!-- src: apps/plugin/src/provenance.ts@"/**\n * The OWNERSHIP MARK — what says \"Prism3 wrote this style\" in the file itself (#1884, #506 case c).".."} catch { /* best-effort: see the module header */ }\n};"#5b120f29 -->

The variables the plugin writes match the ones the engine emits for the same brand. Prism3's automated tests check this on every change: they export the plugin's written file and compare it, token by token, with the engine's own output. <!-- src: apps/plugin/test-readback-parity.ts@"/**\n * READ-BACK PARITY GATE (#2351, gap 2, offline) — after the plugin's Apply Theme writes a brand into a file, the".."* (#697: two valid serializations"#750fb90a -->

## Run it

1. Set the brand in Studio. See [Theme a brand](theme-a-brand.md).
2. Choose **Updates** in the top bar. The drawer opens with **Theme** checked, since the file doesn't hold that brand yet. <!-- src: apps/studio/src/state/update-file.ts@"button: 'Updates',".."groupTheme: 'Theme'," -->
3. Uncheck anything else that should wait, then choose **Update file**. <!-- src: apps/studio/src/state/update-file.ts@"go: 'Update file'," -->
4. When the theme is written, the drawer shows the run's receipt, "Theme applied". The full result is in the drawer's **History** tab. <!-- src: apps/studio/src/state/status-strip.ts@"done: { setup: 'File" -->

| Result | Meaning |
|---|---|
| `✓ applied` | Everything was written. <!-- src: apps/plugin/src/apply-summary.ts@"return '✓ applied';" --> |
| `⚠ Not in this Figma` | The brand's font family has no face at a weight the brand uses, such as Semi Bold. The text styles at that weight use the nearest weight the family has instead, and the line names both. To choose the weight yourself, open Theme › Type › Weights and styles (an advanced setting) and run Update file again. <!-- src: apps/plugin/src/apply-summary.ts@"/**\n * #4474 (owner decision A, 2026-11-24): each face the brand asks for that this Figma lacks, and the nearest weight".."return `⚠ Not in this" --> |
| `✓ applied, N skipped` | The variables were written, but N text styles were not, because Figma could not load their font. The detail names them. <!-- src: apps/plugin/src/apply-summary.ts@"if (skippedFonts > 0" --> |
| `⚠ N misses` | The theme named a variable this file does not have, so something did not bind. <!-- src: apps/plugin/src/apply-summary.ts@"export const applyHeadline".."if (misses > 0) return" --> |
| `✗ N conflicts` | Nothing was written. See below. <!-- src: apps/plugin/src/apply-summary.ts@"export const conflictHeadline".."`✗ ${conflicts} conflict" --> |
| `✗ write failed` | Figma refused a write partway through. The detail holds Figma's message. <!-- src: apps/plugin/src/apply-summary.ts@"export const APPLY_FAILED_HEADLINE" --> |

![The History tab of the Updates drawer, with Update file marked Done.](img/history-light.png)

## What makes it refuse

Before the first write, the plugin reads everything it is about to touch. If the file already holds something with the same name that Prism3 did not create, it writes nothing and lists each conflict: <!-- src: apps/plugin/src/preflight.ts@"export const preflightApply".."};"#32a320c4 -->

> Nothing was written. 2 conflicts with existing content: …

Each conflict says why: <!-- src: apps/plugin/src/preflight.ts@"conflicts.push({ kind: 'collection"#bdc1c449 --> <!-- src: apps/plugin/src/preflight.ts@"conflicts.push({ kind: 'variable', name: row.name, detail: `is"#a4c4f21e --> <!-- src: apps/plugin/src/preflight.ts@"conflicts.push({ kind: `"#52946846 --> <!-- src: apps/plugin/src/preflight.ts@"return `Nothing was "#e2d4345c -->

- `already in this file, not created by Prism3`: a collection or style with that name exists and carries no Prism3 mark, or a variable somebody made in one of Prism3's collections.
- `Prism3 writes`: a variable with that name exists with a different type. The conflict names both types and the collection.

The plugin then lists the conflicts in the **Already in this file** dialog and asks what to do with each: <!-- src: apps/studio/src/state/collisions.ts@"title: 'Already in this" --> **Skip** leaves the item as it is and writes the rest, and **Rename** writes Prism3's own beside it under a new name. One choice can cover them all. Until each conflict has a choice, nothing is written, and Cancel leaves the file as it is. The choice holds for that run only. <!-- src: apps/studio/src/state/collisions.ts@"choice: { skip: 'Skip" --> **Apply to all** gives every conflict the same choice, and **Apply** runs the write. <!-- src: apps/studio/src/state/collisions.ts@"all: 'Apply to all',".."go: 'Apply'," -->

Or rename or remove the named items yourself, then run Update file again. A file with its own library collections can take Prism3's alongside them as long as no names collide. <!-- src: apps/plugin/src/preflight.ts@"export const preflightApply".."};"#32a320c4 -->

One exception: a grid style whose name is taken is skipped for that breakpoint, and the rest of the theme is written. <!-- src: apps/plugin/src/write-grid-styles.ts@"* style under a planned".."* pre-flight therefore"#3eb25501 -->

Four more cases stop the theme before it starts:

- The file's Figma plan allows fewer modes per collection than the theme writes. The line names both numbers, and the brand collection when that is the one short of room, and the next step: "Move the file to a team on a plan with more modes." Nothing is written, and no version is saved. <!-- src: apps/plugin/src/preflight.ts@"; Prism3 needs ${l.needed}." --> <!-- src: apps/plugin/src/preflight.ts@"and its brands need ${l.needed} in the brand collection." -->
- A collection would pass Figma's limit of 5,000 variables. The line names the collection and how many it would need, and nothing is written. <!-- src: apps/plugin/src/preflight.ts@"export const VARIABLE_CAP = 5000;"#3753c177 -->
- Another write is running, from the panel or an agent: "*Name* is already running. Try again when it finishes." *Name* is that write, as its History row names it. <!-- src: apps/plugin/src/run-guard.ts@"/** The refusal's words".."export const busyMessage" -->
- The file's saved brand didn't open. Update file's write stays off, with the reason: "Off until a brand loads. This file's saved brand didn't open, and writing now would put the demo brand over it." <!-- src: apps/studio/src/main.ts@"const RESTORE_OFF_HINT" -->

## Writing it again

Run Update file with **Theme** in the Queue after any change. <!-- src: apps/studio/src/state/update-file.ts@"theme: 'Theme'," -->
Content Prism3 wrote is updated in place, and a renamed token moves to its new name rather than being written twice. <!-- src: apps/plugin/src/apply-theme.ts@"stampEmission(host.root, '".."const mig = await beginMigration"#2218dd43 -->

A value you change on one of Prism3's variables stays too, unless you choose **Use Prism3's** on the Theme row, and the result names the variable. <!-- src: apps/studio/src/state/update-file.ts@"handChoice: { keep: " --> A style you change is written over.

A description, the scopes, a Web code name or the publishing setting you change on one of Prism3's variables stays as you set it, and the result names the variable. In a file an earlier version last wrote, the first run can't tell whose a difference is: it writes Prism3's and names those variables. The same goes for the first run after an agent's paste, which writes all four itself. TokenPress exports what the file holds: a spacing variable with no scopes can come out as a plain number, and a code name of your own won't match the variable in Prism3's CSS. <!-- src: apps/plugin/src/variable-details.ts@"/**\n * WHAT A PERSON WROTE ON ONE OF PRISM3'S VARIABLES (#7102)".."leaves no print.\n */"#39ca181c -->

A font weight variable the brand no longer uses is removed, and the result names each weight it removed. A weight variable that another variable points at is kept, and so is one you gave its own value in a mode you added. <!-- src: apps/plugin/src/retire-weights.ts@"/**\n * A FONT WEIGHT VARIABLE THE BRAND NO LONGER WRITES IS REMOVED ON RE-APPLY (#4474).".."* (#6782): the removal would take that value with it.\n *"#b23fced9 -->

A mode of Prism3's that you rename keeps your name and keeps updating, and the result says which mode it is. In a file an earlier version last wrote, the first run can't tell which mode was renamed: it adds the mode again beside yours and says so. <!-- src: apps/plugin/src/written-modes.ts@"/**\n * A MODE SOMEBODY RENAMED IS STILL THE ONE PRISM3 WROTE (#7104)".."That run leaves the record.\n */"#2b92df92 -->

A mode you added to `core` is yours. Update file doesn't change the values in it, so they don't follow the brand either. A `core` variable that is new in that run starts there with the brand's value. <!-- src: apps/plugin/src/write-figma.ts@"// A one-mode plan into a `core` with more modes (#1729)".."row.valuesByMode[0], tick);" -->

A token the brand no longer produces is reported, not deleted. To remove those, use the **Clean up** tab: see [Update a Figma file](update-a-file-safely.md#remove-what-the-brand-no-longer-uses). <!-- src: apps/studio/src/state/update-file.ts@"tabClean: 'Clean up'" -->
