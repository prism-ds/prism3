# Update a Figma file

<!-- DRAFT for owner review (#2637, lane 4; rewritten around Update file for #3264). Every factual claim cites its source in an HTML comment of the form `src: path@"first line".."last line"`, naming the cited lines by their text rather than their numbers (#4455), and a claim that quotes nothing carries the cited block's fingerprint (`src: path@"…".."…"#1a2b3c4d`, #3417), and `lint-guide-claims.ts` checks each one still holds what the claim quotes. -->

Every write Prism3 makes to a Figma file goes through **Update file**. <!-- src: apps/studio/src/state/update-file.ts@"button: 'Update file" -->
It is the filled button at the right of the plugin's top bar, and it opens a checklist: you tick what to write, and the plugin writes it in one run. <!-- src: apps/studio/src/shell/bar.ts@"const want = order.filter"#d91b8a4a --> <!-- src: apps/studio/src/shell/update-file.ts@"/**\n * Update file (#2909 IA v2 phase 1, plugin only): the top bar's one global action and the overlay it opens, with two".."* overlay shows the "#84faa64c -->
It is in the Figma plugin only: the web Studio has no file to write to. <!-- src: apps/studio/src/shell/bar.ts@"/** Update file, the"#1bd757c2 -->

A file that people already work in holds things Prism3 did not make: your own variables and styles, hand edits on components, instances placed across other files. This guide covers what each part of Update file writes, how it treats that work, and how to check a change before it happens.

The plugin writes to whichever file it is open in. Try a change on a duplicate of the file first when you can, and if a change goes wrong, restore an earlier version from the file's version history in Figma.

## What Update file holds

The button shows a count beside its label: everything a run would change right now. Its name spells the count out, such as "Update file, 7 to add, 3 due", with ", theme" added when the brand you hold differs from the file's, and ", style guides" while Style guides is listed. <!-- src: apps/studio/src/state/update-file.ts@"badgeName: (p: BadgeParts".."p.guides ? 'style guides'" -->

Choose **Update file** to open the dialog. It has two tabs, **Update** and **Clean up**, and opens on **Update**. While it reads the file, it says "Checking the file…". <!-- src: apps/studio/src/state/update-file.ts@"tabUpdate: 'Update',".."checking: 'Checking " -->

The **Update** tab lists these items, in this order:

| Item | What it writes | Ticked when the dialog opens |
|---|---|---|
| **Set up file** | The pages, the templates and the style-guide cells, and the cover while Docs has it on. Listed for a file that isn't set up yet, and for a set-up file that lacks something setup builds, such as a deleted template. See [Set up a file](file-setup.md). <!-- src: apps/studio/src/state/update-file.ts@"setup: 'Set up file'".."setupSub: 'The pages" --> | On a file that isn't set up yet. On a set-up file, it starts unticked and names what is missing. <!-- src: apps/studio/src/state/update-scope.ts@"export const defaultTicks".."};"#44074459 --> <!-- src: apps/studio/src/state/update-file.ts@"/** #3467 (Q3 A): whether the checklist offers".."export const setupOfferedOf"#e11e3db2 --> |
| **Theme** | The brand's variables and styles. Layers bound to them restyle at once. See [Write the theme to a Figma file](apply-a-theme.md). <!-- src: apps/studio/src/state/update-file.ts@"theme: 'Theme',".."themeSub: 'The brand" --> | When the file's variables differ from the brand, or the file isn't set up yet. Otherwise it reads "Up to date". <!-- src: apps/studio/src/state/update-file.ts@"themeCurrent: 'Up to" --> |
| **Components** › **To add** | The sets chosen in the Components area, and each family's usage panel, beside its lead, once usage panels are added in Docs. See [Build components](build-components.md). <!-- src: apps/studio/src/state/update-file.ts@"components: 'Components".."toAddSub: (n: number" --> | Every set listed runs |
| **Components** › **Due** | The sets in the file that are out of date, updated in place. See [Update sets in place](#update-sets-in-place). <!-- src: apps/studio/src/state/update-file.ts@"due: 'Due',\n  dueSub: (n: number): string => `${plural(n)} to update in place. Ticked by default.`,".."updateStep: 'Update " --> | Yes |
| **Components** › **Can’t update yet** | Nothing. A due set the check blocks is listed here with the reason and, where Studio or Figma offers one, the step that clears it. <!-- src: apps/studio/src/state/update-file.ts@"blocked: 'Can’t update" --> | No |
| **Components** › **Usage panels** | A usage panel beside each set in the file that has none, once usage panels are added in Docs › Usage panels with **Add *N* panels to file**. A new file has none added. <!-- src: apps/studio/src/shell/documentation.ts@"panelsAdd: (n: number" --> Each is drawn beside its set, and sets move apart to make room; no member changes. <!-- src: apps/studio/src/state/update-file.ts@"panels: 'Usage panels',\n  panelsTick".."panelsSome: (n: number"#6ec975f0 --> Past six sets, <!-- src: apps/studio/src/state/update-file.ts@"/** #3137 Q3137.5 A:".."export const PANELS_INLINE"#17a0fec4 --> the names sit under "Show the 8 sets". <!-- src: apps/studio/src/state/update-file.ts@"panelsShow: (n: number" --> A set already queued to add or due is left out, because its own run draws its panel. <!-- src: apps/studio/src/state/update-scope.ts@"/** #3137 Q3137.1 A: the sets".."};"#4f997d60 --> | Yes, <!-- src: apps/studio/src/state/update-scope.ts@"export const defaultTicks".."return { setup: fresh"#44074459 --> with one tick for the group, such as "Draw 3 usage panels". <!-- src: apps/studio/src/state/update-file.ts@"panelsTick: (n: number" --> |
| **Components** › **Kept edits** | A set whose hand edits hold back changes, with each change it holds back and its own **Hand edits** choice. <!-- src: apps/studio/src/state/update-file.ts@"kept: 'Kept edits',\n  keptSub: (n: number): string => `${plural(n)} ${n === 1 ? 'holds' : 'hold'} hand edits over changes Prism3 makes. Each stays here until Overwrite or Accept as baseline is chosen for it.`," --> | Only when its choice is **Overwrite** or **Accept as baseline** |
| **Style guides** | The token tables, drawn with the settings in Docs. See [Build style guides](style-guides.md). <!-- src: apps/studio/src/state/update-file.ts@"guides: 'Style guides".."guidesSub: 'Drawn with" --> The row says how many tables it will draw, such as "2 tables". <!-- src: apps/studio/src/state/update-file.ts@"guidesCount: (n: number" --> Listed while there are tables you added in Docs that it hasn't drawn since, or a table the file holds no longer matches its tokens, such as after a theme change, so a new file with nothing added doesn't have it. <!-- src: apps/studio/src/state/style-guides.ts@"export const guidesQueuedOf".."export const guidesDrawOptions"#9bbbda29 --> | Whenever it is listed <!-- src: apps/studio/src/state/update-scope.ts@"export const guidesTickedOf"#4c496a7e --> |

<!-- src: apps/studio/src/state/update-scope.ts@"/** The ticks the checklist".."return { setup: fresh, theme: fresh \u007c\u007c themeDueOf(live), guides: guidesTickedOf(guides), panels: panelSetsOf(catalog, f, queue).length > 0, update: new Set(dueSetsOf(catalog, f)), handEdits: 'keep', kept: new Map() };\n};" -->

A file that isn't set up opens with "This file isn't set up for Prism3 yet. This first update sets it up." Otherwise the dialog opens with "Tick what to write. Untick what should wait." <!-- src: apps/studio/src/state/update-file.ts@"leadFresh: 'This file".."lead: 'Tick what to " -->

## Run it

1. Choose **Update file** in the top bar.
2. Tick what to write and untick what should wait. To leave a set out of **To add**, choose its remove button (×), or **Remove all**. <!-- src: apps/studio/src/state/update-file.ts@"removeSet: (name: string".."removeAll: 'Remove all" -->
3. Choose **Update file**. On a file that isn't set up yet, the button reads **Set up and update**. <!-- src: apps/studio/src/state/update-file.ts@"go: 'Update file',".."goFresh: 'Set up and" -->

The dialog closes and the run starts. The steps run one at a time: Set up file, Theme, the update in place, To add, then Style guides. The update in place runs before To add, though To add is listed first. <!-- src: apps/studio/src/state/update-file.ts@"export const STEP_ORDER"#d0a2a83c --> One exception: when the run draws usage panels in a file that lacks the template they are drawn from, To add runs first and builds the sets that template is made from. <!-- src: apps/studio/src/state/update-file.ts@"#4809: THE USAGE PANELS' PREREQUISITES".."return queued.length ?"#572bb6d9 --> On a file's first run, with Theme ticked, the run then ends by drawing the cover and About this library. <!-- src: apps/studio/src/state/update-file.ts@"export const stepsOf"..": k === 'cover' ? !f"#8b3ee75b -->

While it runs, the button reads **Updating**. The status strip at the foot of the panel says which step and set it is on. When the run ends, the strip goes, and the Activity row above it says how the run went, such as "Theme applied" or "File updated", and how long it took. <!-- src: apps/studio/src/state/update-file.ts@"busy: 'Updating'," --> <!-- src: apps/studio/src/state/status-strip.ts@"done: { setup: 'File".."fileUpdated: 'File updated" -->
Each step's full result goes to its row in the Activity drawer.

Choose **Update file** again during a run to follow it: "Step 2 of 4 · Theme", each set being updated, and a button to stop, such as "Stop after Button". The set being written finishes, and the rest are left as they were. <!-- src: apps/studio/src/state/update-file.ts@"running: (step: string" --> <!-- src: apps/studio/src/state/status-strip.ts@"stopAfter: (what: string".."stopping: (what: string" -->

If a step fails, the dialog opens next time with "The last update stopped at" and the step and its reason. <!-- src: apps/studio/src/state/update-file.ts@"stopped: (step: string" -->

If the update writes every set and some still differ from the plan, the run goes on to its next step and ends as a warning: it counts the sets written and those still "to check". Activity names what differs in each set to check. A set that stopped or was not updated still ends the run. <!-- src: apps/plugin/src/update-apply.ts@": failed.length ? `⚠" -->

## The rules every write follows

- **Check first, write second.** The theme step reads everything it will touch before its first write, and writes nothing if anything conflicts, unless you choose Skip or Rename for each conflict. <!-- src: apps/plugin/src/apply-theme.ts@"// THE COLLISION CHOICE".."async () => {"#68cece4a --> <!-- src: apps/plugin/src/preflight.ts@"export const preflightApply".."};"#328537d5 -->
- **Prism3 changes only what Prism3 made.** Each collection, style and component Prism3 creates carries a mark saying so, and later runs read that mark before changing anything. <!-- src: apps/plugin/src/provenance.ts@"/**\n * The OWNERSHIP MARK — what says \"Prism3 wrote this style\" in the file itself (#1884, #506 case c).".."} catch { /* best-effort: see the module header */ }\n};"#dce1a9a1 --> <!-- src: apps/plugin/src/preflight.ts@"* Each item is judged"#f83b8069 -->
- **Nothing is deleted unless you ask.** The **Update** tab deletes only a font weight variable the brand no longer uses, and the result names it (see [Write the theme to a Figma file](apply-a-theme.md#writing-it-again)). Removing anything else the brand no longer uses is the **Clean up** tab, and it shows what it will delete before it deletes. <!-- src: apps/studio/src/state/update-file.ts@"tabUpdate: 'Update',".."tabClean: 'Clean up'" -->
- **One write at a time.** While any write runs, every other write is refused, whether the panel or an agent asked. <!-- src: apps/plugin/src/run-guard.ts@"/**\n * ONE WRITE AT A TIME, FILE-WIDE (#3697 R7, owner decision 2026-11-12; was one run per operation, #1957).".."*/"#802b70d3 -->

## Update sets in place

When the brand changes after a set is built, or a newer Prism3 draws a set differently, the set is due. **Due** lists each one, ticked, with the reason, such as "Due · its settings changed" or "Engine update: Prism3 draws components differently". <!-- src: apps/studio/src/state/update-file.ts@"dueWhy: (d: Extract<"..": d.reason === 'executor" -->

As the dialog opens, the plugin checks each due set and writes nothing. While it reads the file, the dialog's foot says "Reading this file…". Then the foot counts the sets as they're checked, for example "Checked 7 of 20 sets". <!-- src: apps/studio/src/state/update-file.ts@"checkReading: 'Reading".."checkedOf: (done: number" --> The set being checked reads "Checking…". <!-- src: apps/studio/src/state/update-file.ts@"checkingSet: 'Checking" --> Each checked set says what would change, such as "4 of 12 members change · 1 kept and marked deprecated · 2 edited by hand", or "No member changes". <!-- src: apps/studio/src/state/update-file.ts@"/** #3421 (DRAFT, Q3421"..": c.upToDate ? 'No member" -->
A set built before Prism3 kept a record of what it drew is "not checked yet". Choose **Check *N* sets** to check them; any that would change join **Due**. <!-- src: apps/studio/src/state/update-file.ts@"unrecorded: (n: number".."checkUnrecorded: (n:" -->

When a ticked set carries hand edits, a **Hand edits** choice appears beside the buttons: <!-- src: apps/studio/src/state/update-file.ts@"handEdits: 'Hand edits".."handChoice: { keep: " -->

- **Keep**, the default: each edit stays. A set whose edits hold back changes is listed under **Kept edits** until you choose **Overwrite** or **Accept as baseline** for it. <!-- src: apps/studio/src/state/update-file.ts@"keep: 'Keep: each edit" -->
- **Overwrite**: the update writes Prism3's values over your edits.
- **Accept as baseline**: your edits become the values later updates compare against.

If the update passes changes on to files that use this library, a callout above the button counts them by what they do to those files, for example "12 changes reach files that use this library: 8 break their instances (Button), 4 are retired (Select)." **Show the changes** lists each one in a short box that scrolls, and the button reads "Update, including *N* library changes". The changes reach those files at the next library publish. <!-- src: apps/studio/src/state/update-file.ts@"goLibrary: (n: number".."*  head row so a folded" -->

Before its first write, the update saves a named version in the file's version history: "Saves a version first. If Figma refuses the save, nothing is written." <!-- src: apps/studio/src/state/update-file.ts@"saves: 'Saves a version" -->

The update writes exactly what the check read. If the file changed in between, it writes nothing and says so in Activity, under `✗ update refused`: "Nothing was updated: the file changed since the check." <!-- src: apps/plugin/src/update-apply.ts@"export const applyVerdict".."const lines = [`Nothing" -->
Open **Update file** again to check afresh. <!-- src: apps/studio/src/state/update-file.ts@"button: 'Update file" -->

### What an update keeps

| In the file | What the update does |
|---|---|
| The set and each variant | Kept, with the same ids, so every instance of it, in this file or one that uses it as a library, still points at it. <!-- src: apps/plugin/src/update-apply.ts@"* ── WHAT IS KEPT, ALWAYS".."* member is configured"#cb1e78db --> |
| A hand edit on a variant | Kept by default, and reported again on the next check. <!-- src: apps/plugin/src/update-apply.ts@"*\n *   hand edits         kept and reported (Q1). A node a designer edited keeps every field of its own, and its"#2863d9bd --> The **Overwrite** choice writes over it instead. <!-- src: apps/studio/src/state/update-file.ts@"handChoice: { keep: " --> |
| An icon you swapped inside a variant, such as the brand's own check in place of Prism3's | Kept, like any other hand edit, and reported on the next check. <!-- src: apps/plugin/src/member-baseline.ts@"// By name (v3): the".."sig.main = m?.parent"#9be7affb --> |
| A variant the brand dropped | Kept in the set and marked deprecated, with its name recorded. Never deleted. <!-- src: apps/plugin/src/update-apply.ts@"*                      record keeps".."*   dropped members "#bc79ac24 --> |
| A variant Prism3 did not build | Skipped. <!-- src: apps/plugin/src/update-apply.ts@"*   unstamped       "#833d0bf0 --> |
| A variant whose layer structure was edited | Skipped whole, because its parts can no longer be matched one by one. <!-- src: apps/plugin/src/update-apply.ts@"*   structural edit "#488f7db7 --> |
| A hand edit on a variant, such as a recolor, when the update adds, removes or retypes a layer in that variant | Skipped whole, and the set's updates turn off. <!-- src: apps/plugin/src/update-apply.ts@"if (s.restructured &"#04ebeceb --> The **Overwrite** choice writes it instead. <!-- src: apps/studio/src/state/update-file.ts@"handChoice: { keep: " --> |
| A set that would collapse when an option is removed | Refused, because those variants could not stay in the set, and deleting them is never the default. <!-- src: apps/plugin/src/update-apply.ts@"*   structural edit ".."*   collapse        "#db53431a --> |

One undo reverts the whole update. If a run stops partway, the finished sets are current and the rest are still due; running Update file again finishes them. <!-- src: apps/plugin/src/update-apply.ts@"* two axis lists at ".."* it. One undo reverts"#04be1a16 -->

To bring variants Prism3 did not build under its updates, an agent can claim them once with `adopt-members`, through the [agent link](agent-link.md). That command writes plugin data only, no design changes, and the panel has no control for it. <!-- src: apps/plugin/src/agent-protocol.ts@"export const AGENT_COMMANDS" -->

### Updates off

A set can have its updates off. Update file then leaves it as it is, and every hand edit on it stays where you left it. Activity says so, for example "Button: left as it is. Updates off." <!-- src: apps/plugin/src/updates-off.ts@"left: (set: string):" -->
Such a set is never due, and once the whole file has been read, the count on the button leaves it out. Right after the file opens, the count can include it for a moment. <!-- src: apps/plugin/src/as-built-ledger.ts@"for (const id of present) if"#222872f0 -->

Updates turn off by themselves only when an update can't apply around a set's hand edits: it had to skip a member whole for them, such as one with a layer you added. The rest of the set is still updated in that run. <!-- src: apps/plugin/src/update-apply.ts@"try { writeUpdatesOff"#ef6ef842 -->
An ordinary hand edit, such as a recolor, stays a hand edit, and the set keeps updating, unless an update changes that variant's layers. <!-- src: apps/plugin/src/update-apply.ts@"if (s.restructured &"#04ebeceb -->

To turn a set's updates off yourself, choose **Turn off updates** on its row under **Due**. <!-- src: apps/studio/src/state/update-file.ts@"turnOff: 'Turn off updates" -->
A set whose updates are off is listed under **Updates off** in the dialog. <!-- src: apps/studio/src/state/update-file.ts@"off: 'Updates off',\n  offReason: 'Turned off when an update couldn’t apply around your edits.'," --> When the update turned it off, its row adds "Turned off when an update couldn’t apply around your edits." <!-- src: apps/studio/src/state/update-file.ts@"offReason: 'Turned off" -->
Choose **Turn updates back on** to hand it back. <!-- src: apps/studio/src/state/update-file.ts@"turnOn: 'Turn updates" --> That writes nothing to the set but the setting: the next Update file checks it as it checks any other set, and Keep still holds your edits until you choose otherwise. <!-- src: apps/plugin/src/main.ts@"writeUpdatesOff(set,"#c00ec9d7 -->

The setting is kept in the file, on the set, so it holds when the file is opened again. <!-- src: apps/plugin/src/updates-off.ts@"export const UPDATES_OFF_KEY"#eb506b52 -->

## Remove what the brand no longer uses

When a brand drops a mode, a ramp step or a text style, the old one stays in the file until you remove it. The **Clean up** tab does that, and it always shows you what it found first: "Things Prism3 wrote earlier and no longer writes. Update file doesn’t remove them." <!-- src: apps/studio/src/state/update-file.ts@"cleanLead: 'Things Prism3" -->

1. Choose **Update file**, then the **Clean up** tab. It checks the file as it opens and reads "Checking for stale items…". Nothing is deleted yet. <!-- src: apps/studio/src/state/update-file.ts@"cleanChecking: 'Checking" -->
2. The tab lists what it found as one row per kind, such as "Variables · 12", each one closed. <!-- src: apps/studio/src/state/update-file.ts@"cleanRow: (kind: string".."furniture: 'Canvas labels and backdrops'," --> Open a row to see its names: variables and modes by collection, styles by kind. <!-- src: apps/studio/src/state/update-file.ts@"export const cleanRowsOf".."return rows;\n};"#cb8f8aeb --> One line under the rows says what a delete does: "Deleting a style or variable unbinds any layer that uses it. Nothing outside this theme is touched." <!-- src: apps/studio/src/state/update-file.ts@"cleanConsequence: 'Deleting" --> It shows only while a Styles or Variables row does. <!-- src: apps/studio/src/state/update-file.ts@"/** #4927 (owner decision (b)".."r.kind === 'variables');"#89b494fe --> When there is nothing, it says "Nothing stale in this file." <!-- src: apps/studio/src/state/update-file.ts@"cleanNone: 'Nothing " -->
3. Choose **Remove *N* items** to delete everything listed, or **Close** to stop. <!-- src: apps/studio/src/state/update-file.ts@"remove: (n: number" --> <!-- src: apps/studio/src/state/update-file.ts@"  close: 'Close'," --> The count covers every row. <!-- src: apps/studio/src/shell/update-file.ts@"const n = (p.preview".."foot.push(del);"#1cbffd53 -->

*[Screenshot placeholder: the Clean up tab with its rows and Remove button.]*

What Clean up can delete: <!-- src: apps/plugin/src/prune-figma.ts@"*\n *   • VARIABLES — an `orphansOf` orphan (present in a plan-owned collection, absent from the plan)".."*     surviving `display"#6e2fac9a -->

- Variables in a Prism3 collection that the current brand no longer emits, and only ones named under the brand's namespace. A variable you added yourself under another name stays.
- Collections that no part of the brand writes any more, when every variable in them is under the brand's namespace. An empty collection, or one holding your own variables, stays.
- Modes the brand no longer ships.
- Text, effect, paint and grid styles the brand no longer emits, when they sit in a style group the brand still uses. A style in a group of your own stays.
- Canvas labels beside a component set that is no longer in the file.

A variable or style Prism3 wrote under **Rename**, whose name ends in "(Prism3)", is never on the list while the brand still writes the name before that suffix. <!-- src: apps/plugin/src/prune-figma.ts@"const RENAMED = / \\(".."return orphans.filter((n) => !isRenamedPlanned(n, set));\n};" -->

The delete works out the list again from a fresh read of the file before it deletes anything. <!-- src: apps/plugin/src/main.ts@"* `confirm: false` PREVIEWS".."* `confirm: true` DELETES"#88108fd2 -->
If the list is not the one the tab showed, or the file does not hold the brand in the panel yet, it deletes nothing. Otherwise it saves a named version, then deletes. <!-- src: apps/plugin/src/main.ts@"const refusal = pruneConfirmRefusal".."catch (e) { sink.post"#40ecfc79 -->

After a style-guide run that found tables Prism3 no longer draws, **Clean up** lists them too, as a **Style-guide tables** row, and **Remove *N* items** deletes them with the rest. <!-- src: apps/studio/src/state/update-file.ts@"panels: 'Usage panels', tables: 'Style-guide tables'" -->

While Docs has no usage panels added, **Clean up** lists the usage panels it can remove as a **Usage panels** row. Opened, the row counts the usage panels already in the file: "4 usage panels already in this file." <!-- src: apps/studio/src/state/update-file.ts@"cleanPanels: (n: number" -->
Only a panel that still holds what Prism3 drew is removed, and the row counts those alone. A panel edited by hand stays. <!-- src: apps/plugin/src/panel-census.ts@"export const panelsCleanCount".."return { removed, kept, misses };\n};"#897bd95b --> <!-- src: apps/studio/src/state/update-file.ts@"if (o.panels) add('panels', o.panels.removable"#736ba912 -->
The row says so: "Panels edited by hand stay. Adding usage panels in Docs draws them back." <!-- src: apps/studio/src/state/update-file.ts@"cleanPanelsKeep: 'Panels" -->

### When a mode is renamed

Prism3 never renames a mode in a file, and that includes a custom mode renamed in **Custom mode name**. <!-- src: apps/studio/src/domains/brand.ts@"const nm = textField" -->
The renamed mode arrives as a new mode beside the old one. The old mode keeps the values it last had, and frames set to it still show them. <!-- src: apps/plugin/src/write-figma.ts@"export const reconcileModes".."if (!(name in modeIds"#ffc2b3a2 -->
Removing a mode removes its values from every variable in the collection, so move the frames first: <!-- src: apps/plugin/src/prune-figma.ts@"*   • MODES of a plan".."*     guarantees a survivor, since Figma refuses to remove a collection's last mode.\n *"#979f9c19 -->

1. Choose **Update file**, with **Theme** ticked, and run it. The file gets the new mode.
2. Select each frame set to the old mode. In Figma's right sidebar, change the frame's mode for that collection to the new mode.
3. Choose **Update file**, then the **Clean up** tab. It lists the old mode by name. Choose **Remove *N* items**.

## What refuses, and why

| You see | Why | What to do |
|---|---|---|
| `✗ N conflicts`, "Nothing was written." | The file holds a same-named collection or style that Prism3 did not create, or a variable of another type. <!-- src: apps/plugin/src/preflight.ts@"return `Nothing was " --> | The **Already in this file** dialog lists each conflict. Choose **Skip** or **Rename** for each, or one choice and **Apply to all**, then **Apply**. Rename adds " (Prism3)" to Prism3's copy. <!-- src: apps/studio/src/state/collisions.ts@"title: 'Already in this".."go: 'Apply'," --> |
| "*Name* is already running. Try again when it finishes." | Another write is already running, from the panel or an agent. *Name* is that write, as its Activity row names it. <!-- src: apps/plugin/src/run-guard.ts@"/** The refusal's words".."export const busyMessage" --> | Wait for it to finish. |
| "Off until a brand loads. This file's saved brand didn't open, and writing now would put the demo brand over it." | The brand saved in this file didn't open. The dialog's **Update file** button, Clean up's delete and every other write stay off. <!-- src: apps/studio/src/main.ts@"const RESTORE_OFF_HINT" --> | Close the plugin and open it again: it reads the saved brand again as it opens. If the brand still doesn't open, import its `design.md` (brand menu › **Import design.md…**). |
| `✗ update refused`, "the file changed since the check" | Something in the file moved between the check and the update. <!-- src: apps/plugin/src/update-apply.ts@"export const CHANGED_SINCE_CHECK" --> | Open Update file again and read the new check. |
| "the named version could not be saved" | Figma refused to save the safety version, so the update wrote nothing. <!-- src: apps/plugin/src/update-apply.ts@"res.refusedAll = `the" --> | Try again. Nothing in the file changed. If it fails again, the detail in Activity holds Figma's reason. |
| `nothing built — set '…' on this page varies by different axes and was left as it is` | A set with that name already exists on the page, built with different options. <!-- src: apps/plugin/src/main.ts@"? [`nothing built — " --> | Rename or move the existing set. |
