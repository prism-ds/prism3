/**
 * THE AGENT LINK'S ONE PROTOCOL — the command and result envelopes an agent uses to drive this plugin.
 *
 * "The plugin does the writing, the agent does the triggering and reading of the output." An agent sends a
 * COMMAND ENVELOPE; the running plugin (with its owner's agent link switched on) runs it through the SAME
 * main-thread handler the UI's button reaches, and answers with a RESULT ENVELOPE. Two transports carry
 * these envelopes and neither adds a field of its own:
 *
 *   · the FILE MAILBOX (`agent-link.ts`) — the envelopes travel through the file's root shared plugin data,
 *     so a cloud agent whose only Figma access is the hosted MCP's `use_figma` can reach the plugin;
 *   · the LOCAL DESKTOP BRIDGE (`agent-bridge-relay.ts`, `tools/figma-bridge/`) — the same envelopes over a
 *     localhost WebSocket, for a Claude Code session on the owner's machine.
 *
 * CONTEXT-NEUTRAL, like `messages.ts`: pure data and pure functions, type-only imports, so it compiles
 * under BOTH tsconfigs (main = no DOM, ui = no plugin API) and the Node-side agent tools import it too.
 * The agent-side `use_figma` snippets are GENERATED from the constants below (`apps/plugin/agent-snippets.ts`),
 * so a key name lives in exactly one place.
 *
 * VERSIONED. `v` is `AGENT_PROTOCOL_VERSION`; a command at any other version is answered with a failed
 * result (`bad-version`), never run and never ignored. Bump it when an envelope field changes meaning or
 * a command's args change shape; adding a command does not bump it (an older plugin answers the new one
 * with `unknown-command`, which is the correct answer).
 *
 * THE MAILBOX HAS A REVISION OF ITS OWN (#4747, the owner's option A, 2026-12-07): `MAILBOX.version`, carried as
 * `mailbox` on an inbox entry its send script wrote and on the result the plugin stores for it. It moves when the
 * mailbox's keys change meaning, not when a command does. Revision 2 is the read-ack: a full `read` of a result that
 * carries `mailbox: 2` removes its entry from `inbox`, and the plugin then clears that result. It is not a bump of
 * `v`, because `v` is the command envelope's and both transports send it: a raised `v` would make every plugin answer
 * an older script's commands `bad-version`, and an older plugin a newer script's, which is the loss option A rules out.
 * An entry with no `mailbox` field is revision 1, and the plugin keeps its result as before, until retention drops it.
 *
 * STOPPED BY A PERSON (#4992 S5, board B9; the owner's decision on #4932, 2026-12-05). A person can stop an agent's run
 * from the plugin's Updates drawer. A run that stops short for it answers with `stopped: { by: 'person', at }` on its
 * result envelope, beside the verdict that says how far it got. It is an added field, not a new error code: the run did
 * work, and its verdict and data are the agent's record of it.
 *
 * NEVER SILENCE. Every command that carries a usable `id` gets a result: an unknown `cmd`, a bad version,
 * malformed args and a handler that threw are all FAILED RESULTS carrying an `error`. The one thing that
 * cannot be answered by id is an entry with no usable id, and the mailbox reports those on its link record
 * (`inboxError`) instead.
 *
 * NO EVAL IN THE RELEASE BUILD. A command is data mapped to a handler by name (`agent-dispatch.ts`). A dev build adds
 * `run-code` (#2544), which runs its `code` in the main thread, and `scan-facts` (#2853), the file facts scan a step at
 * a time; `lint-release-bundle.ts` keeps both out of `release/`.
 */
import type { RunCodeArgs } from './dev-commands';
import type { BrandInput } from '@prism3/engine';
import type { MainToUi, StyleGuideOptions } from './messages';
import type { OverrideChange } from './set-override';
import { misplacedArg, unknownArgs } from './agent-args';

/** The protocol revision. See the header for when it moves. */
export const AGENT_PROTOCOL_VERSION = 1;

/** Every command this plugin answers, one a line and sorted, so two PRs that each add one seldom touch the same line (#6150).
 *  On a conflict here, keep every command from both sides, in order. Stable ids: renaming one is a breaking change for
 *  every agent that sends it, so it is a version bump, not an edit. */
export const AGENT_COMMANDS = [
  'activity',
  'add-queue',
  'adopt-members',
  'annotate',
  'apply-theme',
  'audit-frames',
  'build-components',
  'capture-baseline',
  'component-keys',
  'context',
  'docs-select',
  'draw-specs',
  'file-setup',
  'inspect',
  'panels-add',
  'panels-clean',
  'prune',
  'readback',
  'rename-layers',
  'restyle-text',
  'set-layout',
  'set-override',
  'set-properties',
  'set-text',
  'size-usage',
  'snapshot',
  'status',
  'stop-run',
  'style-guide',
  'style-guide-select',
  'swap-instances',
  'update-components',
  'update-file',
  'updates-off',
] as const;
/** #3147 Phase 2a: the commands that only read nodes (`agent-reads.ts`). They post no verdict: like `status`, their value
 *  is their `data`. Each writes nothing to the file, which `test-agent-link.ts` and `test-agent-bridge.ts` assert. */
export const READ_COMMANDS = ['inspect', 'component-keys', 'audit-frames', 'snapshot', 'activity', 'context', 'size-usage'] as const;
/** #5316 (#3147 Phase 2b): the commands that write listed nodes through the shared write guard (`agent-write-guard.ts`).
 *  Like the reads they post the agent no verdict (Q3147.14 A's proposal, §3): the facts are their `data`. Unlike the reads
 *  they write, so `context` lists them as writes; and since #5329 the panel's Activity row gets a verdict of their run.
 *  The list lives in `run-guard.ts` (#5329), which the studio's web bundle reads through `agent-run-notice.ts`: held
 *  there, it keeps this file out of that bundle (`apps/studio/vercel-ignore.sh`). */
export { NODE_WRITE_COMMANDS, type NodeWriteCmd } from './run-guard';
/** #2530: the commands `parseCommand` does not parse (`dev-commands.ts`; #2853 `scan-facts.ts`). Named here for the TYPES
 *  only: `parseCommand` answers them `unknown-command`, and the dispatcher accepts each in a branch of its own. `run-code`
 *  is dev-only, in a `PRISM3_DEV &&` branch, so a release build neither lists nor runs it. `scan-facts` ships in every
 *  build since #2075 S2 (owner decision Q-SA11 A). */
export type DevCmd = 'run-code' | 'scan-facts';
/** #2853: the file facts scan's name (`scan-facts.ts`), here so the engine's reference emitter can name it without
 *  importing main-thread code. It writes nothing, so `context` lists it as a read. */
export const SCAN_FACTS = 'scan-facts' as const;
export type AgentCmd = (typeof AGENT_COMMANDS)[number] | DevCmd;

/** Each command's `args`, exactly as the UI sends the matching message (`messages.ts` `UiToMain`). */
export type AgentArgs = {
  /** Engine version, plugin build, the file's themed state, and which transports are listening. */
  status: Record<string, never>;
  /** A full `BrandInput`, as the UI's Apply sends it. #4994: `collisions` are Apply's choices for the variables and styles
   *  a refused apply named as already in the file under another owner, each `skip` or `rename`, keyed by each entry's `key`
   *  in that refusal's `data.conflicts`. One not given is refused again, as in the panel, and that refusal's `data.chosen`
   *  holds the choices already used, to send back with the new one. */
  'apply-theme': { input: BrandInput; collisions?: Record<string, 'skip' | 'rename'> };
  /** A `componentDefs` id; absent means Button, as for the UI message. */
  'build-components': { def?: string };
  /** The page scaffold + the two template assets. No payload. */
  'file-setup': Record<string, never>;
  /** The color style-guide tables (#259) — every field optional, as the panel's Customize options. `tables` draws only
   *  the tables named, by key; a title is refused (#5404). */
  'style-guide': StyleGuideOptions;
  /** `confirm: false` previews, and its result carries a `previewHash`. `confirm: true` deletes, and must echo that
   *  `previewHash` (#3697 R6); a named version is saved first. Stale means stale for the brand the file holds, not for
   *  `input`, which is accepted and not read (#5262). */
  prune: { input: BrandInput; confirm: false } | { input: BrandInput; confirm: true; previewHash: string };
  /** The boot read-back (`seed-info`) plus a census of every component page. Read-only. */
  readback: Record<string, never>;
  /** #2265: the in-place update. `confirm: false` (or absent) checks and writes nothing, and its result carries a
   *  `previewHash`; `confirm: true` applies the update that check described, and must echo that `previewHash`
   *  (PR 2). The plugin reads the file again and refuses when it no longer hashes the same. With no `def` it is an
   *  alias of `update-file`: the same args, check, result data (`updateFile`) and verdict. */
  'update-components': { def?: string; confirm: false; choices?: UpdateChoiceArgs } | { def?: string; confirm: true; previewHash: string; choices?: UpdateChoiceArgs };
  /** #4994: the Updates drawer's Update file for the sets in the Queue's Components · out of date group, planned by the
   *  panel's own rules: the sets that group lists (plus the Usage panels group), checked as the drawer checks them,
   *  against the file's stored brand (Theme alone is compared with the brand on the panel's screen). `confirm: false` (or
   *  absent) writes nothing; its result data `updateFile` carries { mode: check, previewHash, updates, groups { setup (the Set up file row: missing on a file not set up, incomplete on one that lacks something it builds, else null),
   *  theme (the Theme row: brand, the file doesn't hold the brand on the panel's screen, which a person may not have saved, so ask
   *  before `apply-theme` writes the file's own over it; engine, it does, and this Prism3 writes it another way; fonts, a font Theme's last run lacked can be used now; setup, the file isn't
   *  set up; else null; with no panel brand yet, the file's own is compared), toAdd, due,
   *  blocked, kept, off, notChecked, panels, guides (style-guide table keys), specs (component ids), cover (missing or stale once a cover is added, else null; on a file not set up, file-setup draws it) }, due: { <set>: why }, sets: each set as the check reads it, missing,
   *  refused }. `confirm: true` must echo that `previewHash`, checks again and refuses when the file moved, then updates
   *  the `updates` sets as the panel's Update file does, then draws the tables `groups.guides` lists with Docs' saved options, then the specs `groups.specs` lists. `choices` are `update-components`' (default: keep hand edits); a Kept edits
   *  set joins the run when `choices.sets` gives it overwrite or accept, as its own choice does in the drawer, so send the
   *  same `choices` to the check and its confirm. It runs nothing else in the Queue: File, Theme and Components ·
   *  added are `file-setup`, `apply-theme` and `build-components`. #5006: while usage panels are
   *  added and the file has no `_Doc-block` and lacks sets it is made from, the drawer builds those first; this does not,
   *  so it leaves the Usage panels group out of `updates` (still listed in `groups.panels`), and its data carries
   *  `panelsLeftOut` { sets, lacks, run: build-components } and its verdict a line saying so: run `build-components`
   *  first, then `update-file` again. */
  'update-file': { confirm: boolean; previewHash?: string; choices?: UpdateChoiceArgs };
  /** #2265: record the as-built baseline on members built before it existed. No `def` means every set. */
  'capture-baseline': { def?: string };
  /** #2283: the one-time Adopt (§10 Q4). Records and stamps members Prism3 did not build, so an update can
   *  bring them to the plan in place. No `def` means every set. */
  'adopt-members': { def?: string };
  /** #2830 phase 2: draw the specs of the components Docs › Specs keeps, beside the usage panel or, with none, in its place.
   *  No `def` means every kept component whose set is in the file; a `def` draws that one. With Specs on None, or for a
   *  component the choice leaves out, it is refused and says how to add it: `docs-select`. */
  'draw-specs': { def?: string };
  /** #3147 Phase 2a. Writes nothing. Each listed node and its descendants to `depth` (0 to 3, default 1), depth first, at most `maxNodes` (1 to 2000, default 500) entries, each { id, parentId, type, name, page, size, locked, mainComponent: { key, name, remote, set } | null, childCount } plus, per `fields` (default all): `props` componentProperties, `bindings` boundVariables (variable names), `styles` textStyle, `layout` layout, `text` characters. Result data: { nodes, unreadable: [{ id, error }], truncated }. */
  inspect: { ids: string[]; depth?: number; fields?: Array<'props' | 'bindings' | 'styles' | 'layout' | 'text'>; maxNodes?: number };
  /** #3147 Phase 2a. Writes nothing. Every local component set and standalone component, page by page: [{ name, key, kind: set | component, published, variantProperties, members? }]; `names` keeps only those names, `sets: true` lists each set's members with their keys. Result data: { components, missing, unreadable }. */
  'component-keys': { names?: string[]; sets?: boolean };
  /** #3147 Phase 2a, the done check. Writes nothing. Per frame { id, counts: { legacyInstances, unstyledText, rawFills, standInDividers, badName }, layers: { <count>: ids } }; `legacy` lists the brand's old text styles, components and variable-name prefixes, `nameRule` is a regular expression frame names must match. Result data: { frames, unreadable, truncated }. */
  'audit-frames': { ids: string[]; legacy?: { textStyles?: string[]; components?: string[]; variablePrefixes?: string[] }; nameRule?: string };
  /** #3147 Phase 2a. Writes nothing. One node rendered to PNG in this session at `scale` (0.5 to 2, default 1). Result data: { png (base64), width, height, local: true }. */
  snapshot: { id: string; scale?: number };
  /** #3309. Writes nothing. The Activity drawer's runs this session, newest first, from the main thread's memory (`activity-log.ts`): each { seq, op, by: panel | agent, cmd, at, verdict: { type, ok }, headline, summary, lines, problems: [{ set, reasons }], causes: [{ kind, subject, what, reasons, step?, why?, stays?, todo? }], publish, steps: [{ title, op, state, words, lines, causes, publish }], built: { commit, build } }; `steps` is set on an Update file run, and empty on every other run. `running` lists what the drawer shows running now, each { op, by, phase, progress: { done, total } | null }. `since` keeps the runs after that seq; `limit` (1 to 50, default all) caps them. `kept` (#5343) is the file's History as it keeps it across sessions and people, newest first, at most 20, whatever `since` and `limit` say (a kept run has no seq): each { op, kind: ok | warn | bad, verdict, at, took, agent, by, summary, lines, causes, steps, publish, failed, engine, brand, rows }, `by` being who ran it. This session's finished runs are in both lists. Result data: { runs, total, latest, running, kept }. */
  activity: { since?: number; limit?: number };
  /** #3137 Q3137.7 A: the usage panels the Updates drawer's Clean up tab offers while Docs has panels off. `confirm: false`
   *  (or absent) counts them; `of: 'specs'` reads the specs instead, removed only while Docs › Specs is None, and `of: 'tables'` the style-guide tables, removed only while Docs › Style guides is None (#4994). A count names each one it would remove in the verdict's `sets`, and its data `panelsClean` carries a `previewHash`. `confirm: true` must echo it, and is refused when the list has changed since or another window or file gave it; it then removes each one that still holds what was drawn, never an edited one, and saves a named version first. Tables are removed only where the person can be asked first: over the desktop bridge, in a session that can show them a question. */
  'panels-clean': { confirm?: boolean; previewHash?: string; of?: 'specs' | 'tables' };
  /** #4994: Components' boxes and a row's Remove in the Updates drawer's Queue: put `ids` in the file's add queue (`on: true`) or take them out
   *  (`on: false`), as the panel's write does; it writes no layer. The verdict is the queue as the file now holds it, the
   *  sets the file lacks and the engine builds: { type: add-queue, queued, error? }. */
  'add-queue': { ids: string[]; on: boolean };
  /** #4994: the Updates drawer's "Turn off updates" (`off: true`) and "Turn updates back on" (`off: false`) on `def`'s
   *  set, as the panel's does: the set's mark only. The verdict is { type: updates-off, def, off, ok, error? }. */
  'updates-off': { def: string; off: boolean };
  /** #4994: Docs › Usage panels' add: usage panels are added in this file from now on, so the next build or update draws
   *  them, and the Updates drawer's Queue lists the sets that have none, under Usage panels. The verdict is Docs' settings as kept: { type: doc-settings,
   *  settings: { panels, cover, styleGuide }, error? }. */
  'panels-add': Record<string, never>;
  /** #5410: which components Docs keeps an output for, usage panels or specs, as its own page sets it. `choice` is `none`,
   *  `all` (a component built later included) or `chosen`; `add` and `remove` pick components by id, which makes the choice
   *  `chosen`. Update file draws the kept ones that are missing or behind, and under
   *  `chosen` updates any other already drawn (#5411); with None, the Updates drawer's Clean up tab offers the drawn ones nobody
   *  has changed. The verdict is Docs' settings as kept, as `panels-add`'s. */
  'docs-select': { output: 'usage-panels' | 'specs'; choice?: 'none' | 'all' | 'chosen'; add?: string[]; remove?: string[] };
  /** #4994: Docs › Style guides' selection, kept in the file as the page keeps it. `tables` are table keys from the file's
   *  catalog (`null` for every table; absent keeps the saved selection), `view` a collection id (`null` for every
   *  collection). `choice` is the file's choice: `none` draws no table, and the Updates drawer's Clean up offers the drawn ones
   *  nobody has changed; `all` keeps every table, one added later included; `chosen` keeps the tables added here. `add: true`
   *  is the page's add: the selected tables in view are kept (`chosen`) and queued to be drawn again, or, under `all`, every
   *  table is queued. A kept table deleted by hand is drawn again. The verdict is Docs' settings as kept, as `panels-add`'s. */
  'style-guide-select': { tables?: string[] | null; view?: string | null; add?: boolean; choice?: 'none' | 'all' | 'chosen' };
  /** #3300 B. Writes nothing. What the open file is, for an agent's first read: { file { name, currentPage, pages }, prism3 { source: local | none | unreadable, brand { id, name, modes } | null, engine { plugin, lastBuilt }, collections, themed }, sets { present, due: [{ set, why }], queued, partial: true }, protected { finalPages, locked, originals: [{ id, name, page }], counts, note }, commands { read, write }, readFirst, engineMcp { server, for, tools }, unreadable, truncated }. `protected` lists what Q3147.11 protects by default: pages whose name contains FINAL, locked nodes, `Original · …` copies. The page walk is capped (`truncated`); the set counts come from the as-built ledger alone (`partial`). */
  context: Record<string, never>;
  /** #3394 Q3394.1 A: color overrides, 1 to 32 changes applied all or nothing. `confirm: false` previews and writes nothing; its
   *  result carries a `previewHash`. `confirm: true` must echo it, and runs the Theme write itself. */
  'set-override': { changes: OverrideChange[]; confirm: false } | { changes: OverrideChange[]; confirm: true; previewHash: string };
  // Owner-approved wording (#5316, 2026-12-13): the description below ships in commands.json. Its last sentence,
  // "It holds the file as one operation, Layer edits: …", is approved too (#5329, 2026-12-13).
  /** #5316. Sets component properties on the listed instances, and nothing else: variant, boolean, text, and instance swap by component key (imported, with a timeout). `version` is required: a named version with that title is saved before the first write or import, and with none the command is refused and writes nothing. Never written: a layer on a page whose name contains FINAL, a locked layer or anything inside one, an `Original · …` copy or anything inside one, and whatever `protect` adds (ids, or name patterns as regular expressions; it cannot remove a default). A property name is its full key or its name before `#`. Each edit is all or nothing. Result data: { version, versionId, changed: [{ id, prop, before, after }], refused: [{ id, reason: not-found | unreadable | protected | not-instance | unknown-property | bad-value | changed, rule?: final | locked | original | protect, at?, prop?, detail? }], partial, notRun }. `at` is the layer the rule matched: the one listed, or one it is inside. It holds the file as one operation, Layer edits: while another write runs it is refused `busy` and writes nothing, and while it runs the panel's writes are refused. */
  'set-properties': { version: string; edits: Array<{ id: string; props: Record<string, string | boolean | { key: string }> }>; protect?: { ids?: string[]; names?: string[] }; budgetMs?: number };
  // The two descriptions below ship in commands.json.
  /** #5316. Swaps the listed instances to another component, by key (imported, with a timeout) or by the id of a component in this file. It calls swapComponent on the instance that is already there and never inserts a layer, so the swap reaches the server. `version` is required and saved before the first write or import, and the same layers are never written as for set-properties: FINAL pages, locked layers, `Original · …` copies, anything inside one, and whatever `protect` adds. Each swap is all or nothing. Result data: { version, versionId, swapped: [{ id, from, to, sizeBefore, sizeAfter }], changed: [{ id, prop: component, before, after }], refused: [{ id, reason: not-found | unreadable | protected | not-instance | bad-value | changed, rule?, at?, detail? }], partial, notRun, serverReadBack: required }. `from` and `to` are { id, key, name }; sizes are { width, height }. Confirm each swap with a server read-back. It holds the file as one operation, Layer edits, as set-properties does. */
  'swap-instances': { version: string; swaps: Array<{ id: string; to: { key: string } | { localId: string } }>; protect?: { ids?: string[]; names?: string[] }; budgetMs?: number };
  /** #5316. Attaches a text style to each listed text layer, only when the style's font family, font style and size all match the layer's; the font style is compared without its spaces or case, so Semi Bold matches SemiBold. Line height and letter spacing are not compared: each one the style changes is listed in `changed`. `mode: match-style` looks for the one text style that matches, among the file's local ones and any library text styles named by key in `styleKeys` (imported, with a timeout); `mode: instance-counterpart` takes the style of the same layer in the instance's main component. Characters and fills are kept. A layer with no match, more than one, or mixed fonts is left as it is and listed in `unmatched`. `version` is required and saved before the first write or import, and the same layers are never written as for set-properties. Result data: { version, versionId, restyled, changed: [{ id, prop: textStyle | lineHeight | letterSpacing, before, after }], unmatched: [{ id, reason: not-text | mixed | no-style | ambiguous | mismatch | no-counterpart | font-unavailable, detail }], already, refused, styleKeys?: [{ key, name, detail? }], partial, notRun }. `already` lists the layers that had the style. `styleKeys`, with that arg, has a row for each key: the style's name, or null and why it could not be used. It holds the file as one operation, Layer edits, as set-properties does. */
  'restyle-text': { version: string; ids: string[]; mode: 'instance-counterpart' | 'match-style'; styleKeys?: string[]; protect?: { ids?: string[]; names?: string[] }; budgetMs?: number };
  // DRAFT (#5317): the four descriptions below ship in commands.json.
  /** #5317. Renames layers: `renames` gives each layer its name, or `ids` with `rule: component-name` puts each listed instance back to its component's name (the set's name, for a variant). It writes the name only, and never a page's. With no `confirm` it is a preview: it writes nothing, saves no version, and its result carries `planned` and a `previewHash`. `confirm: true` must echo that hash, and is refused `bad-args` with nothing written when the edits differ from the preview's or a listed layer has changed since. `version` is required and saved before the first write, and the same layers are never written as for set-properties: FINAL pages, locked layers, `Original · …` copies, anything inside one, and whatever `protect` adds. Result data: { preview, previewHash, version, versionId, planned: [{ id, prop, before, after }], changed: [{ id, prop, before, after }], renamed: [{ id, before, after }], refused: [{ id, reason: not-found | unreadable | protected | not-a-layer | not-instance | bad-value | changed, rule?, at?, prop?, detail? }], already, partial, notRun }. A confirmed run reads each layer again once the version is saved: one deleted, protected or edited since is refused alone (`unreadable`, `protected` or `changed`) and the others are written. `already` lists the layers that were as asked. A confirmed run holds the file as one operation, Layer edits, as set-properties does. */
  'rename-layers': { version: string; renames: Array<{ id: string; name: string }>; confirm?: boolean; previewHash?: string; protect?: { ids?: string[]; names?: string[] }; budgetMs?: number } | { version: string; ids: string[]; rule: 'component-name'; confirm?: boolean; previewHash?: string; protect?: { ids?: string[]; names?: string[] }; budgetMs?: number };
  /** #5317. Sets spacing and sizing on the listed auto layouts. `itemSpacing` and each side of `padding` take the exact name of a number variable in this file, from the brand's root: pds3/space/200 is Prism3's own 16px step, and another brand's root replaces pds3. Each is bound to it; a raw number is refused `bad-args`. `sizing` takes FILL, HUG or FIXED for `h` and `v`. An instance, or anything inside one, is refused: spacing goes on the layout around it. With no `confirm` it is a preview: it writes nothing, saves no version, and its result carries `planned` and a `previewHash`. `confirm: true` must echo that hash, and is refused `bad-args` with nothing written when the edits differ from the preview's or a listed layer has changed since. `version` is required and saved before the first write, and the same layers are never written as for set-properties: FINAL pages, locked layers, `Original · …` copies, anything inside one, and whatever `protect` adds. Result data: { preview, previewHash, version, versionId, planned: [{ id, prop, before, after }], changed: [{ id, prop, before, after }], refused: [{ id, reason: not-found | unreadable | protected | in-instance | bad-value | changed, rule?, at?, prop?, detail? }], already, partial, notRun }. A confirmed run reads each layer again once the version is saved: one deleted, protected or edited since is refused alone (`unreadable`, `protected` or `changed`) and the others are written. `already` lists the layers that were as asked. A confirmed run holds the file as one operation, Layer edits, as set-properties does. */
  'set-layout': { version: string; edits: Array<{ id: string; itemSpacing?: string; padding?: { top?: string; right?: string; bottom?: string; left?: string }; sizing?: { h?: 'FILL' | 'HUG' | 'FIXED'; v?: 'FILL' | 'HUG' | 'FIXED' } }>; confirm?: boolean; previewHash?: string; protect?: { ids?: string[]; names?: string[] }; budgetMs?: number };
  /** #5317. Adds, updates and removes annotations on the listed layers, and leaves every other annotation as it is. An update changes the text and keeps the category and pinned properties. `index` is the annotation's place on its layer, from 0, as `annotations` lists it in the result; every index is read before anything changes. With no `confirm` it is a preview: it writes nothing, saves no version, and its result carries `planned` and a `previewHash`. `confirm: true` must echo that hash, and is refused `bad-args` with nothing written when the edits differ from the preview's or a listed layer has changed since. `version` is required and saved before the first write, and the same layers are never written as for set-properties: FINAL pages, locked layers, `Original · …` copies, anything inside one, and whatever `protect` adds. Result data: { preview, previewHash, version, versionId, planned: [{ id, prop, before, after }], changed: [{ id, prop, before, after }], added: [{ id, index, label }], updated: [{ id, index, before, after }], removed: [{ id, index, label }], annotations: [{ id, labels }], refused: [{ id, reason: not-found | unreadable | protected | bad-value | changed, rule?, at?, prop?, detail? }], already, partial, notRun }. A confirmed run reads each layer again once the version is saved: one deleted, protected or edited since is refused alone (`unreadable`, `protected` or `changed`) and the others are written. `already` lists the layers that were as asked. A confirmed run holds the file as one operation, Layer edits, as set-properties does. `annotations` is each listed layer's annotations before the run. In `planned`, each entry also has its `kind` and `index`. */
  annotate: { version: string; add?: Array<{ id: string; label: string }>; update?: Array<{ id: string; index: number; label: string }>; remove?: Array<{ id: string; index: number }>; confirm?: boolean; previewHash?: string; protect?: { ids?: string[]; names?: string[] }; budgetMs?: number };
  /** #5317. Sets the text of the listed text layers, outside instances only: text inside an instance goes through set-properties. The layer's font is loaded first and its style is kept. A layer named after its text takes the new text as its name, listed in `changed` as `name`. A layer that mixes text styles is refused, because new text would take only the first. With no `confirm` it is a preview: it writes nothing, saves no version, and its result carries `planned` and a `previewHash`. `confirm: true` must echo that hash, and is refused `bad-args` with nothing written when the edits differ from the preview's or a listed layer has changed since. `version` is required and saved before the first write, and the same layers are never written as for set-properties: FINAL pages, locked layers, `Original · …` copies, anything inside one, and whatever `protect` adds. Result data: { preview, previewHash, version, versionId, planned: [{ id, prop, before, after }], changed: [{ id, prop, before, after }], refused: [{ id, reason: not-found | unreadable | protected | not-text | in-instance | mixed | font-unavailable | bad-value | changed, rule?, at?, prop?, detail? }], already, partial, notRun }. A confirmed run reads each layer again once the version is saved: one deleted, protected or edited since is refused alone (`unreadable`, `protected` or `changed`) and the others are written. `already` lists the layers that were as asked. A confirmed run holds the file as one operation, Layer edits, as set-properties does. */
  'set-text': { version: string; edits: Array<{ id: string; characters: string }>; confirm?: boolean; previewHash?: string; protect?: { ids?: string[]; names?: string[] }; budgetMs?: number };
  /** #5556. Writes nothing. How many instances of each size of each component set this file holds, so a brand can see which sizes are unused before its `componentSizes` turns one off. `defs` keeps only those component ids. Per component { def, name, id, page, canTurnOff, follows?, nestedBy?, incomplete?, noSize?, sizes: [{ size, incomplete?, variants, placed, inPrism3, inInstances, uncounted?, where?: [{ place, instances }], morePlaces? }] }. `placed` are a person's choice: on a page, in a component Prism3 did not build (a duplicate of one included), in a slot, or a nested layer changed from what its component holds. `inPrism3` are in components Prism3 built and the panels it drew, a person's edit inside such a component included. `inInstances` are layers that show what their instance's own component holds. When the three can't be told apart, it is `placed`. A size marked `incomplete` is not known to be unused, whatever its counts: the component's own `incomplete` says why, `noSize` counts the variants whose names give no size, and `uncounted` the variants whose instances could not all be read. `missing` are components not found under their names, so not counted. Files that use this library are not counted. Result data: { components, missing, unreadable, otherFiles }. */
  'size-usage': { defs?: string[] };
  // DRAFT (#4994): the name and the description below ship in commands.json.
  /** #4994. Stops a run an agent started, by its run id: an `update-file` or `update-components` confirm after the set it is on, a `style-guide` after the table it is drawing. It writes nothing and undoes nothing: what the run wrote before it stopped stays. A run a person started from the panel is never stopped, nor any other agent command, a check included: each runs to its end, and `why` says so. It is the one command that doesn't wait its turn, so send it while the run goes on, over the desktop bridge; the mailbox takes one command at a time and reaches this one only after the run. Result data: { stopRun: { id, stopping, why? } }. `stopping: true` means the run was told; the run's own result carries `stopped` { by: agent, at } if it stopped short. */
  'stop-run': { id: string };
  /** #2530, dev builds only: the body of an async function to run in the main thread (`dev-commands.ts`). */
  'run-code': RunCodeArgs;
  /** #2853: the file facts scan a step at a time, its run kept in the plugin's memory until clear or a reload. */
  'scan-facts': ScanFactsArgs;
};

/** #2853: `scan-facts`'s args as `parseScanFacts` (`scan-facts.ts`) hands them on. Written here, not
 *  imported, because this file is context-neutral and `scan-facts.ts` is main-thread code. */
export type ScanFactsArgs =
  | { op: 'start'; scope: { from: 'whole-file' } | { from: 'selection' } | { from: 'ids'; ids: string[] }; budgetMs: number; sliceBytes: number }
  | { op: 'batch'; run: string }
  | { op: 'slice'; run: string; k: number }
  | { op: 'clear'; run?: string };

/** #3147 Phase 2a — `inspect`'s optional facts, and the args of the four read commands as `parseCommand` hands them on. */
export const INSPECT_FIELDS = ['props', 'bindings', 'styles', 'layout', 'text'] as const;
export type InspectField = (typeof INSPECT_FIELDS)[number];
export type InspectArgs = AgentArgs['inspect'];
export type ComponentKeysArgs = AgentArgs['component-keys'];
export type AuditFramesArgs = AgentArgs['audit-frames'];
export type SnapshotArgs = AgentArgs['snapshot'];
export type ActivityArgs = AgentArgs['activity'];

/** #5316: what `protect` may add to the write guard's defaults. Ids, and name patterns (regular expressions); a layer
 *  inside a protected one is protected too. There is no field that removes a default. */
export type ProtectArgs = NonNullable<AgentArgs['set-properties']['protect']>;
/** #5316: one property's new value: a variant option or text (string), a boolean, or a component by key (instance swap). */
export type PropValue = string | boolean | { key: string };
export type SetPropertiesArgs = AgentArgs['set-properties'];
export type SwapInstancesArgs = AgentArgs['swap-instances'];
export type RestyleTextArgs = AgentArgs['restyle-text'];
export type RenameLayersArgs = AgentArgs['rename-layers'];
export type SetLayoutArgs = AgentArgs['set-layout'];
export type AnnotateArgs = AgentArgs['annotate'];
export type SetTextArgs = AgentArgs['set-text'];
/** #5317: a layer write's preview (neither) or its confirm (both). */
export type PreviewArgs = { confirm?: boolean; previewHash?: string };
/** #5316: `restyle-text`'s modes. */
export const RESTYLE_MODES = ['instance-counterpart', 'match-style'] as const;
/** #5316: the bounds `parseCommand` holds a node write's args to. */
export const NODE_WRITE_LIMITS = { edits: 200, versionChars: 200, budgetMs: { min: 100, max: 600_000 } } as const;

/** #2265 PR 2 — what an applied update does with hand edits (design note §5): `keep` (the default), `overwrite` or
 *  `accept`, for every set, or per set by name. Dropped members are never deleted, so there is no choice for them. */
export type UpdateChoiceArgs = {
  handEdits?: 'keep' | 'overwrite' | 'accept'; noBaseline?: 'update' | 'skip';
  sets?: Record<string, { handEdits?: 'keep' | 'overwrite' | 'accept'; noBaseline?: 'update' | 'skip' }>;
};
/** #3394: the most changes one `set-override` takes (`MAX_CHANGES` in `set-override.ts`, which this file may not import at
 *  runtime: it is context-neutral and type-only). `test-agent-link.ts` holds the two equal. */
export const SET_OVERRIDE_MAX = 32;
/** `set-override`'s changes when well formed, or the reason they are not. */
const parseChanges = (raw: unknown): OverrideChange[] | string => {
  const bad = 'set-override needs args.changes: 1 to 32 changes, each { mode, role, palette, step } or { mode, role, clear: true }';
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > SET_OVERRIDE_MAX) return bad;
  const seen = new Set<string>();
  const out: OverrideChange[] = [];
  for (const [i, c] of raw.entries()) {
    if (!isObject(c)) return bad;
    const str = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
    if (!str(c.mode) || !str(c.role)) return `set-override: change ${i} needs a mode and a role`;
    const keys = Object.keys(c).sort().join(',');
    if (keys === 'mode,palette,role,step' && str(c.palette) && str(c.step)) out.push({ mode: c.mode, role: c.role, palette: c.palette, step: c.step });
    else if (keys === 'clear,mode,role' && c.clear === true) out.push({ mode: c.mode, role: c.role, clear: true });
    else return `set-override: change ${i} takes exactly palette and step, or clear: true`;
    const key = `${c.mode}\u0000${c.role}`;
    if (seen.has(key)) return `set-override: ${c.role} is listed twice for ${c.mode}`;
    seen.add(key);
  }
  return out;
};
const HAND_EDIT_CHOICES = ['keep', 'overwrite', 'accept'] as const;
const NO_RECORD_CHOICES = ['update', 'skip'] as const;
/** `undefined` for no choices, the choices when well formed, or the reason they are not. */
const parseChoices = (raw: unknown, cmd = 'update-components'): UpdateChoiceArgs | undefined | string => {
  if (raw === undefined) return undefined;
  const bad = `${cmd} takes args.choices as { handEdits?: ${HAND_EDIT_CHOICES.join(' | ')}, noBaseline?: ${NO_RECORD_CHOICES.join(' | ')}, sets?: { <set>: { handEdits, noBaseline } } }`;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return bad;
  const r = raw as Record<string, unknown>;
  if (Object.keys(r).some((k) => k !== 'handEdits' && k !== 'noBaseline' && k !== 'sets')) return bad;
  const one = (v: unknown): boolean => v === undefined || (HAND_EDIT_CHOICES as readonly unknown[]).includes(v);
  const rec = (v: unknown): boolean => v === undefined || (NO_RECORD_CHOICES as readonly unknown[]).includes(v);
  if (!one(r.handEdits) || !rec(r.noBaseline)) return bad;
  if (r.sets !== undefined) {
    if (!r.sets || typeof r.sets !== 'object' || Array.isArray(r.sets)) return bad;
    for (const v of Object.values(r.sets as Record<string, unknown>)) {
      if (!v || typeof v !== 'object' || Object.keys(v).some((k) => k !== 'handEdits' && k !== 'noBaseline') || !one((v as { handEdits?: unknown }).handEdits) || !rec((v as { noBaseline?: unknown }).noBaseline)) return bad;
    }
  }
  return r as UpdateChoiceArgs;
};

/** A command as it arrives — unvalidated. `parseCommand` turns it into a `ValidCommand` or a reason. */
export type AgentCommand = { v: number; id: string; cmd: string; args?: unknown; issuedAt: string;
  /** #4747: the mailbox revision the send script speaks (`MAILBOX.version`). Absent means 1: an older script that never
   *  acks a read. Only the mailbox reads it; `parseCommand` ignores it, and the bridge never sends it. */
  mailbox?: number;
  /** #3299: the plugin window the bridge sends this to, by its session id. The relay checks it (`agent-file.ts`). The mailbox
   *  is in the file itself, so it never carries one. */
  window?: string };

/** A command `parseCommand` accepted: a known `cmd`, the current version, and args of that cmd's shape. */
export type ValidCommand = { [C in AgentCmd]: { v: number; id: string; cmd: C; args: AgentArgs[C]; issuedAt: string } }[AgentCmd];

/** DRAFT (#4994): what an agent is told where nobody can be asked: the plugin's answer through the mailbox, and the bridge's
 *  to a client that can't show a question. */
export const TABLES_NEED_A_PERSON = "panels-clean removes style-guide tables only when the person can be asked first, and they can't be asked from here. Nothing was removed. Ask them to use Clean up in the Updates drawer";
export type AgentErrorCode =
  /** Not an object, or `id`/`issuedAt` missing or unusable. */
  | 'bad-envelope'
  /** `v` is not `AGENT_PROTOCOL_VERSION`. */
  | 'bad-version'
  /** `cmd` is not in `AGENT_COMMANDS`. */
  | 'unknown-command'
  /** `args` is not the shape that cmd takes, or holds a key it doesn't take, or an argument was sent beside `args`. The
   *  message names it, and nothing ran. */
  | 'bad-args'
  /** The command was already queued when the owner switched the link on, so it was not run. */
  | 'stale'
  /** The command removes something only when the person can be asked first, and this way in can't ask. Nothing ran. */
  | 'needs-person'
  /** The handler threw past its own catch — a defect in the plugin, reported rather than swallowed. */
  | 'handler-threw'
  /** A bridge command reached the plugin after the owner switched the link off. */
  | 'link-off'
  /** A run of the same write was already going, the panel's or an agent's, so this one was not run (#1957). */
  | 'busy'
  /** A newer release of Prism3 wrote this file, so this build writes nothing to it. The message names both and says how to
   *  update. The reads still answer. */
  | 'newer-file'
  /** A bridge command that is for another Prism3 window, or came from a bridge too old to say which window it is for. Nothing
   *  ran. */
  | 'wrong-file';
export type AgentError = { code: AgentErrorCode; message: string };

/** One `component-progress` reading, as the UI's pill receives it, with when it arrived. A `style-guide-progress`
 *  reading (#1778) arrives as phase `table`: `done` of `total` tables drawn, `chunkMs` what the last one cost. An agent's
 *  Apply Theme and update (#4656) send their `run-progress` readings as phase `apply-theme` (`done` of its `total` stages)
 *  and `update` (`done` of `total` sets), `chunkMs` 0: the bridge reads each reading as the run being alive. */
export type AgentProgress = { at: string; phase: 'build' | 'wire' | 'retry' | 'table' | 'apply-theme' | 'update'; done: number; total: number; chunkMs: number };

/** Which transport delivered the command. The protocol is the same on both; this is provenance only. */
export type AgentTransport = 'mailbox' | 'bridge';

/**
 * What a command produced, beyond ok/error.
 *
 *   · `verdict` — the terminal message the UI would have shown for this action (`apply-result`,
 *     `component-result`, `file-setup-result`, `prune-result`, `seed-info`), headline and summary
 *     included, byte for byte what the panel renders. `null` for `status`, which has no UI twin.
 *   · `data` — the structured facts behind that verdict, as objects an agent can filter: the misses by
 *     axis, the orphan and stranded lists, the component report and its telemetry, the prune plan.
 *   · `logs` — every console line the plugin printed while the command ran (the #836 / #701 / #1579
 *     telemetry included), since the agent cannot open the plugin console.
 */
export type AgentPayload = { verdict: MainToUi | null; data: Record<string, unknown>; logs: string[] };

/** The result envelope. Exactly one of `result` / `error` is present. `ok` is the action's own verdict
 *  (`result.verdict.ok`), and always false when `error` or `stopped` is set: a style guide a person stopped keeps
 *  `result.verdict.ok: true` while the envelope's `ok` is false. */
export type AgentResult = {
  v: number;
  id: string;
  cmd: string;
  ok: boolean;
  startedAt: string;
  finishedAt: string;
  engineVersion: string;
  transport: AgentTransport;
  /** #6011: the open file's name, so an agent sees which file answered when the link is on in two. Null when the file
   *  can't say. Added without a bump of `v`; a plugin from before it omits the field, and the bridge fills it in. */
  fileName?: string | null;
  result?: AgentPayload;
  error?: AgentError;
  progress?: AgentProgress[];
  /** #4747: on a result stored in the mailbox for an entry sent at revision 2 or later, `MAILBOX.version`. It tells the
   *  read script that this result is cleared once read, so the script acks it. Absent on every other result. */
  mailbox?: number;
  /** #4992 S5 (board B9): a person stopped this run from the plugin's Updates drawer, or an agent with `stop-run` (#4994), at `at` (ISO), and it stopped
   *  short at its next safe place: an applied update after the set it was on, a style guide after the table it was
   *  drawing (`agent-stop.ts`). The verdict and data say how far it got; `ok` is false. Absent on every run nobody
   *  stopped, including one whose Stop came after its last boundary. Added without a bump of `v` or of `MAILBOX.version`:
   *  no field changes meaning, no command's args change shape, and no mailbox key changes (the header's rules). A reader
   *  from before it ignores the field and still reads the verdict, which says the run stopped. */
  stopped?: { by: 'person' | 'agent'; at: string };
};

/** What the plugin publishes about its own link — the mailbox writes it to `MAILBOX.link`, `status`
 *  returns it, and the UI shows it. The agent reads it to know whether anyone is listening. */
export type AgentLinkState = {
  v: number;
  on: boolean;
  /** When the owner switched the link on, ISO; null while off. */
  since: string | null;
  engineVersion: string;
  /** The plugin build identity (#836). */
  build: string;
  /** The mailbox poll interval while on. */
  pollMs: number;
  /** `mailbox`: polling. `bridge`: the panel holds an open socket to the local desktop bridge. */
  transports: { mailbox: boolean; bridge: boolean };
  lastCommand: { id: string; cmd: string; ok: boolean; finishedAt: string; headline: string } | null;
  /** An inbox the plugin could not read, or entries it could not answer by id. */
  inboxError: string | null;
  /** #4646 (Q2 A on #4677): the open file's name (`figma.root.name`), read on each publish so a rename shows; null when
   *  the host gives none. The bridge names the file in the question it asks before a write. Added without a version bump:
   *  no field changes meaning and no command's args change shape (the header's rule). A plugin from before it omits the
   *  field, and a reader takes that as unknown, the same as null. */
  fileName: string | null;
  /** #4690: every command this build answers, in the order `status` lists them: `AGENT_COMMANDS`, then, in a dev build,
   *  `run-code` and `scan-facts`. The bridge's `figma_status` reports this list, since only the plugin knows its build.
   *  Added without a version bump, like `fileName`; a plugin from before it omits the field. */
  commands: string[];
  /** #4539 (the owner's option A, 2026-12-07): this plugin session's id, random per launch. The session that holds the
   *  file's mailbox writes it in `link`; another session that finds a record naming someone else does not claim. */
  session: string;
  /** #4539: when the holding session last wrote `link`, ISO, refreshed every `MAILBOX.beatMs`; null before the first. */
  beat: string | null;
  /** #4539: the link is on here, but another session holds the file's mailbox, so this one claims no mailbox command
   *  (`transports.mailbox` is false) until that session's record goes still for `MAILBOX.leaseMs` or is removed. The
   *  desktop bridge is this session's own and is unaffected. Never true in a `link` record: only the holder writes one. */
  standby: boolean;
};

/** Ids go into shared-plugin-data KEY names (`result:<id>`), so they are kept to a key-safe alphabet. */
const ID_RE = /^[A-Za-z0-9._-]{1,64}$/;

const isObject = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const nonEmptyStrings = (v: unknown): v is string[] => Array.isArray(v) && v.length > 0 && v.every((s) => typeof s === 'string' && s.length > 0);
const validRegExp = (s: string): boolean => { try { new RegExp(s); return true; } catch { return false; } };

// Owner-approved wording (#5316, 2026-12-13): every refusal message from here to `parseCommand`.
/** #5316: the write guard's shared args (`version`, `protect`, `budgetMs`), or the reason they are not well formed. */
const parseGuardArgs = (cmd: string, args: Record<string, unknown>): { version: string; protect?: ProtectArgs; budgetMs?: number } | string => {
  const v = args.version;
  if (typeof v !== 'string' || !v.trim() || v.trim().length > NODE_WRITE_LIMITS.versionChars) {
    return `${cmd} needs args.version: the title of the named version saved before the first write, 1 to ${NODE_WRITE_LIMITS.versionChars} characters`;
  }
  let protect: ProtectArgs | undefined;
  if (args.protect !== undefined) {
    const p = args.protect;
    const names = (x: unknown) => x === undefined || (nonEmptyStrings(x) && x.every(validRegExp));
    if (!isObject(p) || Object.keys(p).some((k) => k !== 'ids' && k !== 'names') || (p.ids !== undefined && !nonEmptyStrings(p.ids)) || !names(p.names)) {
      return `${cmd} takes args.protect as { ids?, names? }: layer ids, and name patterns as regular expressions. It only adds to what is protected by default`;
    }
    protect = { ...(p.ids === undefined ? {} : { ids: p.ids as string[] }), ...(p.names === undefined ? {} : { names: p.names as string[] }) };
  }
  const b = args.budgetMs;
  if (b !== undefined && (!Number.isInteger(b) || (b as number) < NODE_WRITE_LIMITS.budgetMs.min || (b as number) > NODE_WRITE_LIMITS.budgetMs.max)) {
    return `${cmd} takes args.budgetMs: a whole number of milliseconds from ${NODE_WRITE_LIMITS.budgetMs.min} to ${NODE_WRITE_LIMITS.budgetMs.max}`;
  }
  return { version: v.trim(), ...(protect ? { protect } : {}), ...(b === undefined ? {} : { budgetMs: b as number }) };
};
/** #5316: `set-properties`' edits, or the reason they are not well formed. */
const parseEdits = (raw: unknown): SetPropertiesArgs['edits'] | string => {
  const bad = `set-properties needs args.edits: 1 to ${NODE_WRITE_LIMITS.edits} edits, each { id, props: { <property>: string | boolean | { key } } }`;
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > NODE_WRITE_LIMITS.edits) return bad;
  const seen = new Set<string>();
  for (const [i, e] of raw.entries()) {
    if (!isObject(e) || Object.keys(e).some((k) => k !== 'id' && k !== 'props') || typeof e.id !== 'string' || !e.id || !isObject(e.props) || !Object.keys(e.props).length) return bad;
    if (seen.has(e.id)) return `set-properties: layer ${e.id} is listed twice; put its properties in one edit`;
    seen.add(e.id);
    for (const [k, v] of Object.entries(e.props)) {
      const key = isObject(v) && Object.keys(v).length === 1 && typeof v.key === 'string' && v.key.length > 0;
      if (!k || !(typeof v === 'string' || typeof v === 'boolean' || key)) return `set-properties: edit ${i}, property ${JSON.stringify(k)} takes a string, a boolean or { key }`;
    }
  }
  return raw as SetPropertiesArgs['edits'];
};
// The refusal messages of the two parsers below.
/** #5316: `swap-instances`' swaps, or the reason they are not well formed. */
const parseSwaps = (raw: unknown): SwapInstancesArgs['swaps'] | string => {
  const bad = `swap-instances needs args.swaps: 1 to ${NODE_WRITE_LIMITS.edits} swaps, each { id, to: { key } | { localId } }`;
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > NODE_WRITE_LIMITS.edits) return bad;
  const seen = new Set<string>();
  for (const s of raw) {
    if (!isObject(s) || Object.keys(s).some((k) => k !== 'id' && k !== 'to') || typeof s.id !== 'string' || !s.id || !isObject(s.to)) return bad;
    const to = s.to;
    const one = Object.keys(to).length === 1 && ((typeof to.key === 'string' && to.key.length > 0) || (typeof to.localId === 'string' && to.localId.length > 0));
    if (!one) return bad;
    if (seen.has(s.id)) return `swap-instances: layer ${s.id} is listed twice; an instance is swapped once`;
    seen.add(s.id);
  }
  return raw as SwapInstancesArgs['swaps'];
};
/** #5316: `restyle-text`'s ids and mode, or the reason they are not well formed. */
const parseRestyle = (args: Record<string, unknown>): Pick<RestyleTextArgs, 'ids' | 'mode' | 'styleKeys'> | string => {
  const ids = args.ids;
  if (!nonEmptyStrings(ids) || ids.length > NODE_WRITE_LIMITS.edits) return `restyle-text needs args.ids: 1 to ${NODE_WRITE_LIMITS.edits} text layer ids`;
  if (new Set(ids).size !== ids.length) return 'restyle-text: a layer is listed twice in args.ids';
  if (!(RESTYLE_MODES as readonly unknown[]).includes(args.mode)) return `restyle-text needs args.mode: ${RESTYLE_MODES.join(' or ')}`;
  // #5366: library text styles by key, for match-style only. The refusals below are DRAFT.
  const keys = args.styleKeys;
  if (keys === undefined) return { ids, mode: args.mode as RestyleTextArgs['mode'] };
  if (args.mode !== 'match-style') return 'restyle-text: args.styleKeys goes with mode match-style only';
  if (!nonEmptyStrings(keys) || keys.length > NODE_WRITE_LIMITS.edits || new Set(keys).size !== keys.length) return `restyle-text: args.styleKeys takes 1 to ${NODE_WRITE_LIMITS.edits} library text style keys, each once`;
  return { ids, mode: 'match-style', styleKeys: keys };
};

// DRAFT (#5317): every refusal message in the parsers below.
/** #5317: `confirm` and `previewHash`, or the reason they are not well formed. */
const parsePreview = (cmd: string, args: Record<string, unknown>): PreviewArgs | string => {
  if (args.confirm !== undefined && typeof args.confirm !== 'boolean') return `${cmd} takes args.confirm: false (or none) to preview, true to write`;
  if (args.confirm !== true) return {};
  if (typeof args.previewHash !== 'string' || !args.previewHash) return `${cmd} with confirm: true needs args.previewHash: the previewHash its preview returned`;
  return { confirm: true, previewHash: args.previewHash };
};
/** #5317: a list of 1 to 200 entries, each an object with exactly these keys (`?` marks one that may be left out), or null. */
const entries = (raw: unknown, keys: readonly string[]): Record<string, unknown>[] | null => {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > NODE_WRITE_LIMITS.edits) return null;
  const names = keys.map((k) => k.replace('?', ''));
  return raw.every((e) => isObject(e) && typeof e.id === 'string' && e.id && Object.keys(e).every((k) => names.includes(k)) && keys.every((k) => k.endsWith('?') || k in e)) ? raw : null;
};
const twice = (cmd: string, ids: readonly string[]): string | null => {
  const id = ids.find((x, i) => ids.indexOf(x) !== i);
  return id === undefined ? null : `${cmd}: layer ${id} is listed twice`;
};
/** #5317: `rename-layers`' names or rule. */
const parseRenames = (args: Record<string, unknown>): { renames: Array<{ id: string; name: string }> } | { ids: string[]; rule: 'component-name' } | string => {
  const bad = `rename-layers needs args.renames: 1 to ${NODE_WRITE_LIMITS.edits} of { id, name }, or args.ids with rule: component-name`;
  if ((args.renames === undefined) === (args.ids === undefined && args.rule === undefined)) return bad;
  if (args.renames !== undefined) {
    const r = entries(args.renames, ['id', 'name']);
    if (!r || !r.every((e) => typeof e.name === 'string' && e.name.trim())) return bad;
    return twice('rename-layers', r.map((e) => e.id as string)) ?? { renames: r as Array<{ id: string; name: string }> };
  }
  if (!nonEmptyStrings(args.ids) || args.ids.length > NODE_WRITE_LIMITS.edits || args.rule !== 'component-name') return bad;
  return twice('rename-layers', args.ids) ?? { ids: args.ids, rule: 'component-name' };
};
/** #5317: `set-layout`'s edits. Spacing is a variable's name, never a number (the proposal's §3). */
const parseLayouts = (raw: unknown): Pick<SetLayoutArgs, 'edits'> | string => {
  const bad = `set-layout needs args.edits: 1 to ${NODE_WRITE_LIMITS.edits} edits, each { id, itemSpacing?, padding?: { top?, right?, bottom?, left? }, sizing?: { h?, v? } } with at least one value`;
  const edits = entries(raw, ['id', 'itemSpacing?', 'padding?', 'sizing?']);
  if (!edits) return bad;
  for (const e of edits) {
    const part = (v: unknown, keys: string[]): unknown[] | null => (v === undefined ? [] : isObject(v) && Object.keys(v).length && Object.keys(v).every((k) => keys.includes(k)) ? Object.values(v) : null);
    const pad = part(e.padding, ['top', 'right', 'bottom', 'left']);
    const sizing = part(e.sizing, ['h', 'v']);
    if (!pad || !sizing) return bad;
    const spacing = [...('itemSpacing' in e ? [e.itemSpacing] : []), ...pad];
    if (!spacing.length && !sizing.length) return bad;
    if (!spacing.every((v) => typeof v === 'string' && v)) return `set-layout: layer ${String(e.id)}: itemSpacing and padding take a variable's full name, such as pds3/space/200, never a number`;
    if (!sizing.every((v) => v === 'FILL' || v === 'HUG' || v === 'FIXED')) return `set-layout: layer ${String(e.id)}: sizing takes FILL, HUG or FIXED`;
  }
  return twice('set-layout', edits.map((e) => e.id as string)) ?? { edits: edits as SetLayoutArgs['edits'] };
};
/** #5317: `annotate`'s three lists. One annotation is updated or removed once. */
const parseNotes = (args: Record<string, unknown>): Pick<AnnotateArgs, 'add' | 'update' | 'remove'> | string => {
  const bad = `annotate needs at least one of args.add: [{ id, label }], args.update: [{ id, index, label }] and args.remove: [{ id, index }], each 1 to ${NODE_WRITE_LIMITS.edits} entries`;
  const label = (e: Record<string, unknown>) => typeof e.label === 'string' && e.label.trim() !== '';
  const index = (e: Record<string, unknown>) => Number.isInteger(e.index) && (e.index as number) >= 0;
  const add = args.add === undefined ? [] : entries(args.add, ['id', 'label']);
  const update = args.update === undefined ? [] : entries(args.update, ['id', 'index', 'label']);
  const remove = args.remove === undefined ? [] : entries(args.remove, ['id', 'index']);
  if (!add || !update || !remove || !(add.length + update.length + remove.length)) return bad;
  if (![...add, ...update].every(label) || ![...update, ...remove].every(index)) return bad;
  const named = [...update, ...remove].map((e) => `${String(e.id)} annotation ${String(e.index)}`);
  const pick = (k: string, v: unknown[]) => (v.length ? { [k]: v } : {});
  return twice('annotate', named) ?? ({ ...pick('add', add), ...pick('update', update), ...pick('remove', remove) } as Pick<AnnotateArgs, 'add' | 'update' | 'remove'>);
};
/** #5317: `set-text`'s edits. An empty string clears the text. */
const parseTexts = (raw: unknown): Pick<SetTextArgs, 'edits'> | string => {
  const edits = entries(raw, ['id', 'characters']);
  if (!edits || !edits.every((e) => typeof e.characters === 'string')) return `set-text needs args.edits: 1 to ${NODE_WRITE_LIMITS.edits} edits, each { id, characters }`;
  return twice('set-text', edits.map((e) => e.id as string)) ?? { edits: edits as SetTextArgs['edits'] };
};

/** The id of a raw entry, if it has a usable one — what the mailbox claims by, before validation. */
export const commandId = (raw: unknown): string | null =>
  isObject(raw) && typeof raw.id === 'string' && ID_RE.test(raw.id) ? raw.id : null;

/** The envelope's own keys (`AgentCommand`). */
const ENVELOPE_KEYS = ['v', 'id', 'cmd', 'args', 'issuedAt', 'mailbox', 'window'];
export type ParsedCommand =
  | { ok: true; command: ValidCommand }
  | { ok: false; id: string | null; cmd: string; error: AgentError };

/** Validate one raw envelope. Pure; the ONLY place a command's shape is decided, for both transports. */
export const parseCommand = (raw: unknown): ParsedCommand => {
  const id = commandId(raw);
  const cmd = isObject(raw) && typeof raw.cmd === 'string' ? raw.cmd : '';
  const fail = (code: AgentErrorCode, message: string): ParsedCommand => ({ ok: false, id, cmd, error: { code, message } });
  if (!isObject(raw)) return fail('bad-envelope', 'a command is a JSON object: {v, id, cmd, args, issuedAt}');
  if (id === null) return fail('bad-envelope', 'id must be 1–64 characters of A–Z, a–z, 0–9, dot, underscore or hyphen');
  if (raw.v !== AGENT_PROTOCOL_VERSION) {
    return fail('bad-version', `protocol version ${JSON.stringify(raw.v)} is not ${AGENT_PROTOCOL_VERSION}, the version this plugin speaks`);
  }
  if (typeof raw.issuedAt !== 'string') return fail('bad-envelope', 'issuedAt must be an ISO timestamp string');
  if (!(AGENT_COMMANDS as readonly string[]).includes(cmd)) {
    return fail('unknown-command', `unknown command '${cmd}' — this plugin answers ${AGENT_COMMANDS.join(', ')}`);
  }
  const args = raw.args === undefined ? {} : raw.args;
  if (!isObject(args)) return fail('bad-args', `args for '${cmd}' must be an object`);
  // #6012: before anything else reads the args, so a key this command doesn't take never runs it without that key.
  const stray = unknownArgs(cmd as AgentCmd, args) ?? misplacedArg(cmd, raw, ENVELOPE_KEYS);
  if (stray) return fail('bad-args', stray);
  if (args.previewHash !== undefined && typeof args.previewHash !== 'string') return fail('bad-args', `${cmd} takes args.previewHash: the previewHash its preview returned, as a string`);
  const base = { v: AGENT_PROTOCOL_VERSION, id, issuedAt: raw.issuedAt };
  /** #5317: a layer write's command, from its own args as parsed (or why they are not) and the args all four share. */
  const layerWrite = (own: object | string): ParsedCommand => {
    const shared = parseGuardArgs(cmd, args);
    const preview = parsePreview(cmd, args);
    const why = [shared, preview, own].find((x) => typeof x === 'string');
    return why === undefined ? { ok: true, command: { ...base, cmd, args: { ...(shared as object), ...(preview as object), ...(own as object) } } as ValidCommand } : fail('bad-args', why as string);
  };
  // The stable commands only: a dev command never reaches here (the check above answers it `unknown-command`, #2530).
  switch (cmd as (typeof AGENT_COMMANDS)[number]) {
    case 'apply-theme':
      // #4200 owner decision 1 (a): name the alias. The engine's MCP tools call this object `brand` (DRAFT wording).
      if (!isObject(args.input)) return fail('bad-args', "apply-theme needs args.input: a BrandInput object, as the UI's Apply sends it (the object the MCP tools call brand)");
      if (args.collisions !== undefined && (!isObject(args.collisions) || !Object.values(args.collisions).every((v) => v === 'skip' || v === 'rename'))) {
        return fail('bad-args', 'apply-theme takes args.collisions as { <key>: skip | rename }, keyed by each data.conflicts[].key in the refusal');
      }
      return { ok: true, command: { ...base, cmd: 'apply-theme', args: { input: args.input as unknown as BrandInput, ...(args.collisions ? { collisions: args.collisions as Record<string, 'skip' | 'rename'> } : {}) } } };
    case 'add-queue':
      if (!Array.isArray(args.ids) || !args.ids.length || !args.ids.every((x) => typeof x === 'string' && x)) return fail('bad-args', 'add-queue needs args.ids: one or more component def ids');
      if (typeof args.on !== 'boolean') return fail('bad-args', 'add-queue needs args.on: true to add, false to remove');
      return { ok: true, command: { ...base, cmd: 'add-queue', args: { ids: args.ids as string[], on: args.on } } };
    case 'updates-off':
      if (typeof args.def !== 'string' || !args.def) return fail('bad-args', 'updates-off needs args.def: a component def id');
      if (typeof args.off !== 'boolean') return fail('bad-args', 'updates-off needs args.off: true to turn updates off, false to turn them back on');
      return { ok: true, command: { ...base, cmd: 'updates-off', args: { def: args.def, off: args.off } } };
    case 'panels-add':
      return { ok: true, command: { ...base, cmd: 'panels-add', args: {} } };
    case 'docs-select': {
      const ids = (v: unknown): boolean => v === undefined || (Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === 'string' && !!x));
      if (args.output !== 'usage-panels' && args.output !== 'specs') return fail('bad-args', 'docs-select needs args.output: usage-panels or specs');
      if (args.choice !== undefined && args.choice !== 'none' && args.choice !== 'all' && args.choice !== 'chosen') return fail('bad-args', 'docs-select takes args.choice: none, all or chosen');
      if (!ids(args.add) || !ids(args.remove)) return fail('bad-args', 'docs-select takes args.add and args.remove: component def ids');
      if (args.choice === undefined && args.add === undefined && args.remove === undefined) return fail('bad-args', 'docs-select needs args.choice, args.add or args.remove');
      const { output, choice, add, remove } = args as AgentArgs['docs-select'];
      return { ok: true, command: { ...base, cmd: 'docs-select', args: { output, ...(choice ? { choice } : {}), ...(add ? { add } : {}), ...(remove ? { remove } : {}) } } };
    }
    case 'style-guide-select': {
      if (args.tables !== undefined && args.tables !== null && !(Array.isArray(args.tables) && args.tables.every((x) => typeof x === 'string'))) {
        return fail('bad-args', 'style-guide-select takes args.tables: table keys, or null for every table');
      }
      if (args.view !== undefined && args.view !== null && typeof args.view !== 'string') return fail('bad-args', 'style-guide-select takes args.view: a collection id, or null for every collection');
      // #5404: adding by typed title was removed. Refused, never ignored, so an older caller is not told it chose tables.
      if (args.titles !== undefined) return fail('bad-args', 'style-guide-select takes no args.titles: choose tables by key with args.tables');
      if (args.add !== undefined && typeof args.add !== 'boolean') return fail('bad-args', 'style-guide-select takes args.add: true to queue the selected tables for Update file');
      if (args.choice !== undefined && args.choice !== 'none' && args.choice !== 'all' && args.choice !== 'chosen') return fail('bad-args', 'style-guide-select takes args.choice: none, all or chosen');
      if (args.choice === 'none' && args.add === true) return fail('bad-args', 'style-guide-select takes args.add with the choice all or chosen, not none');
      const pick = (k: string) => (args[k] === undefined ? {} : { [k]: args[k] });
      return { ok: true, command: { ...base, cmd: 'style-guide-select', args: { ...pick('tables'), ...pick('view'), ...pick('add'), ...pick('choice') } as AgentArgs['style-guide-select'] } };
    }
    case 'prune':
      if (!isObject(args.input)) return fail('bad-args', 'prune needs args.input: a BrandInput object (the object the MCP tools call brand)');
      if (typeof args.confirm !== 'boolean') return fail('bad-args', 'prune needs args.confirm: false to preview, true to delete');
      if (!args.confirm) return { ok: true, command: { ...base, cmd: 'prune', args: { input: args.input as unknown as BrandInput, confirm: false } } };
      if (typeof args.previewHash !== 'string' || !args.previewHash) {
        return fail('bad-args', 'prune with confirm: true needs args.previewHash: the previewHash its preview returned');
      }
      return { ok: true, command: { ...base, cmd: 'prune', args: { input: args.input as unknown as BrandInput, confirm: true, previewHash: args.previewHash } } };
    case 'build-components':
      if (args.def !== undefined && (typeof args.def !== 'string' || !args.def)) {
        return fail('bad-args', 'build-components takes args.def: a component def id, or no def for Button');
      }
      return { ok: true, command: { ...base, cmd: 'build-components', args: args.def === undefined ? {} : { def: args.def } } };
    case 'style-guide': {
      const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every((s) => typeof s === 'string' && s.length > 0);
      const oneOf = (v: unknown, allowed: readonly string[]): boolean => v === undefined || (typeof v === 'string' && allowed.includes(v));
      const flag = (v: unknown): boolean => v === undefined || typeof v === 'boolean';
      if (args.collections !== undefined && !strings(args.collections)) return fail('bad-args', 'style-guide takes args.collections: an array of collection names');
      if (args.types !== undefined && !strings(args.types)) return fail('bad-args', "style-guide takes args.types: an array of token types, e.g. ['color']");
      if (!oneOf(args.valueFormat, ['hex', 'rgba', 'hsl', 'hsb'])) return fail('bad-args', 'style-guide takes args.valueFormat: hex, rgba, hsl or hsb');
      if (!oneOf(args.header, ['dark', 'light'])) return fail('bad-args', 'style-guide takes args.header: dark or light');
      if (!oneOf(args.display, ['auto', 'default', 'text', 'icon', 'border', 'transparency'])) return fail('bad-args', 'style-guide takes args.display: auto, default, text, icon, border or transparency');
      if (!flag(args.aliases) || !flag(args.description)) return fail('bad-args', 'style-guide takes args.aliases and args.description as booleans');
      // #259 phase 2: the dimension, font-variable and text-style options.
      if (!oneOf(args.dimensionDisplay, ['auto', 'filled', 'line'])) return fail('bad-args', 'style-guide takes args.dimensionDisplay: filled or line (auto means filled)');
      if (!oneOf(args.fontDisplay, ['auto', 'generic', 'family', 'size', 'weight', 'letterSpacing', 'lineHeight'])) return fail('bad-args', 'style-guide takes args.fontDisplay: auto, generic, family, size, weight, letterSpacing or lineHeight');
      if (!flag(args.rem) || !flag(args.paragraphSpacing) || !flag(args.textDecoration)) return fail('bad-args', 'style-guide takes args.rem, args.paragraphSpacing and args.textDecoration as booleans');
      if (!flag(args.titleCell)) return fail('bad-args', 'style-guide takes args.titleCell as a boolean');
      if (!oneOf(args.tokenNames, ['full', 'short'])) return fail('bad-args', 'style-guide takes args.tokenNames: full (the whole variable name) or short (the name below the table\'s shared prefix)');
      // #5404: tables by key (`<type>|<collection id>|<group path>`), never by typed title: the run's own filter would match
      // a title, so one is refused here. An empty list is refused too, rather than read as "every table".
      if (args.tables !== undefined && (!strings(args.tables) || !args.tables.length || !args.tables.every((t) => /^\s*[a-z]+\|[^|]+\|/i.test(t)))) {
        return fail('bad-args', 'style-guide takes args.tables: a non-empty array of table keys, not titles. To list the keys, send style-guide-select {"tables":["?"]}: it saves nothing, and its error names every key in this file');
      }
      const opts: StyleGuideOptions = {};
      for (const k of ['collections', 'types', 'valueFormat', 'header', 'display', 'aliases', 'description', 'tables', 'rem', 'dimensionDisplay', 'fontDisplay', 'paragraphSpacing', 'textDecoration', 'titleCell', 'tokenNames'] as const) {
        if (args[k] !== undefined) (opts as Record<string, unknown>)[k] = args[k];
      }
      // `pixels` IS RETIRED (owner decision 20): accepted with any value and ignored, so an older caller does not
      // break, and the run's notes say it was ignored. Never passed on as an option.
      if (args.pixels !== undefined) opts.retired = ['pixels'];
      return { ok: true, command: { ...base, cmd: 'style-guide', args: opts } };
    }
    case 'update-components':
      if (args.def !== undefined && (typeof args.def !== 'string' || !args.def)) {
        // With no def the command is `update-file`, which checks the sets the Queue lists as out of date.
        return fail('bad-args', 'update-components takes args.def: a component def id. With no def it is update-file, which checks the sets listed as out of date');
      }
      if (args.confirm !== undefined && typeof args.confirm !== 'boolean') {
        return fail('bad-args', 'update-components takes args.confirm: false (or none) to check, true to apply');
      }
      const choices = parseChoices(args.choices);
      if (typeof choices === 'string') return fail('bad-args', choices);
      if (args.confirm === true) {
        if (typeof args.previewHash !== 'string' || !args.previewHash) {
          return fail('bad-args', 'update-components with confirm: true needs args.previewHash: the previewHash its check returned');
        }
        return { ok: true, command: { ...base, cmd: 'update-components', args: { ...(args.def === undefined ? {} : { def: args.def as string }), confirm: true, previewHash: args.previewHash, ...(choices ? { choices } : {}) } } };
      }
      if (args.def === undefined) {
        // #5309: with no def, the alias of `update-file`, whose check takes `choices` (a Kept edits set's own joins it).
        return { ok: true, command: { ...base, cmd: 'update-components', args: { confirm: false, ...(choices ? { choices } : {}) } } };
      }
      return { ok: true, command: { ...base, cmd: 'update-components', args: { def: args.def as string, confirm: false } } };
    case 'update-file': {
      if (args.confirm !== undefined && typeof args.confirm !== 'boolean') {
        return fail('bad-args', 'update-file takes args.confirm: false (or none) to check, true to apply');
      }
      const choices = parseChoices(args.choices, 'update-file');
      if (typeof choices === 'string') return fail('bad-args', choices);
      if (args.confirm === true && (typeof args.previewHash !== 'string' || !args.previewHash)) {
        return fail('bad-args', 'update-file with confirm: true needs args.previewHash: the previewHash its check returned');
      }
      return { ok: true, command: { ...base, cmd: 'update-file', args: { confirm: args.confirm === true, ...(args.confirm === true ? { previewHash: args.previewHash as string } : {}), ...(choices ? { choices } : {}) } } };
    }
    case 'capture-baseline':
      if (args.def !== undefined && (typeof args.def !== 'string' || !args.def)) {
        return fail('bad-args', 'capture-baseline takes args.def: a component def id, or no def for every set');
      }
      return { ok: true, command: { ...base, cmd: 'capture-baseline', args: args.def === undefined ? {} : { def: args.def } } };
    case 'adopt-members':
      if (args.def !== undefined && (typeof args.def !== 'string' || !args.def)) {
        return fail('bad-args', 'adopt-members takes args.def: a component def id, or no def for every set');
      }
      return { ok: true, command: { ...base, cmd: 'adopt-members', args: args.def === undefined ? {} : { def: args.def } } };
    case 'draw-specs':
      if (args.def !== undefined && (typeof args.def !== 'string' || !args.def)) {
        return fail('bad-args', 'draw-specs takes args.def: a component def id, or no def for every family in the file');
      }
      return { ok: true, command: { ...base, cmd: 'draw-specs', args: args.def === undefined ? {} : { def: args.def } } };
    // #3147 Phase 2a: the read-only node commands.
    case 'inspect': {
      if (!nonEmptyStrings(args.ids)) return fail('bad-args', 'inspect needs args.ids: a non-empty array of node ids');
      const { depth, maxNodes, fields } = args;
      if (depth !== undefined && (!Number.isInteger(depth) || (depth as number) < 0 || (depth as number) > 3)) return fail('bad-args', 'inspect takes args.depth: a whole number from 0 to 3');
      if (maxNodes !== undefined && (!Number.isInteger(maxNodes) || (maxNodes as number) < 1 || (maxNodes as number) > 2000)) return fail('bad-args', 'inspect takes args.maxNodes: a whole number from 1 to 2000');
      if (fields !== undefined && (!Array.isArray(fields) || !fields.length || fields.some((f) => !(INSPECT_FIELDS as readonly unknown[]).includes(f)))) return fail('bad-args', 'inspect takes args.fields: a non-empty array of props, bindings, styles, layout or text');
      return { ok: true, command: { ...base, cmd: 'inspect', args: { ids: args.ids, ...(depth === undefined ? {} : { depth: depth as number }), ...(fields === undefined ? {} : { fields: fields as InspectField[] }), ...(maxNodes === undefined ? {} : { maxNodes: maxNodes as number }) } } };
    }
    case 'component-keys':
      if (args.names !== undefined && !nonEmptyStrings(args.names)) return fail('bad-args', 'component-keys takes args.names: a non-empty array of component or set names');
      if (args.sets !== undefined && typeof args.sets !== 'boolean') return fail('bad-args', "component-keys takes args.sets as a boolean: true lists each set's members");
      return { ok: true, command: { ...base, cmd: 'component-keys', args: { ...(args.names === undefined ? {} : { names: args.names as string[] }), ...(args.sets === undefined ? {} : { sets: args.sets as boolean }) } } };
    case 'audit-frames': {
      if (!nonEmptyStrings(args.ids)) return fail('bad-args', 'audit-frames needs args.ids: a non-empty array of frame ids');
      const legacy = args.legacy;
      const list = (v: unknown) => v === undefined || (Array.isArray(v) && v.every((s) => typeof s === 'string' && s.length > 0));
      if (legacy !== undefined && (!isObject(legacy) || Object.keys(legacy).some((x) => x !== 'textStyles' && x !== 'components' && x !== 'variablePrefixes') || !list(legacy.textStyles) || !list(legacy.components) || !list(legacy.variablePrefixes))) return fail('bad-args', 'audit-frames takes args.legacy as { textStyles?, components?, variablePrefixes? }, each an array of names');
      if (args.nameRule !== undefined && (typeof args.nameRule !== 'string' || !validRegExp(args.nameRule))) return fail('bad-args', 'audit-frames takes args.nameRule: a regular expression, as a string, that frame names must match');
      return { ok: true, command: { ...base, cmd: 'audit-frames', args: { ids: args.ids, ...(legacy === undefined ? {} : { legacy: legacy as AuditFramesArgs['legacy'] }), ...(args.nameRule === undefined ? {} : { nameRule: args.nameRule as string }) } } };
    }
    case 'snapshot': {
      if (typeof args.id !== 'string' || !args.id) return fail('bad-args', 'snapshot needs args.id: the id of one node');
      const { scale } = args;
      if (scale !== undefined && (typeof scale !== 'number' || !Number.isFinite(scale) || scale < 0.5 || scale > 2)) return fail('bad-args', 'snapshot takes args.scale: a number from 0.5 to 2');
      return { ok: true, command: { ...base, cmd: 'snapshot', args: { id: args.id, ...(scale === undefined ? {} : { scale }) } } };
    }
    // #3309: the Activity drawer's runs, read from memory.
    case 'activity': {
      const { since, limit } = args;
      if (since !== undefined && (!Number.isInteger(since) || (since as number) < 0)) return fail('bad-args', 'activity takes args.since: a run seq, a whole number from 0');
      if (limit !== undefined && (!Number.isInteger(limit) || (limit as number) < 1 || (limit as number) > 50)) return fail('bad-args', 'activity takes args.limit: a whole number from 1 to 50');
      return { ok: true, command: { ...base, cmd: 'activity', args: { ...(since === undefined ? {} : { since: since as number }), ...(limit === undefined ? {} : { limit: limit as number }) } } };
    }
    case 'panels-clean':
      if (args.confirm !== undefined && typeof args.confirm !== 'boolean') {
        return fail('bad-args', 'panels-clean takes args.confirm: false (or none) to count, true to remove the unedited panels');
      }
      if (args.of !== undefined && args.of !== 'specs' && args.of !== 'tables') return fail('bad-args', 'panels-clean takes args.of: specs or tables, or none for the usage sheets');
      if (args.confirm === true && (typeof args.previewHash !== 'string' || !args.previewHash)) return fail('bad-args', 'panels-clean with confirm: true needs args.previewHash: the previewHash its count returned');
      return { ok: true, command: { ...base, cmd: 'panels-clean', args: { ...(args.confirm === undefined ? {} : { confirm: args.confirm }), ...(args.confirm === true ? { previewHash: args.previewHash as string } : {}), ...(args.of ? { of: args.of as 'specs' | 'tables' } : {}) } } };
    // #3394: the one Theme write that takes changes rather than a whole brand.
    case 'set-override': {
      const changes = parseChanges(args.changes);
      if (typeof changes === 'string') return fail('bad-args', changes);
      if (typeof args.confirm !== 'boolean') return fail('bad-args', 'set-override needs args.confirm: false to preview, true to write');
      if (!args.confirm) return { ok: true, command: { ...base, cmd: 'set-override', args: { changes, confirm: false } } };
      if (typeof args.previewHash !== 'string' || !args.previewHash) return fail('bad-args', 'set-override with confirm: true needs args.previewHash: the previewHash its preview returned');
      return { ok: true, command: { ...base, cmd: 'set-override', args: { changes, confirm: true, previewHash: args.previewHash } } };
    }
    // #5316: the first node write, through the shared write guard (`agent-write-guard.ts`).
    case 'set-properties': {
      const g = parseGuardArgs('set-properties', args);
      if (typeof g === 'string') return fail('bad-args', g);
      const edits = parseEdits(args.edits);
      if (typeof edits === 'string') return fail('bad-args', edits);
      return { ok: true, command: { ...base, cmd: 'set-properties', args: { ...g, edits } } };
    }
    // #5316 part 2: the other two Phase 2b node writes, through the same guard.
    case 'swap-instances': {
      const g = parseGuardArgs('swap-instances', args);
      if (typeof g === 'string') return fail('bad-args', g);
      const swaps = parseSwaps(args.swaps);
      if (typeof swaps === 'string') return fail('bad-args', swaps);
      return { ok: true, command: { ...base, cmd: 'swap-instances', args: { ...g, swaps } } };
    }
    case 'restyle-text': {
      const g = parseGuardArgs('restyle-text', args);
      if (typeof g === 'string') return fail('bad-args', g);
      const r = parseRestyle(args);
      if (typeof r === 'string') return fail('bad-args', r);
      return { ok: true, command: { ...base, cmd: 'restyle-text', args: { ...g, ...r } } };
    }
    // #5317: the Phase 2c layer writes, through the same guard, previewed first.
    case 'rename-layers':
      return layerWrite(parseRenames(args));
    case 'set-layout':
      return layerWrite(parseLayouts(args.edits));
    case 'annotate':
      return layerWrite(parseNotes(args));
    case 'set-text':
      return layerWrite(parseTexts(args.edits));
    // #4994: an agent's Stop, by the run's id.
    case 'stop-run':
      if (typeof args.id !== 'string' || !args.id) return fail('bad-args', 'stop-run needs args.id: the id of the run to stop, as figma_run or figma_status gives it');
      return { ok: true, command: { ...base, cmd: 'stop-run', args: { id: args.id } } };
    case 'size-usage':
      if (args.defs !== undefined && !nonEmptyStrings(args.defs)) return fail('bad-args', 'size-usage takes args.defs: a non-empty array of component ids, such as button');
      return { ok: true, command: { ...base, cmd: 'size-usage', args: args.defs === undefined ? {} : { defs: args.defs as string[] } } };
    case 'status':
    case 'context':
    case 'file-setup':
    case 'readback':
      return { ok: true, command: { ...base, cmd: cmd as 'status' | 'context' | 'file-setup' | 'readback', args: {} } };
  }
};

/** A failed result for a command that was not run. */
export const failedResult = (
  p: { id: string; cmd: string; transport: AgentTransport; engineVersion: string; at: string; fileName?: string | null },
  error: AgentError,
): AgentResult => ({
  v: AGENT_PROTOCOL_VERSION, id: p.id, cmd: p.cmd, ok: false, startedAt: p.at, finishedAt: p.at,
  engineVersion: p.engineVersion, transport: p.transport, ...(p.fileName === undefined ? {} : { fileName: p.fileName }), error,
});

/* ── the file mailbox's layout ───────────────────────────────────────────────────────────────────────── */

/**
 * The mailbox's keys on `figma.root`'s SHARED plugin data (`setPluginData` is refused under `use_figma`;
 * shared data is not). Each key has ONE writer, so neither side ever overwrites the other's write:
 *
 *   · `inbox`             — AGENT writes: a JSON array of command envelopes, appended in send order. Since revision
 *                           2 (#4747) a full read also removes its own entry, which is the read-ack, and removes the key
 *                           once the array is empty.
 *   · `claimed`           — PLUGIN writes: the ids it has taken, written BEFORE a command runs.
 *   · `unread`            — PLUGIN writes (#4747): the claimed ids sent at revision 2 whose results wait for a read-ack,
 *                           written at claim time. The send script keeps these entries in `inbox`; the plugin clears
 *                           an id's result, and the id, once its entry has left `inbox`.
 *   · `result:<id>`       — PLUGIN writes: the result envelope, or a chunk manifest when it is too big.
 *   · `result:<id>:<n>`   — PLUGIN writes: chunk n of an oversized result.
 *   · `results`           — PLUGIN writes: the ids that have a stored result, oldest first (retention).
 *   · `link`              — PLUGIN writes: an `AgentLinkState`, on switch-on, after each command and every `beatMs`,
 *                           by the session that holds the mailbox only (#4539); removed at switch-off and close, so it
 *                           exists only while the link is on (#4735).
 */
export const MAILBOX = {
  ns: 'prism3agent',
  inbox: 'inbox',
  claimed: 'claimed',
  unread: 'unread',
  results: 'results',
  link: 'link',
  resultPrefix: 'result:',
  /** #4747: the mailbox's own revision (the header's "THE MAILBOX HAS A REVISION OF ITS OWN"). 2 is the read-ack. */
  version: 2,
  /** Results kept; older ones (and their chunks) are cleared. Since #4747 a revision-2 result goes sooner, at the first
   *  poll after it is read; this is still the bound for one that is never read, and for every revision-1 result. */
  keep: 20,
  /** The plugin's poll interval while the link is on. */
  pollMs: 1000,
  /** #4539: how often the holding session rewrites `link` while the link is on, so a second session can tell it is alive. */
  beatMs: 10_000,
  /** #4539: how long a second session waits on a `link` record that has not changed before it takes the mailbox over:
   *  three missed beats, measured on its own clock, so the two computers' clocks need not agree. */
  leaseMs: 30_000,
  /** Largest value one key is given. Figma's documented ceiling is 100 kB per entry; this leaves room. */
  chunkBytes: 90_000,
} as const;

export const resultKey = (id: string): string => `${MAILBOX.resultPrefix}${id}`;
export const partKey = (id: string, n: number): string => `${MAILBOX.resultPrefix}${id}:${n}`;

/** What `result:<id>` holds when the result was split. Told apart from a result by `chunked`. */
export type ChunkManifest = { chunked: true; parts: number; bytes: number };

/** UTF-8 length, hand-counted: `TextEncoder` is not promised in the plugin sandbox. */
export const utf8Bytes = (s: string): number => {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) n += 1;
    else if (c < 0x800) n += 2;
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) { n += 4; i++; }
    else n += 3;
  }
  return n;
};

/** Split `s` into pieces of at most `max` UTF-8 bytes, never inside a surrogate pair. `''` → `['']`. */
export const chunkUtf8 = (s: string, max: number): string[] => {
  const out: string[] = [];
  let start = 0;
  let bytes = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    const pair = c >= 0xd800 && c <= 0xdbff && i + 1 < s.length;
    const w = c < 0x80 ? 1 : c < 0x800 ? 2 : pair ? 4 : 3;
    if (bytes + w > max && i > start) { out.push(s.slice(start, i)); start = i; bytes = 0; }
    bytes += w;
    if (pair) i++;
  }
  out.push(s.slice(start));
  return out;
};
