/**
 * THE AGENT LINK'S DISPATCHER — one command in, one result envelope out, through the UI's own handlers.
 *
 * MAIN THREAD. Both transports hand a raw envelope to `dispatch`; it validates (`parseCommand`), routes the
 * command to an entry of the `AgentActions` table, captures what that entry reports, and returns an
 * `AgentResult`. It has no handler of its own for anything that writes to the file.
 *
 * NO PARALLEL PATH. `AgentActions` is the table `main.ts` builds from its own `applyTheme` /
 * `buildComponents` / `fileSetup` / `prune` / `seedFromFile` — the functions its UI message switch calls —
 * and `main.ts`'s switch calls THROUGH that same table. So an agent's `apply-theme` and the designer's Apply
 * button reach one function object, and `test-agent-link.ts` proves it by spying on the table and driving
 * both paths: pointing a route below at a copy of a handler fails that suite by the command's name.
 *
 * WHAT A HANDLER REPORTS TO. Each handler takes an `ActionSink`. The UI's sink posts to the panel
 * (`postToUi`), exactly as before; the dispatcher's sink CAPTURES instead — the terminal verdict (the same
 * message, headline and summary the panel would render), the `component-progress` readings, and the
 * structured `data` the handler exposes beside its prose. Each terminal verdict is ALSO forwarded to the
 * panel (`forward`), so its status pills show an agent's command the way they show a button's (the owner's
 * call). `main.ts` marks an agent's prune preview pill-only on the way: opened as the confirm dialog, the
 * owner's Confirm would prune against the panel's own knobs, not the input the agent previewed.
 *
 * `status` is the one command with no UI twin: it reads the link state and the file, and writes nothing.
 * `readback` is the UI's boot read-back (`seedFromFile`, through the table) plus a READ-ONLY census of every
 * component page — each set's variant count, properties and the report its build left on it (#1579).
 *
 * `cleanup` is deliberately absent. No UI action removes components (the paste harness's `runCleanupPage`
 * is a harness step, not a handler the panel reaches), and this dispatcher routes only to those.
 */
import { ENGINE_VERSION, type BrandInput } from '@prism3/engine';
import { AGENT_PROTOCOL_VERSION, READ_COMMANDS, NODE_WRITE_COMMANDS, TABLES_NEED_A_PERSON, parseCommand, failedResult } from './agent-protocol';
import type { CollisionChoices } from './collision-choice';
import type { ActivityArgs, AgentArgs, NodeWriteCmd, UpdateChoiceArgs } from './agent-protocol';
import type { AgentResult, AgentTransport, AgentProgress, ValidCommand, AgentCmd, DevCmd } from './agent-protocol';
import { RUN_CODE, parseRunCode, runCode } from './dev-commands';
import { SCAN_FACTS, parseScanFacts, createScanFacts } from './scan-facts';
import type { FactsHost } from './file-facts-figma';
import type { MainToUi, PruneHold, StyleGuideOptions } from './messages';
import type { OverrideChange } from './set-override';
import { allLeaves, leafPageName } from './file-taxonomy';
import { inspect, componentKeys, auditFrames, snapshot, context, ReadRefusal, KnownThrow } from './agent-reads';
import { sizeUsage } from './size-usage';
import type { ReadHost, ContextFacts } from './agent-reads';
import { setProperties, swapInstances, restyleText, type NodeWriteResult } from './agent-writes';
import { renameLayers, setLayout, annotate, setText } from './agent-layer-writes';
import type { WriteHost } from './agent-write-guard';

/** Where a handler sends what it would show the designer, and the structured facts behind it. */
export type ActionSink = {
  post(m: MainToUi): void;
  /** Structured facts for an agent. The UI's sink ignores them; a handler must not depend on them landing. */
  data(d: Record<string, unknown>): void;
};

/** A verdict as the agent link reads it: the message without `lines`, the Activity drawer's one-line-per-item copy of
 *  `summary` (#2177), and without `causes`, the drawer's marks (#3326; an agent reads the same facts as `activity`'s
 *  `problems`, #3309). Destructured, so every other key keeps its place and the envelope is the one agents always had. */
export const forAgent = (m: MainToUi): MainToUi => {
  if (!('lines' in m) && !('causes' in m) && !('collisions' in m) && !('chosen' in m) && !('groups' in m) && !('added' in m) && !('pages' in m) && !('declined' in m)) return m;
  // #1909: `collisions` and `chosen` are the panel's alone (its Skip or Rename list); `main.ts` sends them only to the
  // panel, and this drops them too, so an agent's verdict keeps its keys whatever posts it. #4878: `groups`, a prune
  // preview's rows for Clean up, likewise (an agent reads the same items in `prunePlan`). #5484: `added` and `pages`, Start's counts, too (its `data` has them). #6615: and `declined`, by which the
  // panel reads a refusal as no failure.
  const { lines: _drawerOnly, causes: _marks, collisions: _panelOnly, chosen: _panelChoices, groups: _cleanRows, added: _startsStep, pages: _startsPages, declined: _panelReads, ...rest } = m as MainToUi & { declined?: unknown; lines?: unknown; causes?: unknown; collisions?: unknown; chosen?: unknown; groups?: unknown; added?: unknown; pages?: unknown };
  return rest as MainToUi;
};

/** The main-thread handlers the UI's buttons reach — built by `main.ts` from its own functions. */
export type AgentActions = {
  /** `choices` (#1909): the panel's Skip or Rename per collision, before the sink (every action's sink is its last
   *  argument, which the run guard reads). An agent's `apply-theme` passes its `collisions` (#4994 PR B), keyed by the
   *  refusal's `data.conflicts[].key`; without them, an apply that collides is refused. */
  /** `modesWere` (#5828): the panel's own, never an agent's. `replace` (#7097): an agent's alone; the panel's rides its message. */
  applyTheme(input: BrandInput, choices: CollisionChoices | undefined, sink: ActionSink, modesWere?: unknown, replace?: boolean, edits?: { choice: 'keep' | 'overwrite'; print: string }): Promise<void>;
  buildComponents(def: string | undefined, sink: ActionSink): Promise<void>;
  fileSetup(sink: ActionSink): Promise<void>;
  styleGuide(options: StyleGuideOptions, sink: ActionSink): Promise<void>;
  /** `previewHash`: `null` for a preview, the preview's hash for a confirm (#3697 R6), as `updateComponents` takes it. */
  /** #5262: against the brand the file holds; the command's `input` is accepted and not read. */
  prune(confirm: boolean, previewHash: string | null, hold: PruneHold, sink: ActionSink): Promise<void>;
  seedFromFile(sink: ActionSink): Promise<void>;
  /** #2265: the in-place update's dry run (writes nothing) and the one-time baseline capture. */
  /** `previewHash` is `null` for a check and the check's hash for an apply (#2265 PR 2); `choices`, an apply's;
   *  its `retire` (#4100) is the panel's opt-in alone, never an agent's. */
  /** `def`: one def, every def (`undefined`), or, from the panel's Update file (#2909), the sets its checklist ticked.
   *  `input`: the brand the panel's check measured (Q699 A); an agent's update sends none and reads the file's. Before
   *  `sink`, which the run guard reads as the last argument. */
  updateComponents(def: string | readonly string[] | undefined, previewHash: string | null, choices: (UpdateChoiceArgs & { retire?: readonly string[] }) | undefined, input: BrandInput | undefined, sink: ActionSink): Promise<void>;
  /** #4994: the Updates drawer's Components · out of date group, planned by the panel's rules; `previewHash` as `updateComponents` takes it. */
  updateFile(previewHash: string | null, choices: UpdateChoiceArgs | undefined, sink: ActionSink): Promise<void>;
  /** #4994 PR B: the panel's own writes of the same names (`main.ts`). */
  updatesOff(def: string, off: boolean, sink: ActionSink): Promise<void>;
  addQueue(ids: readonly string[], on: boolean, sink: ActionSink): Promise<void>;
  panelsAdd(sink: ActionSink): Promise<void>;
  /** #5410: Docs' choice of components for an output. */
  docsSelect(a: AgentArgs['docs-select'], sink: ActionSink): Promise<void>;
  styleGuideSelect(a: AgentArgs['style-guide-select'], sink: ActionSink): Promise<void>;
  captureBaseline(def: string | undefined, sink: ActionSink): Promise<void>;
  adoptMembers(def: string | undefined, sink: ActionSink): Promise<void>;
  /** #2830 phase 2: the specs sheets, on request only: the agent's for the whole file, Update file's step for
   *  the ones due. */
  drawSpecs(def: string | undefined, scope: 'file' | 'due', sink: ActionSink): Promise<void>;
  /** #3137 Q3137.7 A: Clean up's usage panels: a count (`confirm` false), or the removal of the unedited ones. */
  panelsClean(confirm: boolean, hold: readonly string[], of: 'specs' | 'tables' | 'earlier' | 'cover' | undefined, previewHash: string | null | undefined, sink: ActionSink, /** #4488: the drawings in Earlier docs to remove, the ones ticked. */ take?: readonly string[]): Promise<void>;
  /** #3394: color overrides, previewed (`previewHash` null) or written through `applyTheme`, this table's own entry. */
  setOverride(changes: readonly OverrideChange[], previewHash: string | null, sink: ActionSink): Promise<void>;
  /** #5329 (Q5316.1 A): every node write, as ONE operation, "Layer edits". `run` is the command's own write through the
   *  write guard (`agent-writes.ts`); this entry holds the file while it runs (`run-guard.ts`), hands its result to the
   *  agent as data, and gives the panel its Activity row. A node write that joins passes its own `run`; nothing else here
   *  changes. */
  layerEdits(cmd: NodeWriteCmd, run: () => Promise<NodeWriteResult & Record<string, unknown>>, sink: ActionSink): Promise<void>;
};

/** The slice of a page node the census reads. */
type CensusNode = {
  name: string;
  type: string;
  children?: readonly unknown[];
  componentPropertyDefinitions?: Record<string, unknown>;
  getSharedPluginData?(ns: string, key: string): string;
};
type CensusPage = { name: string; children: readonly CensusNode[]; loadAsync?(): Promise<void> };
export type CensusHost = { root: { children: readonly CensusPage[] } };

/**
 * A READ-ONLY census of the component pages the taxonomy names: every top-level set or component on each
 * one that exists, with its variant count, its declared properties and the build's own report (#1579).
 * Pages are LOADED, never switched to, so the owner's view does not move. A page that is absent is listed
 * as absent — the build creates pages on demand, so absence is the ordinary state of an unbuilt family.
 */
export const componentCensus = async (host: CensusHost, engineVersion: string) => {
  const leaves = allLeaves().filter(({ leaf }) => leaf.defs.length > 0);
  const pages: Record<string, unknown>[] = [];
  for (const { leaf } of leaves) {
    const name = leafPageName(leaf);
    const page = host.root.children.find((p) => p.name === name);
    if (!page) { pages.push({ page: name, defs: leaf.defs, present: false }); continue; }
    let loadError: string | undefined;
    try { await page.loadAsync?.(); } catch (e) { loadError = (e as Error)?.message ?? String(e); }
    const found = page.children
      .filter((n) => n.type === 'COMPONENT_SET' || n.type === 'COMPONENT')
      .map((n) => {
        let properties: string[] | undefined;
        let unreadable: string | undefined;
        if (n.type === 'COMPONENT_SET') {
          try { properties = Object.keys(n.componentPropertyDefinitions ?? {}); } catch (e) { unreadable = (e as Error)?.message; }
        }
        let report: Record<string, unknown> | null = null;
        try {
          const raw = n.getSharedPluginData?.('prism3', 'build') ?? '';
          report = raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
        } catch { report = { unparseable: true }; }
        // A set built by another engine version is exactly the #827 STALE reading; said here so an agent
        // does not have to compare version strings itself.
        const stale = report && typeof report.engine === 'string' ? report.engine !== engineVersion : null;
        return {
          name: n.name, type: n.type,
          ...(n.type === 'COMPONENT_SET' ? { variants: n.children?.length ?? 0, properties } : {}),
          ...(unreadable ? { unreadable } : {}),
          buildReport: report, builtByOtherEngine: stale,
        };
      });
    pages.push({ page: name, defs: leaf.defs, present: true, ...(loadError ? { loadError } : {}), found });
  }
  return pages;
};

type Deps = {
  actions: AgentActions;
  /** #6011: the open file's name, which every result carries. */
  fileName?(): string;
  /** The `status` payload: link state, build, the file's themed state. */
  status(): Promise<Record<string, unknown>>;
  /** The component-page census for `readback`. */
  census(): Promise<unknown>;
  /** #3147 Phase 2a: the host the read-only node commands read (`figma` in `main.ts`). Asked at each command. */
  host?(): ReadHost;
  /** #5316: the host the node writes write through their guard (`figma` in `main.ts`). Asked at each command. */
  writeHost?(): WriteHost;
  /** #3309: the Activity drawer's runs (`activity-log.ts`), for the read-only `activity` command. */
  activity?(args: ActivityArgs): unknown;
  /** #3300 B: the main thread's facts for the read-only `context` command (the stored brand, the variables, the ledger). */
  contextFacts?(): Promise<ContextFacts>;
  /** #2853: the host the `scan-facts` command reads (`figma` in `main.ts`). Asked at each op. Every build since #2075 S2. */
  factsHost?(): FactsHost;
  now?: () => Date;
  /** Each progress reading as it arrives (the bridge streams these). */
  /** `item` (#5823): the set an update's reading is on, beside the reading, so the envelope's `progress` is unchanged. */
  onProgress?(id: string, p: AgentProgress, item?: string, last?: true | 'usage'): void;
  /** Each console line as it is printed during a command (the bridge streams these). */
  onLog?(id: string, line: string): void;
  /** Each terminal verdict as it lands, so the panel's status pills show an agent's command the way they
   *  show a button's (the owner's call). Progress readings are not forwarded: the panel only counts a build
   *  it started itself. */
  forward?(m: MainToUi): void;
  /** A valid command as it starts and as it finishes, whatever its outcome (UI redesign S11). The panel's
   *  Activity drawer shows an agent's command running the way it shows a button's; the forwarded verdict
   *  alone cannot say when it began, or that a command which threw has ended. Reports only: neither
   *  writes to the file, and a throw from either never fails the command. */
  /** `apply` marks a confirmed `update-components` (#2265 PR 2), so the panel can tell an update from a check. `def` is
   *  a `build-components`' def id as sent, `undefined` when it sent none (#2087: the panel records the verdict against it). */
  /** `confirm` (#2368) is whether the command's args carry `confirm: true`, so a preview that writes nothing is told
   *  from its write. */
  onStart?(id: string, cmd: AgentCmd, apply?: boolean, def?: string, confirm?: boolean): void;
  onFinish?(id: string, cmd: AgentCmd): void;
  /** The command threw before it posted a verdict, so the panel has none to show for it. Told before `onFinish`. A read's
   *  refused args are the agent's to fix, and are not told. */
  onThrew?(cmd: AgentCmd, e: unknown): void;
  /** A valid command the plugin declines before it runs (#1957): a write whose operation is already
   *  running. Asked before `onStart`, so a declined command is never shown as running; what it returns is
   *  the error the agent gets and the message the panel is sent. */
  refuse?(c: ValidCommand): { message: string; post: MainToUi; code?: 'newer-file' } | null;
  /** #4992 S5 (board B9): whether a person stopped run `id` short from the Updates drawer (`agent-stop.ts`), read once,
   *  after the run and its `onFinish`. Its answer is the result's `stopped`, and the result is then not `ok`. */
  stopped?(id: string): { by: 'person' | 'agent'; at: string } | null;
  /** #4994: ask the run out now, if `id` names it, to stop at its next safe place. Null when it was told; else why not. */
  stopRun?(id: string): string | null;
};

/** DRAFT (#5320): what stopped, then the next action (voice-standard §5). */
export const notInBuild = (cmd: string): string => `${cmd} isn't available in this plugin build; run status to see the commands it answers`;

/** DRAFT (#5320): the sentence ahead of a handler's raw text, for a throw whose cause is unknown (not a `KnownThrow`): what stopped, then the next action. The raw text follows, so it
 *  stays the agent's to read; whether the file changed is not known here, so the next step is to ask `status`. */
export const handlerThrewMessage = (cmd: string, raw: string): string =>
  `${cmd} stopped before it finished. Run status to see where the file stands, then send the command again if it still applies. Detail: ${raw}`;

const factsHost = (d: Deps, cmd: string): FactsHost => {
  if (!d.factsHost) throw new KnownThrow(notInBuild(cmd));
  return d.factsHost();
};

const writeHost = (d: Deps, cmd: string): WriteHost => {
  if (!d.writeHost) throw new KnownThrow(notInBuild(cmd));
  return d.writeHost();
};

const readHost = (d: Deps, cmd: string): ReadHost => {
  if (!d.host) throw new KnownThrow(notInBuild(cmd));
  return d.host();
};

type Route = (c: ValidCommand, a: AgentActions, sink: ActionSink, d: Deps) => Promise<void>;
/** #5317: a layer write that previews first. The preview writes nothing, so it runs outside Layer edits, with no hold and no
 *  Activity row; the confirm is a node write like any other. */
const previewed = <C extends 'rename-layers' | 'set-layout' | 'annotate' | 'set-text'>(cmd: C, write: (host: WriteHost, args: AgentArgs[C]) => Promise<NodeWriteResult & Record<string, unknown>>): Route =>
  async (c, a, sink, d) => {
    const args = c.args as AgentArgs[C];
    const run = () => write(writeHost(d, cmd), args);
    if (args.confirm === true) await a.layerEdits(cmd, run, sink); else sink.data(await run());
  };

/** Per-command routes into the table. The ONLY place a command meets a handler — see the header. */
export const ROUTES: { [C in Exclude<AgentCmd, DevCmd>]: Route } = {
  status: async (_c, _a, sink, d) => { sink.data(await d.status()); },
  // #4994 PR B: with Apply's collision choices when the agent sends them, as the panel's `apply-theme` carries them.
  'apply-theme': (c, a, sink) => { const args = (c as Extract<ValidCommand, { cmd: 'apply-theme' }>).args; return a.applyTheme(args.input, args.collisions, sink, ...(args.replace ? [undefined, true] as const : [])); },
  'add-queue': (c, a, sink) => { const args = (c as Extract<ValidCommand, { cmd: 'add-queue' }>).args; return a.addQueue(args.ids, args.on, sink); },
  'updates-off': (c, a, sink) => { const args = (c as Extract<ValidCommand, { cmd: 'updates-off' }>).args; return a.updatesOff(args.def, args.off, sink); },
  'panels-add': (_c, a, sink) => a.panelsAdd(sink),
  'docs-select': (c, a, sink) => a.docsSelect((c as Extract<ValidCommand, { cmd: 'docs-select' }>).args, sink),
  'style-guide-select': (c, a, sink) => a.styleGuideSelect((c as Extract<ValidCommand, { cmd: 'style-guide-select' }>).args, sink),
  'build-components': (c, a, sink) => a.buildComponents((c as Extract<ValidCommand, { cmd: 'build-components' }>).args.def, sink),
  'file-setup': (_c, a, sink) => a.fileSetup(sink),
  'style-guide': (c, a, sink) => a.styleGuide((c as Extract<ValidCommand, { cmd: 'style-guide' }>).args, sink),
  prune: (c, a, sink) => {
    const args = (c as Extract<ValidCommand, { cmd: 'prune' }>).args;
    return a.prune(args.confirm, args.confirm ? args.previewHash : null, {}, sink);
  },
  'update-components': (c, a, sink, d) => {
    const args = (c as Extract<ValidCommand, { cmd: 'update-components' }>).args;
    // #5309 (the owner's decision on #4994, 2026-12-13): with no def, an alias of `update-file`, through its own route.
    if (args.def === undefined) return ROUTES['update-file']({ ...c, cmd: 'update-file', args: { confirm: args.confirm, ...(args.confirm ? { previewHash: args.previewHash } : {}), ...(args.choices ? { choices: args.choices } : {}) } } as ValidCommand, a, sink, d);
    return a.updateComponents(args.def, args.confirm ? args.previewHash : null, args.confirm ? args.choices : undefined, undefined, sink);
  },
  'update-file': (c, a, sink) => {
    const args = (c as Extract<ValidCommand, { cmd: 'update-file' }>).args;
    return a.updateFile(args.confirm ? args.previewHash ?? null : null, args.choices, sink);
  },
  'capture-baseline': (c, a, sink) => a.captureBaseline((c as Extract<ValidCommand, { cmd: 'capture-baseline' }>).args.def, sink),
  'adopt-members': (c, a, sink) => a.adoptMembers((c as Extract<ValidCommand, { cmd: 'adopt-members' }>).args.def, sink),
  'draw-specs': (c, a, sink) => a.drawSpecs((c as Extract<ValidCommand, { cmd: 'draw-specs' }>).args.def, 'file', sink),
  // #3147 Phase 2a: read-only. Their value is their data; they post no verdict and write nothing (`agent-reads.ts`).
  inspect: async (c, _a, sink, d) => { sink.data(await inspect(readHost(d, 'inspect'), (c as Extract<ValidCommand, { cmd: 'inspect' }>).args)); },
  'component-keys': async (c, _a, sink, d) => { sink.data(await componentKeys(readHost(d, 'component-keys'), (c as Extract<ValidCommand, { cmd: 'component-keys' }>).args)); },
  'audit-frames': async (c, _a, sink, d) => { sink.data(await auditFrames(readHost(d, 'audit-frames'), (c as Extract<ValidCommand, { cmd: 'audit-frames' }>).args)); },
  // #4994: an agent's Stop. Only `dispatch` reaches it, ahead of the queue.
  'stop-run': async (c, _a, sink, d) => {
    if (!d.stopRun) throw new KnownThrow(notInBuild(c.cmd));
    const { id } = (c as Extract<ValidCommand, { cmd: 'stop-run' }>).args, why = d.stopRun(id);
    sink.data({ stopRun: { id, stopping: why === null, ...(why === null ? {} : { why }) } });
  },
  // #5556: read-only. How many instances each size of each set has, in this file.
  'size-usage': async (c, _a, sink, d) => { sink.data(await sizeUsage(readHost(d, 'size-usage'), (c as Extract<ValidCommand, { cmd: 'size-usage' }>).args)); },
  snapshot: async (c, _a, sink, d) => { sink.data(await snapshot(readHost(d, 'snapshot'), (c as Extract<ValidCommand, { cmd: 'snapshot' }>).args)); },
  // #5316: a node write, through the shared write guard (`agent-write-guard.ts`). Like a read, its value is its data.
  // #5329 (Q5316.1 A): through `layerEdits`, the one Layer edits operation, which holds the file while it runs.
  'set-properties': (c, a, sink, d) => a.layerEdits('set-properties', () => setProperties(writeHost(d, c.cmd), (c as Extract<ValidCommand, { cmd: 'set-properties' }>).args), sink),
  // #5316 part 2: the other two node writes, each its own run through the same Layer edits entry (one operation).
  'swap-instances': (c, a, sink, d) => a.layerEdits('swap-instances', () => swapInstances(writeHost(d, c.cmd), (c as Extract<ValidCommand, { cmd: 'swap-instances' }>).args), sink),
  'restyle-text': (c, a, sink, d) => a.layerEdits('restyle-text', () => restyleText(writeHost(d, c.cmd), (c as Extract<ValidCommand, { cmd: 'restyle-text' }>).args), sink),
  // #5317: the Phase 2c layer writes, previewed, then confirmed through the same Layer edits entry.
  'rename-layers': previewed('rename-layers', renameLayers),
  'set-layout': previewed('set-layout', setLayout),
  annotate: previewed('annotate', annotate),
  'set-text': previewed('set-text', setText),
  // #3309: read-only, from the main thread's memory of what the Activity drawer was told.
  activity: async (c, _a, sink, d) => {
    if (!d.activity) throw new Error('this plugin build keeps no activity log');
    sink.data(d.activity((c as Extract<ValidCommand, { cmd: 'activity' }>).args) as Record<string, unknown>);
  },
  'set-override': (c, a, sink) => {
    const args = (c as Extract<ValidCommand, { cmd: 'set-override' }>).args;
    return a.setOverride(args.changes, args.confirm ? args.previewHash : null, sink);
  },
  'panels-clean': (c, a, sink) => a.panelsClean((c as Extract<ValidCommand, { cmd: 'panels-clean' }>).args.confirm === true, [], (c as Extract<ValidCommand, { cmd: 'panels-clean' }>).args.of, (c as Extract<ValidCommand, { cmd: 'panels-clean' }>).args.previewHash ?? null, sink),
  // #3300 B: read-only, the main thread's facts plus a capped walk for the protected nodes (`agent-reads.ts`).
  context: async (c, _a, sink, d) => {
    if (!d.contextFacts) throw new Error('this plugin build gives the context command no facts');
    sink.data(await context(readHost(d, c.cmd), await d.contextFacts()));
  },
  readback: async (_c, a, sink, d) => {
    await a.seedFromFile(sink);
    sink.data({ components: await d.census() });
  },
};

const LOG_CAP = 500;
const PROGRESS_CAP = 400;

const fmt = (args: unknown[]): string =>
  args.map((x) => {
    if (typeof x === 'string') return x;
    if (x instanceof Error) return `${x.name}: ${x.message}`;
    try { return JSON.stringify(x); } catch { return String(x); }
  }).join(' ');

/**
 * Copy every console line printed while `run` is in flight into `sink`. Best-effort: a host whose
 * `console` cannot be reassigned simply yields no logs, and the command still runs.
 */
const teeConsole = async <T>(sink: (line: string) => void, run: () => Promise<T>): Promise<T> => {
  const c = console as unknown as Record<'log' | 'warn' | 'error', (...a: unknown[]) => void>;
  const orig = { log: c.log, warn: c.warn, error: c.error };
  let teed = false;
  try {
    for (const k of ['log', 'warn', 'error'] as const) {
      c[k] = (...a: unknown[]) => { try { sink(k === 'log' ? fmt(a) : `[${k}] ${fmt(a)}`); } catch { /* never fail a log */ } orig[k].apply(console, a); };
    }
    teed = true;
  } catch { /* a frozen console: no logs, same run */ }
  try {
    return await run();
  } finally {
    if (teed) { c.log = orig.log; c.warn = orig.warn; c.error = orig.error; }
  }
};

/**
 * Build the dispatcher. `dispatch(raw, transport)` never throws and always resolves to a result.
 *
 * ONE COMMAND AT A TIME, across transports: every call queues behind the previous one, so a mailbox
 * command and a bridge command can never interleave their writes into one file.
 */
export const createDispatcher = (deps: Deps) => {
  const now = deps.now ?? (() => new Date());
  // #2853: the scan's run lives here, for as long as the plugin stays loaded. Made at its first command, never here.
  // Since #2075 S2 (owner decision Q-SA11 A) it ships in both released plugins, so its branch is no longer `PRISM3_DEV`'s.
  let scanFacts: ReturnType<typeof createScanFacts> | null = null;
  let queue: Promise<unknown> = Promise.resolve();
  /** #4994: `stop-run`, answered at once: it is about the run the queue is waiting on. It is no run itself, so it is not
   *  announced, takes no hold and never touches the run's own record. */
  const stopOne = async (c: ValidCommand, transport: AgentTransport): Promise<AgentResult> => {
    const startedAt = now().toISOString();
    const base = { v: AGENT_PROTOCOL_VERSION, id: c.id, cmd: c.cmd, startedAt, engineVersion: ENGINE_VERSION, transport };
    const data: Record<string, unknown> = {};
    try { await ROUTES['stop-run'](c, deps.actions, { post: () => undefined, data: (d) => { Object.assign(data, d); } }, deps); }
    catch (e) { return failedResult({ id: c.id, cmd: c.cmd, transport, engineVersion: ENGINE_VERSION, at: startedAt }, { code: 'handler-threw', message: (e as Error)?.message ?? String(e) }); }
    return { ...base, ok: (data.stopRun as { stopping?: boolean } | undefined)?.stopping === true, finishedAt: now().toISOString(), result: { verdict: null, data, logs: [] } };
  };
  const dispatch = (raw: unknown, transport: AgentTransport): Promise<AgentResult> => {
    const early = parseCommand(raw);
    const stop = early.ok && early.command.cmd === 'stop-run' ? early.command : null;
    const next = (stop ? stopOne(stop, transport) : queue.then(() => runOne(raw, transport))).then((r) => {
      let fileName: string | null = null;
      try { fileName = deps.fileName?.() ?? null; } catch { /* a file that can't say its name still answers */ }
      return { ...r, fileName };
    });
    if (!stop) queue = next.catch(() => undefined);
    return next;
  };
  const runOne = async (raw: unknown, transport: AgentTransport): Promise<AgentResult> => {
    const startedAt = now().toISOString();
    let parsed = parseCommand(raw);
    // #2530, dev builds only: a dev command's envelope passes every envelope check and stops at `unknown-command`, the
    // one place a dev command is let through. `PRISM3_DEV` is false in a release, so this and `dev-commands.ts` go.
    if (PRISM3_DEV && !parsed.ok && parsed.error.code === 'unknown-command' && parsed.cmd === RUN_CODE) {
      const r = raw as { v: number; id: string; args?: unknown; issuedAt: string };
      const a = r.args === undefined ? {} : r.args;
      const rc = a && typeof a === 'object' && !Array.isArray(a) ? parseRunCode(a as Record<string, unknown>) : 'args for \'run-code\' must be an object';
      parsed = typeof rc === 'string'
        ? { ok: false, id: parsed.id, cmd: parsed.cmd, error: { code: 'bad-args', message: rc } }
        : { ok: true, command: { v: r.v, id: r.id, cmd: RUN_CODE, args: rc, issuedAt: r.issuedAt } };
    }
    // #2853, the same way: the file facts scan a step at a time (`scan-facts.ts`). In every build since #2075 S2 (Q-SA11 A).
    if (!parsed.ok && parsed.error.code === 'unknown-command' && parsed.cmd === SCAN_FACTS) {
      const r = raw as { v: number; id: string; args?: unknown; issuedAt: string };
      const a = r.args === undefined ? {} : r.args;
      const sf = a && typeof a === 'object' && !Array.isArray(a) ? parseScanFacts(a as Record<string, unknown>) : 'args for \'scan-facts\' must be an object';
      parsed = typeof sf === 'string'
        ? { ok: false, id: parsed.id, cmd: parsed.cmd, error: { code: 'bad-args', message: sf } }
        : { ok: true, command: { v: r.v, id: r.id, cmd: SCAN_FACTS, args: sf, issuedAt: r.issuedAt } };
    }
    if (!parsed.ok) {
      return failedResult({ id: parsed.id ?? '', cmd: parsed.cmd, transport, engineVersion: ENGINE_VERSION, at: startedAt }, parsed.error);
    }
    const c = parsed.command;
    // #4994: nobody can be asked through the file, so the tables, which take minutes to draw again, are not removed from there.
    if (transport === 'mailbox' && c.cmd === 'panels-clean' && c.args.of === 'tables' && c.args.confirm) {
      return failedResult({ id: c.id, cmd: c.cmd, transport, engineVersion: ENGINE_VERSION, at: startedAt }, { code: 'needs-person', message: TABLES_NEED_A_PERSON });
    }
    const refused = deps.refuse?.(c) ?? null;
    if (refused) {
      try { deps.forward?.(refused.post); } catch { /* a reader; see `forward` */ }
      return failedResult({ id: c.id, cmd: c.cmd, transport, engineVersion: ENGINE_VERSION, at: startedAt }, { code: refused.code ?? 'busy', message: refused.message });
    }
    const verdicts: MainToUi[] = [];
    const progress: AgentProgress[] = [];
    const data: Record<string, unknown> = {};
    const logs: string[] = [];
    let logsDropped = 0;
    const sink: ActionSink = {
      post(m) {
        if (m.type === 'component-progress' || m.type === 'style-guide-progress' || (m.type === 'run-progress' && (m.run === 'apply-theme' || m.run === 'update'))) {
          // A style-guide reading (#1778) is progress, not a verdict: it streams as phase `table`, never into
          // `verdicts`, where 41 readings would each count as an earlier verdict. So does an Apply Theme or update
          // reading (#4656), as its run's name: the bridge hears the run is alive from it.
          const p: AgentProgress = m.type === 'component-progress'
            ? { at: now().toISOString(), phase: m.phase, done: m.done, total: m.total, chunkMs: m.chunkMs }
            : m.type === 'style-guide-progress'
              ? { at: now().toISOString(), phase: 'table', done: m.done, total: m.total, chunkMs: m.tableMs }
              : { at: now().toISOString(), phase: m.run as 'apply-theme' | 'update', done: m.done, total: m.total, chunkMs: 0 };
          if (progress.length < PROGRESS_CAP) progress.push(p);
          // #6714: an update's last set, its usage sheets or its finish, with nothing to follow. A check's readings never say
          // it: a Stop then still skips every write.
          const past = m.type === 'run-progress' && m.run === 'update' && !m.more ? m : null;
          const last = past?.phase === 'draw' ? 'usage' as const : past && (past.phase === 'finish' || (past.phase === 'work' && past.done + 1 >= past.total)) ? true as const : undefined;
          deps.onProgress?.(c.id, p, m.type === 'run-progress' && m.run === 'update' && m.item ? m.item : undefined, last);
        } else {
          // The panel's per-line copy of the summary (#2177) is the drawer's alone: the agent's verdict is the message
          // without it, byte for byte what it was before the drawer drew lines. The panel's forward keeps it.
          verdicts.push(forAgent(m));
          try { deps.forward?.(m); } catch { /* the panel is a reader; its failure never fails the command */ }
        }
      },
      data(d) { Object.assign(data, d); },
    };
    const onLine = (line: string) => {
      if (logs.length < LOG_CAP) logs.push(line); else logsDropped++;
      deps.onLog?.(c.id, line);
    };
    try {
      deps.onStart?.(c.id, c.cmd, (c.cmd === 'update-components' || c.cmd === 'update-file') && c.args.confirm === true, c.cmd === 'build-components' ? c.args.def : undefined,
        (c.args as { confirm?: unknown } | undefined)?.confirm === true);
    } catch { /* a reader; see `forward` */ }
    try {
      // #2530: the dev command is a dev build's only; in a release the branch is folded away with `dev-commands.ts`.
      await teeConsole(onLine, () => (PRISM3_DEV && c.cmd === RUN_CODE
        ? runCode((c as Extract<ValidCommand, { cmd: 'run-code' }>).args, sink.data)
        : c.cmd === SCAN_FACTS
          ? (scanFacts ??= createScanFacts())(factsHost(deps, c.cmd), (c as Extract<ValidCommand, { cmd: 'scan-facts' }>).args, sink.data)
          : ROUTES[c.cmd as Exclude<AgentCmd, DevCmd>](c, deps.actions, sink, deps)));
    } catch (e) {
      if (!verdicts.length && !(e instanceof ReadRefusal)) try { deps.onThrew?.(c.cmd, e); } catch { /* a reader; see `forward` */ }
      // #3147: a read whose args this file cannot serve is the agent's to fix, not a plugin defect.
      return {
        ...failedResult({ id: c.id, cmd: c.cmd, transport, engineVersion: ENGINE_VERSION, at: startedAt },
          { code: e instanceof ReadRefusal ? e.code : 'handler-threw', message: e instanceof ReadRefusal || e instanceof KnownThrow ? (e as Error).message : handlerThrewMessage(c.cmd, (e as Error)?.message ?? String(e)) }),
        finishedAt: now().toISOString(),
        ...(progress.length ? { progress } : {}),
      };
    } finally {
      try { deps.onFinish?.(c.id, c.cmd); } catch { /* a reader; see `forward` */ }
    }
    if (logsDropped) logs.push(`… ${logsDropped} more lines not kept`);
    // A refusal that reached this sink (#1995) is the command's outcome, not a verdict: it carries no `ok`,
    // so the check below would read it as a success. `refuse` above declines first today; this is the
    // backstop if a guarded call is ever reached without it.
    const refusal = verdicts.find((v): v is Extract<MainToUi, { type: 'refused' }> => v.type === 'refused');
    if (refusal) {
      return {
        ...failedResult({ id: c.id, cmd: c.cmd, transport, engineVersion: ENGINE_VERSION, at: startedAt }, { code: refusal.code, message: refusal.message }),
        finishedAt: now().toISOString(),
      };
    }
    // One terminal verdict per action is the handlers' own invariant (#908); if more than one arrived,
    // the LAST is what the panel would be showing, and every one of them must be ok for the command to be.
    const verdict = verdicts.length ? verdicts[verdicts.length - 1] : null;
    if (verdicts.length > 1) data.earlierVerdicts = verdicts.slice(0, -1);
    // A write command that posted no verdict at all is not a success: the panel would still say pending.
    // A read posts no verdict: `status`, the read-only commands (#3147, #3309), `scan-facts` (#2853), and in a dev build
    // its dev command, whose value is its data (#2530).
    // #5316: a node write's value is its data too (`changed`, `refused`), so it posts no verdict either.
    const read = c.cmd === 'status' || (READ_COMMANDS as readonly string[]).includes(c.cmd) || (NODE_WRITE_COMMANDS as readonly string[]).includes(c.cmd) || c.cmd === SCAN_FACTS || (PRISM3_DEV && c.cmd === RUN_CODE);
    if (!verdict && !read) data.noVerdict = 'the handler returned without reporting a verdict';
    // #4992 S5 (B9): a run a person stopped short says so, and is not ok, whatever its last verdict's own `ok`.
    let stopped: { by: 'person' | 'agent'; at: string } | null = null;
    try { stopped = deps.stopped?.(c.id) ?? null; } catch { /* a reader; see `forward` */ }
    const ok = !stopped && (verdict !== null || read) && verdicts.every((v) => !('ok' in v) || v.ok);
    return {
      v: AGENT_PROTOCOL_VERSION, id: c.id, cmd: c.cmd, ok,
      startedAt, finishedAt: now().toISOString(), engineVersion: ENGINE_VERSION, transport,
      result: { verdict, data, logs },
      ...(progress.length ? { progress } : {}),
      ...(stopped ? { stopped: { by: stopped.by, at: stopped.at } } : {}),
    };
  };
  return dispatch;
};
export type Dispatch = ReturnType<typeof createDispatcher>;
