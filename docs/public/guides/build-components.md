# Build components

<!-- DRAFT for owner review: only what was added or changed after 2026-12-31 (#2637, lane 4; corrected to the Components area and Update file for #3264; the component-set count is computed by regen.ts, and its sentence is #4517's). -->

Prism3 defines its components once, and the plugin builds each one as a Figma component set bound to the brand's variables. <!-- src: packages/engine/components/index.ts@"/** Every component ".."export const componentDefs"#bc7b8c2f -->
The engine defines 78 component sets, from Button and Checkbox to Tabs, Accordion and List. <!-- src: packages/engine/components/index.ts@"/** Every component ".."export const componentDefs"#bc7b8c2f -->

You choose sets in the **Components** area of the rail, and **Update file** builds them. <!-- src: apps/studio/src/state/update-file.ts@"go: 'Update file'," -->
Building needs the Figma plugin. On the web, the Components area lists the same sets and says "Building sets needs the Figma plugin." <!-- src: apps/studio/src/preview/sections/component-sets.ts@"web: 'Building sets " -->

## Choose the sets to add

1. Open **Components** in the rail. The list reads "Tick a set or a family to add it to this file; sets it needs come with it. Update file adds them." <!-- src: apps/studio/src/state/component-groups.ts@"introPlugin: 'Every component set, by family. Tick" -->
2. Tick each family or set you want. In a file that has no components yet, **Add the starter set** ticks 12 that most screens use, Button and Text field among them. <!-- src: apps/studio/src/state/starter-set.ts@"export const STARTER_SET".."add: 'Add the starter set'" --> A tier's caption has **Select all**, or **Deselect all** once anything in it is ticked. <!-- src: apps/studio/src/state/component-groups.ts@"/** #3129 R1: a tier's two text".."selectAll: 'Select all" -->
3. Choose **Updates** in the top bar. The ticked sets are listed under **Components**, each marked "Added". <!-- src: apps/studio/src/state/update-file.ts@"button: 'Updates'," --> <!-- src: apps/studio/src/state/update-file.ts@"  components: 'Components'," --> <!-- src: apps/studio/src/state/update-file.ts@"  added: 'Added'," -->
4. Choose **Update file** at the drawer's foot to build them. <!-- src: apps/studio/src/state/update-file.ts@"go: 'Update file'," -->

Each set in the list carries its state in this file: **To add**, **Needed**, **Not in file**, **Due**, **Kept edits**, **Updates off**, **Hand-edited**, **Not checked yet** or **Up to date**. <!-- src: apps/studio/src/state/update-file.ts@"SET_STATUS_WORD = { queued: 'To" -->
A set already in the file has a checked box you can't change, and **In file** comes first among its states. A family partly in the file can still be ticked, to add the sets it lacks. <!-- src: apps/studio/src/state/component-groups.ts@"inFile: 'In file'," -->

The sets you tick are kept in the file, not in the panel, so a teammate who opens the Updates drawer sees the same list. A set leaves the list once it is built whole; one that fails or is stopped stays on it. <!-- src: apps/plugin/src/add-queue.ts@"/**\n * THE ADD QUEUE (#3129, owner decisions Q832 A, Q833 A, Q3129.1–13 all A): the sets a person chose on Components to add".."* HOW IT IS CLEARED."#32cbe7e4 -->

Keep **Theme** in the same run: the theme is written before any set, so the new sets can use your variables. <!-- src: apps/studio/src/state/update-file.ts@"theme: 'Theme'," --> The run order is fixed. <!-- src: apps/studio/src/state/update-file.ts@"export const STEP_ORDER"#19d7907a -->
On a file that isn't set up yet, the same run sets it up first. See [Set up a file](file-setup.md).

## What a build does

For each set, the plugin: <!-- src: apps/plugin/src/main.ts@"try { headers.push(await".."const alsoBuilt = await"#3f5b81e5 -->

- builds any set the chosen one contains first, such as the icon and focus ring inside a button, and Scrim before Dialog, whose examples are drawn on one;
- creates the set's page if the file does not have it, and switches Figma to that page;
- builds the set, its properties and its prototype interactions;
- adds the page header and the labels beside the set;
- lists the set in the file's component manifest, which agents read: each set's properties, their values and defaults, and the id to place it by; <!-- src: apps/plugin/src/component-manifest.ts@"export const manifestSetOf"#b32934b8 -->
- draws the family's usage sheets under its lead, when Docs › Usage keeps one for that component. A new file has none added, so its builds draw none. <!-- src: apps/plugin/src/main.ts@"// #846: its usage panel".."// #2909, #4809: only while"#b229908e --> <!-- src: apps/plugin/src/doc-settings.ts@"export const DEFAULT_DOC_SETTINGS"#cb3ce87a --> A family's sheets are drawn once, under its lead set: the Buttons page has them under Button, and the other sets on the page have none of their own. Once the last set you queued is built, or you stop the run, the names on sheets drawn earlier link to the new sets, unless you've edited the sheet. <!-- src: apps/plugin/src/usage-draw.ts@"export const linkLate"#aba923fa --> Building a component's right-to-left set draws them again, with that set on their Variants sheet, unless somebody has edited them. Then the component is listed in Update file, which keeps the edited sheets in Earlier docs. One whose updates are off is left alone. <!-- src: apps/plugin/src/usage-draw.ts@"export const followTurned"#12332ab3 --> An icon, the spinner and a provider logo are single components, with no set and no sheets. <!-- src: apps/plugin/src/doc-panel.ts@"/** Whether `defId`'".."export const leadsPanel"#b6f87a5f -->

A new set's description in Figma is its one-line summary from the engine, then a "Use when:" line and an "Avoid when:" line from the same definition. <!-- src: packages/engine/figma-description.ts@"export const USE_WHEN_LABEL".."export const AVOID_WHEN_LABEL" -->
Each icon is its own component, and its description says what the icon is for, then a "Keywords:" line, so searching the assets panel for a word such as "trash" finds the delete icon. <!-- src: packages/engine/icon-slots.ts@"export const KEYWORDS_LABEL" --> <!-- src: packages/engine/icon-slots.ts@"  delete: { brief" -->
When that text changes, Update file rewrites a description Prism3 wrote, and keeps one you changed. On a set Prism3 built before it recorded its descriptions, Update file can't tell the two apart and rewrites it. <!-- src: apps/plugin/src/write-components.ts@"/** A COMPONENT / COMPONENT_SET".."*  on an existing set"#5dbe8574 -->

![The Components area, with Button ticked and marked To add, and the other sets in its family not in the file.](img/components-light.png)

## Read the result

The drawer's receipt says how the run went, such as "Components added" or "File updated". <!-- src: apps/studio/src/state/status-strip.ts@"done: { setup: 'File".."fileUpdated: 'File updated" --> Each set's result is in the drawer's History tab: <!-- src: apps/plugin/src/apply-summary.ts@"export const componentHeadline".."return `✓ built ${added"#5f523e92 -->

| Result | Meaning |
|---|---|
| `✓ built N variants` | N variants were added. |
| `✓ already built` | Every variant was already in the file, and none was out of date. |
| `✓ N links repaired` | Nothing new was built, but property links on existing variants were fixed. |
| `⚠ N stale` | N variants in the file are out of date with the current brand. Adding left them as they were; the drawer lists the set under **Components**. See [Update sets in place](update-a-file-safely.md#update-sets-in-place). |
| `⚠ N misses` | Something did not resolve or bind, such as a variable the file is missing. |
| `✗ nothing built` | Nothing was in the file and nothing could be built. |

A run of several sets is summed up in one line, such as "Built 3 sets" or "Built 2 of 3 sets". <!-- src: apps/studio/src/state/build-queue.ts@"built: (n: number)".."builtWithProblems: (" -->

A result that isn't clean offers **Show the set in Figma** while the file holds the set. It opens the set's page and zooms to the set. <!-- src: apps/studio/src/shell/activity.ts@"export const SHOW_SET" -->

A set that can't be built for this brand is listed with the reason: "Can't be built yet: …". <!-- src: apps/studio/src/preview/sections/component-sets.ts@"cannot: (reason: string" -->

## Adding and updating

Adding a set never replaces one the file already holds. The plugin finds the set by name and adds only what is missing. <!-- src: apps/plugin/src/apply-summary.ts@"* same outcomes. The".."* (`applyComponentPlan"#68cb2d2d -->
A set already in the file is brought up to date in place instead, also under **Components**, with your hand edits kept unless you choose otherwise. See [Update sets in place](update-a-file-safely.md#update-sets-in-place). <!-- src: apps/studio/src/state/update-file.ts@"  components: 'Components'," -->

Something you change on a variant while its set is still being added is kept, and the set's result names the variant. The next check lists it as edited by hand. <!-- src: apps/plugin/src/apply-summary.ts@"export const buildMeanwhileLines"#4a4af1ff -->

Only one write runs at a time, from the panel or an agent: a build asked for while another write runs reads "is already running. Try again when it finishes." <!-- src: apps/plugin/src/run-guard.ts@"/** The refusal's words".."export const busyMessage" -->

## Where each set goes

Sets build onto pages under Components (such as `↳ Buttons`, `↳ Checkbox`, `↳ Tabs`) and Subcomponents (such as `↳ Focus Ring`, `↳ Field Label`, `↳ Spinner`). <!-- src: apps/plugin/src/file-taxonomy.ts@"header: 'Components'".."{ page: 'Progress', " -->
Icons and provider logos build onto `↳ Icons & assets` under Foundations. <!-- src: apps/plugin/src/file-taxonomy.ts@"{ page: 'Icons & assets" -->

## Specs for your components

<!-- The written-spec section (#2996, Q2996.1 hybrid A). DRAFT: only what was added or changed after 2026-12-31. -->

**Docs** › **Specs** draws "A sheet that shows a component with its measurements." <!-- src: apps/studio/src/shell/documentation.ts@"specs: 'A sheet that" --> It has two parts.

- **Prism3's components.** Choose none, all, or only some of them. <!-- src: apps/studio/src/shell/documentation.ts@"export const SPECS_COPY".."} as const;"#dd46a2d1 --> **Update file**, at the foot of the page, then draws their sheets and redraws any that are out of date. <!-- src: apps/studio/src/state/docs-page.ts@"go: 'Update file'," --> Each component set gets a sheet of its own, under the set and beside its usage.
- **A component you select in Figma.** Select any component, even one Prism3 didn't make, and **Draw specs now** draws its sheet at once. <!-- src: apps/studio/src/shell/selection-sheet.ts@"go: 'Draw specs now'" --> A small window first says where the sheet goes and what happens to it later. <!-- src: apps/studio/src/state/specs-pick.ts@"export const DRAW_COPY".."} as const;"#8f75cfae --> One Prism3 built here joins the list when Docs keeps only some. While Docs keeps none, the sheet stays as drawn, unless you tick **Keep these specs up to date**. <!-- src: apps/studio/src/state/specs-pick.ts@"keep: 'Keep these specs" -->

**Space for your notes on every sheet** covers both. Turned off, it leaves out the sections nobody has written. <!-- src: apps/studio/src/shell/selection-sheet.ts@"notes: 'Space for your notes" -->

On the same page, **Export manifest** downloads the file's component sets and their properties as JSON, for agents to read. <!-- src: apps/studio/src/shell/documentation.ts@"manifestExport: 'Export manifest'" -->

For a written spec of any component, use Spectacular. It reads a component set in your Figma file and writes its anatomy, props and styles.

Prism3's own components also come with a supplement, starting with Button. It is a YAML file in the Prism3 repository, `packages/engine/out/specs/button.supplement.yaml`. It adds what a Figma file can't hold: accessibility, the props and states that exist only in code, motion, right-to-left rules, and the CSS and DTCG name of each token the component uses. It uses the element and prop names Spectacular writes, so you can read the two side by side. Everything it adds sits under `com.prism3`. <!-- src: packages/engine/spec-supplement.ts@"export const EXT = '" -->

For a component your team builds itself, Spectacular Pro adds token references to its spec. Prism3 has no supplement for those.
