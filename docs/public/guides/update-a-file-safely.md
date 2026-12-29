# Update a Figma file

<!-- DRAFT for owner review (#2637, lane 4; rewritten around Update file for #3264). Every factual claim cites its source in an HTML comment of the form `src: path@"first line".."last line"`, naming the cited lines by their text rather than their numbers (#4455), and a claim that quotes nothing carries the cited block's fingerprint (`src: path@"…".."…"#1a2b3c4d`, #3417), and `lint-guide-claims.ts` checks each one still holds what the claim quotes. -->

Every write Prism3 makes to a Figma file goes through **Update file**. <!-- src: apps/studio/src/state/update-file.ts@"go: 'Update file'," -->
Its button sits at the right of the plugin's top bar. <!-- src: apps/studio/src/shell/bar.ts@"const want = order.filter"#d91b8a4a -->
Choose **Updates** there: it opens a drawer over the right side of the window and dims the page under it. The drawer lists what a run will write, and **Update file** at its foot writes it in one run. <!-- src: apps/studio/src/state/update-file.ts@"button: 'Updates',".."tabClean: 'Clean up'" -->
It is in the Figma plugin only: the web Studio has no file to write to. <!-- src: apps/studio/src/shell/bar.ts@"/** Update file, the"#1bd757c2 -->

A file that people already work in holds things Prism3 did not make: your own variables and styles, hand edits on components, instances placed across other files. This guide covers what each part of Update file writes, how it treats that work, and how to check a change before it happens.

The plugin writes to whichever file it is open in. Try a change on a duplicate of the file first when you can, and if a change goes wrong, restore an earlier version from the file's version history in Figma.

## What the drawer holds

The **Updates** button shows a count in a circle after its label: everything a run would change right now. Its name spells the count out, such as "Updates, 7 to add, 3 due", with ", theme" added when the brand you hold differs from the file's, and ", style guides" while Style guides is listed. <!-- src: apps/studio/src/state/update-file.ts@"badgeName: (p: BadgeParts".."p.guides ? 'style guides'" -->

The drawer has three tabs, **Queue**, **Clean up** and **History**, and opens on **Queue**. Queue and Clean up each show a count. While it reads the file, it says "Checking the file…". <!-- src: apps/studio/src/state/update-file.ts@"tabQueue: 'Queue',".."checking: 'Checking " --> Choose **Hide updates**, the control at its top right, **Cancel** at its foot, or press Escape to close it. <!-- src: apps/studio/src/state/update-file.ts@"collapse: 'Hide updates'," --> <!-- src: apps/studio/src/state/update-file.ts@"cancel: 'Cancel'," -->

The **Queue** tab starts with a checkbox on its own row, above every group, that counts what this update writes, such as "In this update 12 of 15". Checking it puts every row in; with every row in, it holds them all. <!-- src: apps/studio/src/state/update-file.ts@"inUpdate: 'In this update'".."countOf: (k: number" --> Then it lists these items, in this order:

| Group | What it writes | In the Queue when the drawer opens |
|---|---|---|
| **File** | **Set up file**: the pages, and the templates for their headers and labels. Listed for a file that isn't set up yet, and for a set-up file that lacks something setup builds, such as a deleted template. See [Set up a file](file-setup.md). <!-- src: apps/studio/src/state/update-file.ts@"setup: 'Set up file'".."setupSub: 'The pages" --> | On a file that isn't set up yet. On a set-up file, it starts unchecked and names what is missing. <!-- src: apps/studio/src/state/update-scope.ts@"export const defaultTicks".."};"#8a8695f1 --> <!-- src: apps/studio/src/state/update-file.ts@"/** #3467 (Q3 A): whether the checklist offers".."export const setupOfferedOf"#1699edae --> |
| **Theme** | **Variables and styles**: the brand's variables and styles. Layers bound to them restyle at once. See [Write the theme to a Figma file](apply-a-theme.md). <!-- src: apps/studio/src/state/update-file.ts@"groupTheme: 'Theme',".."themeChanged: 'Differs" --> | When the file's variables differ from the brand, which the row says: "Differs from the brand". Otherwise it is unchecked and reads "Up to date". <!-- src: apps/studio/src/state/update-file.ts@"themeCurrent: 'Up to" --> An edit to one of Prism3's variables or styles isn't seen yet, and the row says so. While the row is checked, the update writes all of them and replaces any edit. <!-- src: apps/studio/src/state/update-file.ts@"themeUnseen: 'Prism3".."themeWritesAll: 'This update"#0fc8e594 --> |
| **Components** | The sets chosen in the Components area, each marked "Added", and each family's usage sheets, under its lead, once usage sheets are added in Docs. A set that needs sets the file lacks names them under its row, such as "+ Link". See [Build components](build-components.md). <!-- src: apps/studio/src/state/update-file.ts@"groupAdded: 'Components".."needs: (names" --> <!-- src: apps/studio/src/state/update-file.ts@"set as it is.',\n  added: 'Added'," --> Then the sets in the file that are out of date, updated in place; see [Update sets in place](#update-sets-in-place). A set whose hand edits hold back changes is marked "Hand-edited" beside its name, with its own choice at the row's end: **Keep**, **Overwrite** or **Accept as baseline**. | Every set to add and every set out of date; a set with kept edits only when its choice is **Overwrite** or **Accept as baseline** |
| **Docs** | **Usage**: the usage sheets, Overview and Guidance, under each component in the file that has none, for the components Docs › Usage keeps them for: **None**, **All** or **Chosen**. A new file starts with none. <!-- src: apps/studio/src/shell/documentation.ts@"choice: { none: 'None', all: 'All', chosen: 'Chosen' }" --> Each is drawn under its component. No component moves and no variant changes; where something is already there, the sheets go under that. <!-- src: apps/studio/src/state/update-file.ts@"panels: 'Usage',\n  panelsAll".."panelsSome: (n: number"#266968af --> The row counts its components, <!-- src: apps/studio/src/state/update-file.ts@"panelsCount: (n: number"#13822162 --> and past six, <!-- src: apps/studio/src/state/update-file.ts@"/** #3137 Q3137.5 A:".."export const PANELS_INLINE"#17a0fec4 --> the names sit under "Show the 8 components". <!-- src: apps/studio/src/state/update-file.ts@"panelsShow: (n: number" --> A set already queued to add or due is left out, because its own run draws its sheets. <!-- src: apps/studio/src/state/update-scope.ts@"/** #3137 Q3137.1 A: the sets".."};"#4f997d60 --> **Specs**: the measured drawing of each component Docs › Specs keeps one for, when the file has none or the one it has is behind. It sits beside the usage sheets, or in their place when there are none. Under **Chosen**, usage sheets and specs already drawn for other components stay, and are kept up to date; one you delete doesn't come back. <!-- src: apps/studio/src/state/update-file.ts@"/** #4876, #5417: the Specs row".."specsCount: (n" --> **Style guides**: the token tables, drawn with the settings in Docs. See [Build style guides](style-guides.md). <!-- src: apps/studio/src/state/update-file.ts@"guides: 'Style guides".."guidesSub: 'Drawn with" --> The row says how many tables it will draw, such as "2 tables". <!-- src: apps/studio/src/state/update-file.ts@"guidesCount: (n: number" --> Listed while a table Docs keeps is still to draw or missing, or a table the file holds no longer matches its tokens, such as after a theme change, so a new file with nothing chosen doesn't have it. <!-- src: apps/studio/src/state/style-guides.ts@"export const guidesQueuedOf".."export const guidesDrawOptions"#76f03f18 --> **Cover**: the library cover, while Docs › Cover is set to **Cover** and it is still to draw or its name, version or design is behind. <!-- src: apps/studio/src/state/update-file.ts@"cover: 'Cover',\n  coverLine" --> | Usage panels, yes; <!-- src: apps/studio/src/state/update-scope.ts@"export const defaultTicks".."return { setup: fresh"#8a8695f1 --> Style guides, whenever listed <!-- src: apps/studio/src/state/update-scope.ts@"export const guidesTickedOf"#4c496a7e --> |
| **Sizes turned off** | **Remove sizes turned off**, listed only while the file holds sizes the brand's `componentSizes` leaves out. It names each set, its sizes and how many variants, and it is off until you check it. See [Sizes turned off](#sizes-turned-off). <!-- src: apps/studio/src/state/update-file.ts@"groupSizes: 'Sizes turned off'," --> | No |
| **Unused icons** | **Remove unused icons**, listed only while the file holds icons Prism3 no longer builds for this brand: the ones the brand's icon map replaces, and a few retired names. It names each one, and it is off until you check it. See [Unused icons](#unused-icons). <!-- src: apps/studio/src/state/update-file.ts@"groupIcons: 'Unused icons'," --> |
| **Can’t update** | Nothing. A due set the check blocks is listed after the rest, with a warning and the reason under its name and, where Studio or Figma offers one, the step that clears it. <!-- src: apps/studio/src/state/update-file.ts@"cantUpdate: 'Can’t update'," --> | No |

<!-- src: apps/studio/src/state/update-scope.ts@"/** The ticks the checklist".."return { setup: fresh, theme: fresh \u007c\u007c themeDueOf(live), guides: guidesTickedOf(guides), panels: panelSetsOf(catalog, f, queue).length > 0, specs: true, cover: !!f.cover, update: new Set(dueSetsOf(catalog, f)), handEdits: 'keep', kept: new Map() };\n};" -->

Each row has a checkbox. Unchecking a row holds it: it stays in its group, its name in gray, as "Held · stays for a later update", and this run leaves it. A set to add that you hold stays in the file's list. <!-- src: apps/studio/src/state/update-file.ts@"held: 'Held · stays" --> To take a set to add out of the file's list, so a teammate sees it gone too, choose **Remove from queue** in its row's ⋯ menu, which notes that you can pick it on Components to add it back; **Remove all**, in the ⋯ menu beside Components, does that for every set to add. <!-- src: apps/studio/src/state/update-file.ts@"removeFromQueue: 'Remove from queue'," --> <!-- src: apps/studio/src/state/update-file.ts@"removeAll: 'Remove all" --> A set that is out of date for a reason other than the brand's settings says so under its name, such as "Prism3 update", "Description" or "Moved". A held set keeps that reason first, as in "Prism3 update · Held · stays for a later update". A set with hand edits says it with a "Hand-edited" badge beside its name instead. <!-- src: apps/studio/src/state/update-file.ts@"word: { settings: 'Brand settings'" -->

At the end, **Unchanged** lists the sets with nothing to update, and **Updates off** the sets you or an update turned off (see [Updates off](#updates-off)). Both start closed. <!-- src: apps/studio/src/state/update-file.ts@"unchanged: 'Unchanged'," -->

A file that isn't set up opens with "This file isn't set up for Prism3 yet. This first update sets it up." <!-- src: apps/studio/src/state/update-file.ts@"leadFresh: 'This file" -->
When nothing is queued, the tab says **Nothing queued**, "What you choose on Components and in Docs is listed here.", then the **Last check**: the theme's state and how many sets are up to date or out of date, with **Check again**, which reads the file afresh. <!-- src: apps/studio/src/state/update-file.ts@"empty: 'Nothing queued',".."checkAgain: 'Check again'," --> The foot counts what this update writes, such as "Updating 12 of 15 changes · 1 can’t update. Saves a version first." <!-- src: apps/studio/src/state/update-file.ts@"updatingOf: (k: number" -->

![The Queue tab of the Updates drawer, with Set up file, Variables and styles, and Button ticked, above the Set up and update button.](img/start-here-queue-light.png)

## Run it

1. Choose **Updates** in the top bar.
2. Uncheck what should wait, and check what should go. <!-- src: apps/studio/src/state/update-file.ts@"held: 'Held · stays"#1dcfbc27 -->
3. Choose **Update file**, at the drawer's foot. On a file that isn't set up yet, the button reads **Set up and update** while **Set up file** is ticked. <!-- src: apps/studio/src/state/update-file.ts@"go: 'Update file',".."goFresh: 'Set up and" -->

The drawer stays open and the run starts. The steps run one at a time: Set up file, Theme, the update in place, To add, Style guides, Specs, then the cover. The update in place runs before To add, though To add is listed first. <!-- src: apps/studio/src/state/update-file.ts@"export const STEP_ORDER"#19d7907a --> On a file's first run, with Theme ticked, the run then ends by drawing About this library, and the cover if Docs keeps one. <!-- src: apps/studio/src/state/update-file.ts@"export const stepsOf"..": k === 'cover' ? (!f"#961ba0e6 -->

When your run finishes, or you stop it, a line at the foot of the window says so for six seconds. <!-- src: apps/studio/src/shell/toast.ts@"export const TOAST_MS"#604f0c7c -->

The **Updates** button looks the same while a run goes. If a run fails, the button says **Failed** in place of the count until you open the drawer, and a run that left something to look at says **Done**, for an agent's run too. <!-- src: apps/studio/src/state/update-file.ts@"unseen: { ok: 'Done'" -->
Each step's full result goes to its row in the drawer's **History** tab. <!-- src: apps/studio/src/state/update-file.ts@"TAB_HISTORY = 'History'" -->

The drawer keeps the Queue's rows as you checked them out and follows the run on them, each in its own group. A card at the top counts the rows done, such as "1 of 3 done", with how long the run has taken, what it is doing, and a button to stop. Each row reads "Waiting", then "Updating", then "Done", with a mark where its checkbox was, and no row draws a bar of its own. <!-- src: apps/studio/src/state/update-file.ts@"runState: { updating"#bf9da32c --> <!-- src: apps/studio/src/state/update-file.ts@"ROW_STATE_WORD = { done: 'Done'" --> A set being built counts its variants on its row, such as "Updating · 3 of 12 variants". <!-- src: apps/studio/src/state/update-file.ts@"runVariants: (done: number" --> A row you held stays in its place, and a set that can't be updated stays under its own heading. Neither counts toward the rows done. The button to stop says when, such as "Stop after Button"; in a narrow window it reads "Stop". The set being written finishes, and the rest are left as they were. <!-- src: apps/studio/src/state/status-strip.ts@"stopAfter: (what: string".."stopping: (what: string" --> Close the drawer while the run goes, with **Hide updates** at its top right or Escape, and it leaves a narrow rail on the right edge. The rail shows a ring with the rows done, such as "1/3", the row running now and how long the run has taken, and a button to stop; **Show updates**, at its top, opens the drawer again. About a second after the run ends, the rail goes, unless another run starts in that time. <!-- src: apps/studio/src/state/update-file.ts@"collapse: 'Hide updates'," --> <!-- src: apps/studio/src/state/update-file.ts@"expand: 'Show updates',".."railNow: (what" --> While the plugin is minimized, its strip says how many rows are done and the row running now, such as "Updating · 1 of 3 · Tag". <!-- src: apps/studio/src/state/update-file.ts@"stripRun: (done" --> When the run ends, the drawer shows its receipt: how the run went, such as "File updated", the rows done and how long it took, and each row with its result, such as Added, Updated or Not run. A row whose set holds your edits says how many were kept, such as "2 edits kept", and a set the update couldn't change around them says "Not updated". <!-- src: apps/studio/src/state/update-file.ts@"editsKept: (n: number)".."notUpdated:" --> **Show in History** opens the run's full result, and **Done** shows the Queue again, read afresh. If the drawer was closed when the run ended, the top bar's button says so, such as "Updates Done", until you open it. <!-- src: apps/studio/src/state/update-file.ts@"receiptSubWords = (done".."unseen: { ok:" -->

If a step fails, the drawer opens next time with "The last update stopped at" and the step and its reason. <!-- src: apps/studio/src/state/update-file.ts@"stopped: (step: string" -->

If the update writes every set and some still differ from the plan, the run goes on to its next step and ends as a warning: it counts the sets written and those still "to check". History names what differs in each set to check. A cover, a set's canvas labels or a setup step Figma refused are a warning too, with the reason in History, and are offered again next time. A set that stopped or was not updated still ends the run, and so do style guides the plugin couldn't read. <!-- src: apps/plugin/src/update-apply.ts@": failed.length ? `⚠" -->

## The rules every write follows

- **Check first, write second.** The theme step reads everything it will touch before its first write, and writes nothing if anything conflicts, unless you choose Skip or Rename for each conflict. <!-- src: apps/plugin/src/apply-theme.ts@"// THE COLLISION CHOICE".."async () => {"#13aa1e66 --> <!-- src: apps/plugin/src/preflight.ts@"export const preflightApply".."};"#328537d5 -->
- **Prism3 changes only what Prism3 made.** Each collection, style and component Prism3 creates carries a mark saying so, and later runs read that mark before changing anything. <!-- src: apps/plugin/src/provenance.ts@"/**\n * The OWNERSHIP MARK — what says \"Prism3 wrote this style\" in the file itself (#1884, #506 case c).".."} catch { /* best-effort: see the module header */ }\n};"#5b120f29 --> <!-- src: apps/plugin/src/preflight.ts@"* Each item is judged"#f83b8069 -->
- **Nothing is deleted unless you ask.** The **Queue** tab deletes a font weight variable the brand no longer uses, and the result names it (see [Write the theme to a Figma file](apply-a-theme.md#writing-it-again)); and, only when you check **Remove unused icons**, the icons that row names (see [Unused icons](#unused-icons)). Removing anything else the brand no longer uses is the **Clean up** tab, and it shows what it will delete before it deletes. <!-- src: apps/studio/src/state/update-file.ts@"tabQueue: 'Queue',".."tabClean: 'Clean up'" -->
- **A locked screen pauses a run.** If your computer sleeps, or its screen is locked, a run can stop moving. It carries on when you're back. A run that has said nothing for a minute tells you how long ago it last moved. For a long run, keep the screen on. <!-- src: apps/studio/src/state/status-strip.ts@"/** #5621 (owner decision A".."export const STALL_MS"#02dded8d -->
- **One write at a time.** While any write runs, every other write is refused, whether the panel or an agent asked. <!-- src: apps/plugin/src/run-guard.ts@"/**\n * ONE WRITE AT A TIME, FILE-WIDE (#3697 R7, owner decision 2026-11-12; was one run per operation, #1957).".."*/"#9c0a254d -->

## Update sets in place

When the brand changes after a set is built, or a newer Prism3 draws a set differently, the set is due. **Components** lists each one, checked. A change to the brand's settings is the usual reason, so it goes unsaid; under the name, "Prism3 update" means a newer Prism3 draws the set differently, and "Description" that only its description changed. <!-- src: apps/studio/src/state/update-file.ts@"word: { settings: 'Brand settings'" --> Before the check reads it, a set a Prism3 update moved says what moved, such as "Engine update: label color". <!-- src: apps/studio/src/state/update-file.ts@"export const engineWhy".."return `Engine update:" -->

As the drawer opens, the plugin checks each due set and writes nothing. While it reads the file, the drawer's foot says "Reading this file…". Then the foot counts the sets as they're checked, for example "Checked 7 of 20 sets". <!-- src: apps/studio/src/state/update-file.ts@"checkReading: 'Reading".."checkedOf: (done: number" --> The set being checked reads "Checking…". <!-- src: apps/studio/src/state/update-file.ts@"checkingSet: 'Checking" --> Each checked set says what would change, such as "4 of 12 variants change · 1 kept and marked deprecated · 2 edited by hand", "1 usage panel to draw" when no variant changes, or "No variant changes". Variants with no as-built record, those edited by hand, and those of a size turned off are counted on the line too. <!-- src: apps/studio/src/state/update-file.ts@"/** #3421 (DRAFT, Q3421"..": c.upToDate ? 'No variant" -->
A set built before Prism3 kept a record of what it drew is "not checked yet". Choose **Check *N* sets** to check them; any that would change join **Components**. <!-- src: apps/studio/src/state/update-file.ts@"unrecorded: (n: number".."checkUnrecorded: (n:" -->

When a set in the Queue carries hand edits, its row shows **Hand-edited** after its name and its own choice at the row's end, so each set keeps or replaces its edits on its own: <!-- src: apps/studio/src/state/update-file.ts@"word: { settings: 'Brand settings'" -->

- **Keep**, the default: each edit stays. A set whose edits hold back changes is listed under **Kept edits** until you choose **Overwrite** or **Accept as baseline** for it. <!-- src: apps/studio/src/state/update-file.ts@"keptSub: (n: number)" -->
- **Overwrite**: the update writes Prism3's values over your edits.
- **Accept as baseline**: your edits become the values later updates compare against.

A choice is for the edits the set had when you made it. If they change in Figma before the update writes the set, the choice is dropped, the row says so, and you choose again. <!-- src: apps/studio/src/state/update-file.ts@"choiceDropped: (c"#e171721b -->

If the update passes changes on to files that use this library, a callout above the button counts them by what they do to those files, for example "12 changes reach files that use this library: 8 break their instances (Button), 4 are retired (Select)." **Show the changes** lists each one in a short box that scrolls, and the button reads "Update, including *N* library changes". The changes reach those files at the next library publish. <!-- src: apps/studio/src/state/update-file.ts@"goLibrary: (n: number".."libraryList: 'Changes" -->

Before its first write, the update saves a named version in the file's version history, which the drawer's foot says: "Saves a version first." If Figma refuses the save, nothing is written. <!-- src: apps/studio/src/state/update-file.ts@"saves: 'Saves a version" --> The receipt names that version, as Figma's version history lists it. One press saves one version, which brings back everything the run changed. A run of several parts names the version for the run as a whole, not for its first part. <!-- src: apps/studio/src/state/update-file.ts@"export const versionWords"#a05e132c -->

The update writes exactly what the check read. A set that changed in between is left as it is, along with any set that waits for it, and History names it. The rest are updated. <!-- src: apps/plugin/src/update-reasons.ts@"changed: ()"#7a178261 --> If something changed that belongs to no set, such as the cover, it writes nothing and says so in History, under `✗ update refused`: "Nothing was updated: the file changed since the check." <!-- src: apps/plugin/src/update-apply.ts@"export const applyVerdict".."const lines = [`Nothing" -->
Open **Updates** again to check afresh. <!-- src: apps/studio/src/state/update-file.ts@"button: 'Updates'," -->

### What an update keeps

| In the file | What the update does |
|---|---|
| The set and each variant | Kept, with the same ids, so every instance of it, in this file or one that uses it as a library, still points at it. <!-- src: apps/plugin/src/update-apply.ts@"* ── WHAT IS KEPT, ALWAYS".."* member is configured"#cb1e78db --> |
| A hand edit on a variant | Kept by default, and reported again on the next check. <!-- src: apps/plugin/src/update-apply.ts@"*\n *   hand edits         kept and reported (Q1). A node a designer edited keeps every field of its own, and its"#2863d9bd --> The **Overwrite** choice writes over it instead. <!-- src: apps/studio/src/state/update-file.ts@"handChoice: { keep: " --> |
| An icon you swapped inside a variant, such as the brand's own check in place of Prism3's | Kept, like any other hand edit, and reported on the next check. <!-- src: apps/plugin/src/member-baseline.ts@"// By name (v3): the".."sig.main = m?.parent"#9be7affb --> |
| Something you change on a variant while the update runs | Kept, whatever you chose for hand edits. <!-- src: apps/plugin/src/run-edits.ts@"export type Found = {"#e14a1a50 --> The result names the variant. One the update hadn't finished is left, and the next check offers it again. <!-- src: apps/plugin/src/update-apply.ts@"/** #5890, #5894, DRAFT: what somebody".."export const meanwhileLines"#d3dce6ed --> |
| A variant the brand dropped | Kept in the set and marked deprecated, with its name recorded. Never deleted. <!-- src: apps/plugin/src/update-apply.ts@"*                      record keeps".."*   dropped members "#bc79ac24 --> |
| A variant Prism3 did not build | Skipped. <!-- src: apps/plugin/src/update-apply.ts@"*   unstamped       "#833d0bf0 --> |
| A variant whose layer structure was edited | Skipped whole, because its parts can no longer be matched one by one. <!-- src: apps/plugin/src/update-apply.ts@"*   structural edit "#488f7db7 --> |
| A variant the update would merge into another, because Prism3 retired its option, that was edited by hand or that Prism3 can't check | The whole set is left as it is, and the check and the result name the variant. Prism3 can't check one when nothing recorded how it was built, when an edit on it was accepted as baseline, or when an earlier update stopped part-way through it. An edit made while the update runs leaves the set too. Choose **Overwrite** for the set to merge it. To keep it, move it out of the set first, then check again. A variant you moved out still follows what it nests: if that is merged away, the check names your component and the result does too. To keep it as it is, detach that instance first. A set nested in others waits too, while a variant it would merge away is still used by one this update leaves as it is: a set that waits or can't be updated, one you didn't tick, or a variant kept as you edited it. So Link stays as it is while such a Nav item uses it, and its line says which set and what to do. If you turned a set's updates off yourself, or a variant is deprecated, it doesn't hold Link back, and the check and the result say that it will show the variant that stays. An edit inside a nested component leaves the set too, on either of the two variants, since Prism3 keeps no record of what is set there. Some changes aren't noticed when they're the only ones, and that variant merges: a new name for the variant's option, a new length on a side that was already a fixed length where the two are different sizes, and, on a layer the variant that stays doesn't have, a move, a new length, or a new opacity on a color bound to a variable. So is a setting Figma won't let Prism3 read on either variant. The same goes for some edits accepted as baseline in an earlier version of the plugin, or on a variant it adopted: every one on Link, and elsewhere one that isn't a color, an effect, text or a layer. <!-- src: apps/plugin/src/update-plan.ts@"export const waitsFor = (merges".."would still change`;" --> |
| A hand edit on a variant, such as a recolor, when the update adds, removes or retypes a layer in that variant | Skipped whole, and the set's updates turn off. <!-- src: apps/plugin/src/update-apply.ts@"if (s.restructured &"#04ebeceb --> The **Overwrite** choice writes it instead. <!-- src: apps/studio/src/state/update-file.ts@"handChoice: { keep: " --> |
| A set that would collapse when an option is removed | Refused, because those variants could not stay in the set, and deleting them is never the default. <!-- src: apps/plugin/src/update-apply.ts@"*   structural edit ".."*   collapse        "#db53431a --> |

### Flush icon button: three components are now one

Flush icon button used to be three components, one per color. It is now one, with a **tone** setting: neutral, the default, or primary. <!-- src: packages/engine/component-renames.ts@"{ def: 'flush-icon-button-neutral', kind: 'def'".."{ def: 'flush-icon-button', kind: 'combine'" --> In a file built before, update the flush icon button and the sets that nest it together, and this is what happens:

| In the file | After the update |
|---|---|
| A neutral button, placed or inside another component | The same button, now named `flush-icon-button` with its tone on neutral. It looks the same. |
| A primary button you placed | It moves to the combined component with its tone on primary. Its icon, size and everything else set on it go with it, such as a color or a prototype link. <!-- src: apps/plugin/src/set-combine.ts@"* WHAT IS CARRIED".."(`carry-overrides.ts`, #6846)."#47c50c43 --> |
| A primary button with a change that can't go with it | It stays on the old component with everything on it, and so do its copies in placed components. The result names each. If Figma refused the change, the next update tries again. <!-- src: apps/plugin/src/set-combine.ts@"* WHAT CAN'T GO WITH IT".."and is named as one."#686e1cf2 --> |
| A primary button whose variant was edited by hand | It stays on the old component and keeps its look, and the result names it. To move it, choose **Overwrite** on this first update: a later one doesn't offer to. |
| A primary button in a size the brand turned off | It stays on the old component, named in the result. If the size is turned back on, the next update moves it. |
| A primary button on a variant you added yourself | It stays on the old component, named in the result. |
| A destructive button | It stays as it is, on its own component. There is no destructive tone. |
| The old primary and destructive components | Kept and marked deprecated. The primary one is renamed `flush-icon-button-primary`. Nothing is deleted: once nothing uses them, in this file or in files that use the library, you can delete them yourself. |

In a file that uses this library, neutral buttons take the change at the next publish. Primary and destructive ones keep working and stay on the deprecated components, so swap them by hand when you are ready. Keep those two components published until then.

Adding a component that nests the button, such as Toast, to a file that still holds the neutral one under its old name asks you to run Update file first.

One undo takes back everything that one press of the button wrote: the theme, components, usage, style guides, specs and the cover. That includes a run you stopped, or one that failed partway. <!-- src: apps/plugin/src/undo-step.ts@"* ONE PRESS OF UPDATE FILE".."* and an end that is late"#822ba20c --> If you edit the file by hand while it runs, that takes two: the first takes back what was written after your edit, and the second takes back your edit and what was written before it. <!-- src: apps/plugin/src/undo-step.ts@"* THE COST: an edit".."* That one also splits"#89bede60 -->

If a run stops partway, the finished sets are current and the rest are still due; running Update file again finishes them. <!-- src: apps/plugin/src/update-apply.ts@"* two axis lists at ".."* it. One undo reverts"#3185a020 -->

To bring variants Prism3 did not build under its updates, an agent can claim them once with `adopt-members`, through the [agent link](agent-link.md). That command writes plugin data only, no design changes, and the panel has no control for it. <!-- src: apps/plugin/src/agent-protocol.ts@"export const AGENT_COMMANDS".."] as const" -->

### Updates off

A set can have its updates off. Update file then leaves it as it is, and every hand edit on it stays where you left it. History says so, for example "Button: left as it is. Updates off." <!-- src: apps/plugin/src/updates-off.ts@"left: (set: string):" -->
Such a set is never due, and once the whole file has been read, the count on the button leaves it out. Right after the file opens, the count can include it for a moment. <!-- src: apps/plugin/src/as-built-ledger.ts@"for (const id of present) if"#222872f0 -->

Updates turn off by themselves only when an update can't apply around a set's hand edits: it had to skip a member whole for them, such as one with a layer you added. The rest of the set is still updated in that run. <!-- src: apps/plugin/src/update-apply.ts@"try { writeUpdatesOff"#ef6ef842 -->
An ordinary hand edit, such as a recolor, stays a hand edit, and the set keeps updating, unless an update changes that variant's layers. <!-- src: apps/plugin/src/update-apply.ts@"if (s.restructured &"#04ebeceb -->

To turn a set's updates off yourself, choose **Turn off updates** in its row's ⋯ menu under **Components**. <!-- src: apps/studio/src/state/update-file.ts@"turnOff: 'Turn off updates" -->
A set whose updates are off is listed under **Updates off** in the drawer. <!-- src: apps/studio/src/state/update-file.ts@"off: 'Updates off',\n  offReason: 'Turned off when an update couldn’t apply around your edits.'," --> When the update turned it off, its row adds "Turned off when an update couldn’t apply around your edits." <!-- src: apps/studio/src/state/update-file.ts@"offReason: 'Turned off" -->
Choose **Turn updates back on** to hand it back. <!-- src: apps/studio/src/state/update-file.ts@"turnOn: 'Turn updates" --> That writes nothing to the set but the setting: the next Update file checks it as it checks any other set, and Keep still holds your edits until you choose otherwise. <!-- src: apps/plugin/src/main.ts@"writeUpdatesOff(set,"#c00ec9d7 -->

The setting is kept in the file, on the set, so it holds when the file is opened again. <!-- src: apps/plugin/src/updates-off.ts@"export const UPDATES_OFF_KEY"#eb506b52 -->

## Sizes turned off

A brand can turn off the sizes a component doesn't need. The setting has no control in Studio yet, so you write it in the brand's `design.md`.

1. Open **Export** in the rail and choose **Download** on **Brand brief**.
2. In the settings at the top of the file, between the two `---` lines, add one line that lists the sizes each component **keeps**: `componentSizes: { button: [small, medium], tag: [small, medium], tag-group: [small, medium] }`. A component you don't list keeps every size, and medium must always be listed. List a family's components together, because a group keeps every size it nests: Tag group with Tag, and Checkbox's `checkbox-control`, `checkbox-row` and `checkbox-group`. A size that can't be turned off, or a name Prism3 doesn't know, is refused with the reason when you import.
3. In the file, open **Start**, choose **Import a design.md**, and choose the file you edited.
4. Open **Updates**. **Variables and styles** is checked, because the file's brand changed, and each component you listed is out of date. The sizes that can go are under **Sizes turned off**.
5. Check **Remove sizes turned off**, then choose **Update file**. The row opens unchecked each time, and checking every row at once doesn't check it.

The update saves a version and writes the sets first. Then it reads each size again and removes it only if nothing in this file uses any of its variants and none was edited or added since the update began. A size goes whole or stays whole. One that stays is marked deprecated, and the result says why: <!-- src: apps/plugin/src/size-removal.ts@"/** One size read whole".."export const readSizes"#137b80a3 --> <!-- src: apps/plugin/src/update-apply.ts@"const removeSizes = async".."return touched;"#ada69c0e -->

- an instance of it is on any page, or inside a component or another instance, with where they are;
- a component property starts on one of its variants or lists it as a preferred value;
- one of its variants was edited by hand, has a description or a documentation link of your own, has no record of how Prism3 built it, or couldn't be counted;
- the record of one of its variants can't show whether it was edited: an edit was accepted as baseline, you built the variant and Prism3 adopted it, it was recorded only after it was built, or by an early version, or an update that didn't finish was writing it;
- you added a variant of that size yourself, or one with a name Prism3 can't read;
- a component's properties couldn't be read, so one of them might name it;
- one of its variants changed while the update was reading it.

Some changes leave no trace in that record. The row names the likeliest, and a variant with nothing but these is removed with its size, so look through the sizes before you check the row: <!-- src: apps/studio/src/state/update-file.ts@"dropSizesUnseen: 'Prism3 can"#93811321 -->

- **Place and shape:** a layer moved or resized, its scrolling, or whether strokes count in its layout.
- **Color:** the opacity of a color bound to a variable, or a gradient's angle.
- **Inside a nested component:** a change made on one of its layers, such as text typed there, rather than through its properties.
- **Prototype and motion:** a timeline, or the timing or web address of the variant's own link.
- **Notes and handoff:** a dev resource, a comment, or another plugin's data.
- **Variables:** a variable bound to a font.
- **Earlier choices:** what is left of an edit you chose to overwrite; or, from before the plugin marked them, an edit accepted as baseline, or a variant updated with no record or after Prism3 adopted it.

A prototype link isn't counted: if a layer's own interaction changes to a variant of a size you turned off, and nothing else uses that size, it is removed and the link points at nothing. Check those links first.

If you stop the update, the sizes it hasn't removed yet stay, and their sets stay out of date. If Figma refuses a removal, the result says how many variants went and how many are left, and the next update offers the rest.

A size that Toast, Banner or another component nests keeps the variants they use, whatever the setting says.

**Prism3 can't see other files.** If a file that uses this library has an instance of a size you remove, that instance keeps its look and stops updating. Check those files before you publish the library.

A size that stayed is offered again the next time its set is out of date. To remove it sooner, swap its instances, then delete its variants by hand: while the size is off, updates don't bring it back. To bring a size back, add it to the list and import again: the next update builds it, or takes the mark off one that stayed. A size built again has new ids, so instances of the old one in other files don't reconnect.

## Unused icons

An icon Prism3 no longer builds for your brand stays in the file, marked deprecated, so nothing that uses it breaks. To remove the ones left unused, open **Updates** and check **Remove unused icons** in the **Queue** tab. The row lists every icon it can remove, and opens unchecked each time. Checking every row at once doesn't check it.

The update saves a version and writes the sets first, so components point at the icons they draw now. Then it reads each listed icon again, and keeps any that: <!-- src: apps/plugin/src/icon-retire.ts@"/** THE DELETE, after every set".."if (keys.size) unlist"#8195960d -->

- has an instance anywhere in this file, or whose instances couldn't be counted;
- is named by a component property, as its default or a preferred value, or might be, in a component whose properties couldn't be read. Prism3's own swap menus list every icon, so being listed there doesn't count, and a removed icon is taken off those lists;
- was edited by hand, in its drawing or its description, had the opacity of one of its colors change, or has a record that can't show whether it was edited: built by an early version, recorded only after it was built, or edited and then accepted as baseline;
- is published, because files that use the library may hold instances this file can't see;
- has no record of how Prism3 built it, or is a copy of another icon. <!-- src: apps/plugin/src/icon-retire.ts@"export const RETIRE_COPY".."skipped:"#a321809b -->

An icon someone turned, locked, gave a blend mode, or added a property, an export setting or a link to counts as edited. One whose glyph isn't where Prism3 draws it, or isn't that size, is kept as well, because its record can't say who changed it. The delete can't see a comment, a dev resource, a timeline or another plugin's data on an icon, so none of those keeps it.

The result names each icon removed, and each one kept with why. If you stop the update, the icons it hasn't removed yet stay. An icon Prism3 didn't build is never listed or removed, whatever its name. To bring a removed icon back, restore the version saved before the update. That also undoes everything else the update did, and any change made since.

## Remove what the brand no longer uses

When a brand drops a mode, a ramp step or a text style, the old one stays in the file until you remove it. The **Clean up** tab does that, and it always shows you what it found first: "Things Prism3 wrote earlier and no longer writes. Anything that may be yours, or that other files may use, starts unticked." <!-- src: apps/studio/src/state/update-file.ts@"cleanLead: 'Things Prism3" -->

Clean up judges what is stale against the brand the file holds, the one its last Theme run wrote, not the brand open in the panel. A change you haven't written to the file yet doesn't make the file's own styles and variables look stale. <!-- src: apps/plugin/src/main.ts@"try { held = restoreInput(figma.root); }"#033bb7a5 --> If the file holds no Prism3 brand yet, the tab lists nothing and says why: "Nothing removed — this file holds no Prism3 brand to check against. Run Update file with Theme ticked first." <!-- src: apps/plugin/src/prune-figma.ts@"noBrand: 'Nothing removed — this file holds no Prism3 brand" -->

1. Choose **Updates**, then the **Clean up** tab. It checks the file as it opens and reads "Checking for stale items…". Nothing is deleted yet. <!-- src: apps/studio/src/state/update-file.ts@"cleanChecking: 'Checking" -->
2. The tab lists what it found as a checkbox list, in groups: Styles, Variables, Modes, Canvas labels and backdrops, Usage, Specs, Style guides, Earlier docs, Cover and Pages. <!-- src: apps/studio/src/state/update-file.ts@"cleanKind: { styles: 'Styles'".."pages: 'Pages' }"#9d2a45b3 --> Each row is one style, one collection, one mode, one set's canvas labels, one set's usage sheets, one set's spec, one table, one edited drawing, the cover or one empty page, with a second line that says why it is listed, such as "Effect style · Prism3 no longer writes it". <!-- src: apps/studio/src/state/update-file.ts@"cleanStyleLine: (kind" --> A word on the right says which kind of leftover it is: Stale, Set to None, Retired or Empty. <!-- src: apps/studio/src/state/update-file.ts@"cleanWord: { stale"#c1b29545 --> A collection's row counts its stale variables; choose its arrow to see them by name. <!-- src: apps/studio/src/state/update-file.ts@"cleanSlideNote: 'A collection"#7ae7648a --> One line at the end says what a delete does: "Deleting a style or variable unbinds any layer that uses it." <!-- src: apps/studio/src/state/update-file.ts@"cleanConsequence: 'Deleting" --> It shows only while a Styles or Variables row does. <!-- src: apps/studio/src/state/update-file.ts@"/** #4927 (owner decision (b)".."r.group === 'variables');"#5b6ad943 --> When there is nothing, it says "Nothing stale in this file." <!-- src: apps/studio/src/state/update-file.ts@"cleanNone: 'Nothing " -->
3. A row starts checked only when Prism3 is sure the item is its own. The others start unchecked, with a word after the name that says why: <!-- src: apps/studio/src/state/update-file.ts@"cleanWhy: { edited".."cleanTableEdited: 'Edited"#b9acfa35 -->
   - **Edited**: a style whose name or description was changed, a copy of one, or a style guide that was edited, moved or copied.
   - **Published**: other files may use it, and Prism3 can't see them.
   - **Not checked**: Prism3 can't tell whether it's still as Prism3 made it. For now that is every other style, every collection's variables and every mode, so one you renamed or changed is never removed by default. A style guide too old to check reads so too.

   Clear a checked row's checkbox to keep it: it stays in the list and reads "Kept · stays for a later clean-up". The checkbox at the top, **Remove** with its count, does the same for the rows with no such word. A row with one is removed only when you check it yourself. <!-- src: apps/studio/src/state/update-file.ts@"cleanHeld: 'Kept" --> A collection is kept or removed as a whole, never one variable at a time. <!-- src: apps/plugin/src/prune-figma.ts@"export const holdPrunePlan".."    styles: p.styles"#46a4d78f -->
4. Choose **Remove *N* items** to delete every checked row, or **Cancel** to stop. <!-- src: apps/studio/src/state/update-file.ts@"remove: (n: number" --> The foot counts what it removes out of everything listed, "Removing 18 of 20 items", and the tab carries the full count once the check is in. <!-- src: apps/studio/src/state/update-file.ts@"cleanFoot: (k: number" -->

What Clean up can delete: <!-- src: apps/plugin/src/prune-figma.ts@"*\n *   • VARIABLES — an `orphansOf` orphan (present in a plan-owned collection, absent from the plan)".."*     kept and named (`keptStyles`)"#dc76dbfb -->

- Variables in a Prism3 collection that the current brand doesn't emit, and only ones named under the brand's namespace. A variable you added yourself under another name stays.
- Collections that no part of the brand writes any more, when every variable in them is under the brand's namespace. An empty collection, or one holding your own variables, stays.
- Modes the brand no longer ships.
- Text, effect, paint and grid styles the brand no longer emits, when they carry Prism3's mark or the description Prism3 wrote. A style of your own is never listed, even in a folder Prism3 uses. <!-- src: apps/plugin/src/prune-figma.ts@"const theirs = new Set("#b487f62f -->
- Canvas labels beside a component set that is no longer in the file.
- An empty page a component's set moved off. Prism3 can't tell who made a page, so each starts unticked. <!-- src: apps/plugin/src/prune-figma.ts@"export const pagesWhy"#a1b23277 -->

A variable or style Prism3 wrote under **Rename**, whose name ends in "(Prism3)", is never on the list while the brand still writes the name before that suffix. <!-- src: apps/plugin/src/prune-figma.ts@"const RENAMED = / \\(".."return orphans.filter((n) => !isRenamedPlanned(n, set));\n};" -->

A style layers still use stays, and the tab names it, with how many layers use it and the first few. If Figma can't say whether a style is used, it stays too. <!-- src: apps/plugin/src/prune-figma.ts@"export const keptStyleLines"#e156682a -->

The delete works out the list again from a fresh read of the file before it deletes anything. <!-- src: apps/plugin/src/main.ts@"* `confirm: false` PREVIEWS".."* `confirm: true` DELETES"#88108fd2 -->
If a removal of usage sheets or specs fails, the tab says why and keeps the rows that stayed. When some went, it counts them. <!-- src: apps/studio/src/state/update-file.ts@"cleanFailed: (what: string"#8fea5821 --> While anything else writes to the file, **Remove *N* items** is off.

If the file changed after the tab's check, it deletes nothing and says so: "Nothing removed — the file changed after the check. Check again." <!-- src: apps/plugin/src/prune-figma.ts@"moved: 'Nothing removed — the file changed" --> Otherwise it saves a named version, then deletes. <!-- src: apps/plugin/src/main.ts@"const refusal = pruneConfirmRefusal".."catch (e) { sink.post"#728613c3 -->

After a style-guide run that found tables Prism3 no longer draws, **Clean up** lists them too, under **Style guides**, as it does the tables nobody has changed once Docs › Style guides is set to None, and **Remove *N* items** deletes them with the rest. <!-- src: apps/studio/src/state/update-file.ts@"panels: 'Usage', specs: 'Specs', tables: 'Style guides'" -->

While Docs › Cover is **None**, the tab also lists the library cover, under **Cover**. It starts unticked, since it is often the file's thumbnail, so tick it to remove it. A cover you edited stays and isn't listed, and so does one with anything in its logo slot. <!-- src: apps/plugin/src/cover-frame.ts@"export const removableCover" --> <!-- src: apps/studio/src/state/update-file.ts@"cleanCoverLine: 'Cover · set to None in Docs'," -->

While Docs keeps no usage sheets, the tab lists the usage sheets it can remove, one row for each set, named as the file names the set. <!-- src: apps/plugin/src/panel-census.ts@"/** What Clean up's panels item reads".."return { drawn: live.length, removable, sets: [...by.values()] };\n};"#567f5aae -->
Only a sheet that still holds what Prism3 drew is removed, and the rows count those alone. A sheet edited by hand stays, and so does a kept set's. <!-- src: apps/plugin/src/panel-census.ts@"export const removeUneditedPanels".."return { removed, kept, held, misses };\n};"#bb83ba8f -->
The group says so: "Sheets edited by hand stay. Choosing components in Docs draws the rest back." <!-- src: apps/studio/src/state/update-file.ts@"cleanPanelsKeep: 'Sheets" -->

**Earlier docs**: when Prism3 redraws usage sheets that somebody edited by hand, it moves the edited ones whole into a frame called "Earlier docs" at the bottom of the page and draws new ones in their place. <!-- src: apps/plugin/src/earlier-docs.ts@"export const EARLIER_NAME" --> The tab lists each of them, unticked, whatever Docs keeps. Copy out what you need, then tick the ones to remove. <!-- src: apps/studio/src/state/update-file.ts@"earlier: 'Earlier docs'"#f98b2f84 --> An agent isn't offered them.

Specs work the same way: while Docs › Specs is set to **None**, the tab lists each spec nobody has changed, and one edited by hand stays. Going back to **Chosen** finds the components you had chosen (picking a component while Docs is on **None** starts a new list instead), and the next update draws the ones that were removed. <!-- src: apps/studio/src/state/update-file.ts@"cleanSpecLine: 'Spec".."cleanSpecsKeep: 'Sheets" -->

Before it removes a usage sheet, a spec or a style guide, the tab saves a named version. <!-- src: apps/plugin/src/main.ts@"await saveVersion(figma, { run: 'panels', specs });"#142cec82 --> A copy of one that you placed elsewhere stays: Prism3 removes and redraws only the frame it drew. <!-- src: apps/plugin/src/spec-tag.ts@"export const tagIsOwn"#754acc1f -->

### When a custom mode becomes a brand

Every custom mode is a brand of its own. In a file an earlier version wrote, a custom mode was one of the modes of `color`. The next Update file with **Theme** adds it to the `brand` collection, under the mode's own name, with every appearance the file has on. <!-- src: packages/engine/brand-mode.ts@"export const modesAsBrands".."return { ...c, brand };\n  });\n};" -->
The old mode stays where it was, with the values it had, and frames set to it look as they did. <!-- src: apps/plugin/src/write-figma.ts@"export const reconcileModes".."if (!(name in modeIds"#24de2057 -->
The run log names it. <!-- src: apps/plugin/src/prune-figma.ts@"export const supersededBrandModesItem".."offers to remove"#4d0064d5 -->

To move a frame, set its `brand` mode to the brand and its `color` mode to Light or Dark. Then remove the old mode in **Clean up**.

A mode that started from Dark, in a file with Dark off, is different. Its `brand` mode shows light colors, and the old mode holds the only dark ones, so **Clean up** does not list it. <!-- src: apps/plugin/src/prune-figma.ts@"export const unmovedModesOf".."!theme.modes.includes(c.base)" -->

### When you made a mode Prism3 now writes

If you added a mode by hand, such as `dark` on `size`, and Prism3 later writes one with that name, yours is kept. It gets a number after its name, so `dark` becomes `dark-2`. Its values stay, and so do the frames set to it. <!-- src: apps/plugin/src/write-figma.ts@"export const modesAsideOf".."\n};" -->
The run log names each one. <!-- src: apps/plugin/src/rename-modes.ts@"export const handModesNote".."\n};"#9567795b -->

### When a brand is renamed or removed

Before you update, the Queue's row for variables and styles names each brand this update adds or stops writing. <!-- src: apps/studio/src/state/file-brands.ts@"export const brandChangeLines".."now.length > 0))];\n};"#6dff84a4 -->

- **You removed the only added brand.** Frames set to it change to the main brand.
- **You removed one of several.** Frames set to it keep its colors and fonts, but can take the main brand's weights, corners, control heights and motion. Its mode stays in the `brand` collection, and the run log names it.
- **You renamed a brand.** Its mode is renamed too, so frames set to it stay on it.

Every update saves a version first, so you can also go back in Figma's version history.

To rename a brand, type over its name in **Brands in this file**. <!-- src: apps/studio/src/state/file-brands.ts@"label: 'Brands in this file'" --> The next Update file that updates the theme renames that mode in the file, so frames set to it stay on it. Two brands that swap names each keep their own frames. <!-- src: apps/plugin/src/rename-modes.ts@"export const resolveModes".."];\n};"#cdd60833 --> <!-- src: apps/plugin/src/rename-modes.ts@"export const renameModes".."\n};"#66dcc653 -->

A brand you remove, and another you add, are two brands, whatever you call the second. The old one's mode stays in the file, and frames set to it stay on it. If the new one has its name, the old mode is renamed with a number after it, so that promo becomes promo-2. A value no other mode changes, such as a corner radius, goes back to the file’s own brand there. <!-- src: apps/plugin/src/rename-modes.ts@"export const resolveModes".."];\n};"#cdd60833 -->

An older file with a custom mode named like an added brand's generated high contrast works like a rename. Prism3 gives that mode a new name as the file opens, the old one with a number after it, and a note says so. Update file then renames the mode in the file. It also becomes a brand, a mode of the `brand` collection. <!-- src: packages/engine/mode-clash.ts@"export const renameClashingModes".."return { from, to, brand };"#16dc7fb2 --> <!-- src: packages/engine/emit-figma-brand.ts@"export const BRAND_COLLECTION" -->

Prism3 only knows about a change made in this panel. If a mode's name changed outside it, such as in a design.md you then open here, the mode arrives as a new one, and the old mode stays. <!-- src: apps/plugin/src/write-figma.ts@"export const reconcileModes".."if (!(name in modeIds"#24de2057 -->

To move frames off an old mode, then remove it. Removing a mode removes its values from every variable in the collection, so move the frames first: <!-- src: apps/plugin/src/prune-figma.ts@"*   • MODES of a plan".."*     guarantees a survivor, since Figma refuses to remove a collection's last mode.\n *"#979f9c19 -->

1. Choose **Updates**, with **Theme** in the Queue, and choose **Update file**. The `brand` collection gets the new mode.
2. Select each frame set to the old mode. In Figma's right sidebar, change the frame's mode for the `brand` collection to the new mode.
3. Choose **Updates**, then the **Clean up** tab. It lists the old mode by name, in **Modes**. Choose **Remove *N* items**.

## What refuses, and why

| You see | Why | What to do |
|---|---|---|
| `✗ N conflicts`, "Nothing was written." | The file holds a same-named collection or style that Prism3 did not create, or a variable of another type. <!-- src: apps/plugin/src/preflight.ts@"return `Nothing was " --> | The **Already in this file** dialog lists each conflict. Choose **Skip** or **Rename** for each, or one choice and **Apply to all**, then **Apply**. Rename adds " (Prism3)" to Prism3's copy. <!-- src: apps/studio/src/state/collisions.ts@"title: 'Already in this".."go: 'Apply'," --> |
| `✗ not applied`, "This file's brand changed since Prism3 last read it." | A teammate or an agent wrote another brand, or an undo changed it, after this panel last read the file. Nothing was written. <!-- src: apps/plugin/src/main.ts@"const BRAND_MOVED_LINE" --> | In **The file's brand changed**, choose **Load the file's brand** to see it here, with **Undo reset** to go back, or **Replace it** to write the brand on screen after a saved version. <!-- src: apps/studio/src/shell/brand-moved.ts@"export const BRAND_MOVED_COPY".."} as const;" --> |
| `✗ not applied`, "Prism3 can't tell whether this file's variables and styles are still its saved brand's" | Prism3's variables or styles changed and the file's saved brand doesn't show why: someone else may still be updating the file, or one was changed by hand. It also shows once for a file whose theme an older Prism3 or an agent's scripts wrote. Nothing was written. <!-- src: apps/plugin/src/main.ts@"const VALUES_MOVED_LINE" --> | If someone else is updating the file, choose **Cancel** and try again when they finish. Otherwise choose **Replace it** to write the brand on screen after a saved version. <!-- src: apps/studio/src/shell/brand-moved.ts@"export const BRAND_MOVED_COPY".."} as const;" --> |
| "*Name* is already running. Try again when it finishes." | Another write is already running, from the panel or an agent. *Name* is that write, as its History row names it. <!-- src: apps/plugin/src/run-guard.ts@"/** The refusal's words".."export const busyMessage" --> | Wait for it to finish. |
| "A newer release of Prism3 (…) wrote this file, so this one (…) won't change it." | Someone with a newer release of Prism3 wrote to this file. An older version would put its older values and drawings back, so it writes nothing and lists nothing as due. You can still open the file, look through it and preview Clean up. <!-- src: apps/plugin/src/build-stamp.ts@"export const newerFileMessage".."won't change it" --> | Close Prism3 and open it again to get the update. If you added it from a folder, import a newer version. Nothing in the file changed. |
| "Off until a brand loads. This file's saved brand didn't open, and writing now would put the demo brand over it." | The brand saved in this file didn't open. The drawer's **Update file** button, Clean up's delete and every other write stay off. <!-- src: apps/studio/src/main.ts@"const RESTORE_OFF_HINT" --> | Close the plugin and open it again: it reads the saved brand again as it opens. If the brand still doesn't open, import its `design.md` (the **Import a design.md** card on Start). |
| `✗ update refused`, "the file changed since the check" | Something in the file that belongs to no set moved between the check and the update. <!-- src: apps/plugin/src/update-apply.ts@"export const CHANGED_SINCE_CHECK" --> | Open **Updates** again and read the new check. |
| "It has a variant property named "…" that Prism3 didn’t make" | Someone added a variant property to a Prism3 set. An update names every variant by Prism3's own properties, so it would remove that one, and it leaves the whole set as it is instead. A set nested in it can wait too. The rest are updated. <!-- src: apps/plugin/src/update-reasons.ts@"ownAxis: (name" --> | To update the set, remove that property in Figma. To keep it, turn the set's updates off. |
| "It has a variant property named "…", and Prism3’s own "…" is missing" | Most likely someone renamed one of Prism3's variant properties. Don't delete it: several variants would be left with the same name. <!-- src: apps/plugin/src/update-reasons.ts@"renamedAxis: (name" --> | Rename the property back, then check again. |
| "the named version could not be saved" | Figma refused to save the safety version, so the update wrote nothing. <!-- src: apps/plugin/src/update-apply.ts@"res.refusedAll = `the" --> | Try again. Nothing in the file changed. If it fails again, the detail in History holds Figma's reason. |
| `nothing built — set '…' on this page varies by different axes and was left as it is` | A set with that name already exists on the page, built with different options. <!-- src: apps/plugin/src/main.ts@"? [`nothing built — " --> | Rename or move the existing set. |
