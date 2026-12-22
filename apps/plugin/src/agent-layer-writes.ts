/**
 * THE AGENT LINK'S LAYER WRITES (#5317, #3147 Phase 2c; command names approved as Q3147.14 A): `rename-layers`,
 * `set-layout`, `annotate` and `set-text`.
 *
 * PREVIEW, THEN CONFIRM. Each command is PLANNED whole before anything is written: `plan` reads every listed layer through
 * the write guard (`agent-write-guard.ts`), refuses what it must, and lists each write with its value before and after.
 * Without `confirm: true` that plan is the answer (`planned`, `refused`, `already`) with its `previewHash`: nothing is
 * written and no version is saved. `confirm: true` must echo that hash. The plan is made again under the file-wide hold,
 * and a hash that differs (other edits, or a listed layer that changed since) is refused whole, before the version.
 *
 * WRITTEN ONLY THROUGH THE GUARD, as the three Phase 2b commands are (`agent-writes.ts`), under the same Layer edits
 * operation (#5329). A preview does not take that operation: it writes nothing, so it has no Activity row.
 *
 *   · `rename-layers` (T11): the names given, or each listed instance back to its component's name. A page is no layer.
 *   · `set-layout` (T14): spacing on the auto layout, bound to a variable BY NAME (`parseCommand` refuses a raw number), and
 *     sizing. Never an instance or anything inside one: spacing goes on the parent's layout.
 *   · `annotate` (T13): adds, updates and removes the annotations its args name. An index is the annotation's place as the
 *     preview read it. The host takes the whole list at once, so every other annotation is written back as it was.
 *   · `set-text` (T15): the characters of text layers outside instances, their fonts loaded first. The host gives new
 *     characters one style, so a layer that mixes styles is refused rather than flattened.
 *
 * MAIN THREAD, no plugin typings (the structural `WriteHost`), like `agent-writes.ts`.
 */
import type { AnnotateArgs, PreviewArgs, ProtectArgs, RenameLayersArgs, SetLayoutArgs, SetTextArgs } from './agent-protocol';
import { ReadRefusal, type ReadNode } from './agent-reads';
import { HostRefused, inInstance, openWriteGuard, type Refused, type Target, type VariableLike, type WriteGuard, type WriteHost, type WriteOp } from './agent-write-guard';
import { IMPORT_TIMEOUT_MS, errText, within } from './agent-writes';
import { canon } from './persist-figma';

/** One value a write changes. `kind` and `index` are an annotation's. */
type Change = { id: string; prop: string; before: unknown; after: unknown; kind?: 'added' | 'updated' | 'removed'; index?: number };
/** One write, and what it changes. */
type Step = { op: WriteOp; changes: Change[] };
type Plan = { edits: Array<{ target: Target; steps: Step[] }>; refused: Refused[]; already: string[] };
type Opts = { now?: () => number; fontTimeoutMs?: number };
type WriteArgs = PreviewArgs & { version: string; protect?: ProtectArgs; budgetMs?: number };

/** FNV-1a, 32-bit, as 8 hex digits: a change signal for the preview, as `set-override`'s is. */
const fnv = (s: string): string => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
};
const bare = ({ id, prop, before, after }: Change) => ({ id, prop, before, after });

/** Plan `ids`, one layer at a time. `one` returns the layer's writes (none: it already is as asked), or why it is refused. */
const planEach = async (guard: WriteGuard, ids: readonly string[], one: (n: ReadNode, i: number) => Promise<Step[] | Omit<Refused, 'id'>>): Promise<Plan> => {
  const p: Plan = { edits: [], refused: [], already: [] };
  for (const [i, id] of ids.entries()) {
    const got = await guard.target(id);
    if (!got.ok) { p.refused.push(got.refused); continue; }
    let steps: Step[] | Omit<Refused, 'id'>;
    try { steps = await one(got.target.layer, i); } catch (e) { steps = { reason: 'unreadable', detail: errText(e) }; }
    if (!Array.isArray(steps)) p.refused.push({ id, ...steps });
    else if (steps.length) p.edits.push({ target: got.target, steps });
    else p.already.push(id);
  }
  return p;
};

/** The preview, or the confirmed write of the same plan. */
const previewOrWrite = async (host: WriteHost, cmd: string, args: WriteArgs, ids: readonly string[], opts: Opts, plan: (g: WriteGuard) => Promise<Plan>) => {
  const now = opts.now ?? (() => Date.now());
  const started = now();
  const guard = openWriteGuard(host, { cmd, version: args.version, ids, protect: args.protect });
  const { edits, refused, already } = await plan(guard);
  const planned = edits.flatMap((e) => e.steps.flatMap((s) => s.changes));
  const previewHash = fnv(canon([cmd, planned, refused, already]));
  if (args.confirm !== true) return { preview: true, previewHash, version: null, versionId: null, planned, changed: [] as Change[], refused, already, partial: false, notRun: [] as string[] };
  // DRAFT (#5317): this refusal, and every `detail` below, are agent-facing.
  if (args.previewHash !== previewHash) throw new ReadRefusal(`${cmd}: nothing was written, because these edits are not the ones previewed or a listed layer has changed since. Send it again without confirm to preview it`);
  const changed: Change[] = [];
  const notRun: string[] = [];
  for (const [i, { target, steps }] of edits.entries()) {
    if (args.budgetMs !== undefined && i > 0 && now() - started >= args.budgetMs) { notRun.push(...edits.slice(i).map((e) => e.target.id)); break; }
    for (const s of steps) {
      try { await guard.write(target, s.op); } catch (e) {
        if (!(e instanceof HostRefused)) throw e;
        // The layer's earlier writes landed and are in `changed`; its later ones are not tried.
        refused.push({ id: target.id, reason: 'bad-value', prop: s.changes[0].prop, detail: `the host refused the edit: ${errText(e)}` });
        break;
      }
      changed.push(...s.changes);
    }
  }
  const v = guard.version();
  return { preview: false, previewHash, version: v?.title ?? null, versionId: v?.id ?? null, planned, changed, refused, already, partial: notRun.length > 0, notRun };
};

/** `rename-layers`: the names given, or each instance's component name. */
export const renameLayers = async (host: WriteHost, args: RenameLayersArgs, opts: Opts = {}) => {
  const ids = 'renames' in args ? args.renames.map((r) => r.id) : args.ids;
  const { planned, changed, ...r } = await previewOrWrite(host, 'rename-layers', args, ids, opts, (g) => planEach(g, ids, async (n, i) => {
    if (n.type === 'PAGE' || n.type === 'DOCUMENT') return { reason: 'not-a-layer', detail: `${n.type} is not a layer; pages are never renamed` };
    let name: string;
    if ('renames' in args) name = args.renames[i].name;
    else {
      if (n.type !== 'INSTANCE') return { reason: 'not-instance', detail: `a ${n.type} layer has no component to take its name from` };
      const m = await n.getMainComponentAsync?.();
      if (!m) return { reason: 'unreadable', detail: "the instance's component could not be read" };
      name = String(m.parent?.type === 'COMPONENT_SET' ? m.parent.name : m.name);
    }
    return n.name === name ? [] : [{ op: { set: 'name', value: name }, changes: [{ id: n.id, prop: 'name', before: n.name, after: name }] }];
  }));
  return { ...r, planned: planned.map(bare), changed: changed.map(bare), renamed: changed.map(({ id, before, after }) => ({ id, before, after })) };
};

const PADDING = { top: 'paddingTop', right: 'paddingRight', bottom: 'paddingBottom', left: 'paddingLeft' } as const;
const SIZING = { h: 'layoutSizingHorizontal', v: 'layoutSizingVertical' } as const;
const isAuto = (n: ReadNode | null | undefined): boolean => ['HORIZONTAL', 'VERTICAL', 'GRID'].includes(String(n?.layoutMode));

/** `set-layout`: item spacing and padding bound to variables by name, and sizing, on layers outside instances. */
export const setLayout = async (host: WriteHost, args: SetLayoutArgs, opts: Opts = {}) => {
  const ids = args.edits.map((e) => e.id);
  let pool: VariableLike[] | null = null;
  const { planned, changed, ...r } = await previewOrWrite(host, 'set-layout', args, ids, opts, (g) => planEach(g, ids, async (n, i) => {
    if (inInstance(n)) return { reason: 'in-instance', detail: "spacing and sizing go on the layout around an instance, never on it or inside it" };
    const edit = args.edits[i];
    const steps: Step[] = [];
    // Sizing first: the host is likeliest to refuse it, and then nothing of the edit has landed.
    for (const axis of ['h', 'v'] as const) {
      const want = edit.sizing?.[axis];
      if (!want) continue;
      const field = SIZING[axis];
      const why = want === 'FILL' ? (isAuto(n.parent) ? null : 'FILL needs a parent with auto layout')
        : isAuto(n) || n.type === 'TEXT' || (want === 'FIXED' && isAuto(n.parent)) ? null
          : want === 'HUG' ? 'HUG needs a layer with auto layout, or a text layer' : 'FIXED needs a layer with auto layout or in one, or a text layer';
      if (why) return { reason: 'bad-value', prop: field, detail: why };
      if (n[field] !== want) steps.push({ op: { set: field, value: want }, changes: [{ id: n.id, prop: field, before: n[field] ?? null, after: want }] });
    }
    const spacing: Array<[field: 'itemSpacing' | typeof PADDING[keyof typeof PADDING], name: string]> = [
      ...(edit.itemSpacing === undefined ? [] : [['itemSpacing', edit.itemSpacing] as ['itemSpacing', string]]),
      ...(['top', 'right', 'bottom', 'left'] as const).flatMap((s) => (edit.padding?.[s] === undefined ? [] : [[PADDING[s], edit.padding[s]!] as [typeof PADDING[typeof s], string]])),
    ];
    for (const [field, name] of spacing) {
      if (!isAuto(n) || (field === 'itemSpacing' && n.layoutMode === 'GRID')) return { reason: 'bad-value', prop: field, detail: field === 'itemSpacing' ? 'the layer has no horizontal or vertical auto layout' : 'the layer has no auto layout' };
      pool ??= (await host.variables?.getLocalVariablesAsync?.('FLOAT')) ?? [];
      const hits = pool.filter((v) => v.name === name);
      if (hits.length !== 1) return { reason: 'bad-value', prop: field, detail: hits.length ? `${hits.length} number variables in this file are named ${name}` : `no number variable in this file is named ${name}` };
      const bound = (n.boundVariables?.[field] as { id?: string } | undefined)?.id;
      if (bound === hits[0].id) continue;
      const before = bound ? (await host.variables?.getVariableByIdAsync?.(bound))?.name ?? bound : n[field] ?? null;
      steps.push({ op: { call: 'setBoundVariable', args: [field, hits[0]] }, changes: [{ id: n.id, prop: field, before, after: name }] });
    }
    return steps;
  }));
  return { ...r, planned: planned.map(bare), changed: changed.map(bare) };
};

type Note = { label?: string; labelMarkdown?: string; properties?: readonly unknown[]; categoryId?: string };
const labelOf = (a: Note): string | null => a.label || a.labelMarkdown || null;
/** An annotation as it is written back. One read from the host may carry its text both ways, and only one may be set. */
const kept = ({ label, labelMarkdown, ...rest }: Note): Note => ({ ...rest, ...(labelMarkdown ? { labelMarkdown } : label ? { label } : {}) });

/** `annotate`: the annotations its args add, update and remove, each layer's list written once. */
export const annotate = async (host: WriteHost, args: AnnotateArgs, opts: Opts = {}) => {
  const add = args.add ?? [], update = args.update ?? [], remove = args.remove ?? [];
  const ids = [...new Set([...add, ...update, ...remove].map((x) => x.id))];
  /** Each listed layer's annotations as read, before any write: what an index means. */
  const annotations: Array<{ id: string; labels: Array<string | null> }> = [];
  const { planned, changed, ...r } = await previewOrWrite(host, 'annotate', args, ids, opts, (g) => planEach(g, ids, async (n) => {
    const now = (n as { annotations?: readonly Note[] }).annotations;
    if (!Array.isArray(now)) return { reason: 'bad-value', prop: 'annotations', detail: `a ${n.type} layer takes no annotations` };
    annotations.push({ id: n.id, labels: now.map(labelOf) });
    const mine = <T extends { id: string }>(xs: readonly T[]): T[] => xs.filter((x) => x.id === n.id);
    const ups = mine(update), outs = mine(remove);
    const off = [...ups, ...outs].find((x) => x.index >= now.length);
    if (off) return { reason: 'bad-value', prop: 'annotations', detail: `there is no annotation ${off.index}; the layer has ${now.length}` };
    const changes: Change[] = [];
    const next: Note[] = [];
    for (const [index, a] of now.entries()) {
      const up = ups.find((x) => x.index === index);
      const before = labelOf(a);
      if (outs.some((x) => x.index === index)) { changes.push({ id: n.id, prop: 'annotation', before, after: null, kind: 'removed', index }); continue; }
      if (!up || up.label === before) { next.push(kept(a)); continue; }
      const { label: _l, labelMarkdown: _m, ...rest } = a;
      next.push({ ...rest, label: up.label });
      changes.push({ id: n.id, prop: 'annotation', before, after: up.label, kind: 'updated', index });
    }
    for (const x of mine(add)) { changes.push({ id: n.id, prop: 'annotation', before: null, after: x.label, kind: 'added', index: next.length }); next.push({ label: x.label }); }
    return changes.length ? [{ op: { set: 'annotations', value: next }, changes }] : [];
  }));
  const of = (kind: Change['kind']) => changed.filter((c) => c.kind === kind);
  return {
    ...r, planned, changed: changed.map(bare), annotations,
    added: of('added').map(({ id, index, after }) => ({ id, index, label: after })),
    updated: of('updated').map(({ id, index, before, after }) => ({ id, index, before, after })),
    removed: of('removed').map(({ id, index, before }) => ({ id, index, label: before })),
  };
};

/** What a run of text can differ in. New characters take one style, so a layer with more than one run is left alone. */
const RUN_FIELDS = ['fontName', 'fontSize', 'fills', 'fillStyleId', 'textStyleId', 'textDecoration', 'textCase', 'lineHeight', 'letterSpacing', 'hyperlink', 'listOptions', 'indentation', 'boundVariables'];

/** `set-text`: the characters of text layers outside instances, fonts first. */
export const setText = async (host: WriteHost, args: SetTextArgs, opts: Opts = {}) => {
  const ids = args.edits.map((e) => e.id);
  /** Each face asked for once: why it could not be loaded, or null. An uninstalled font can hang, so each has a timeout. */
  const faces = new Map<string, Promise<string | null>>();
  const load = (f: { family: string; style: string }): Promise<string | null> => {
    const key = `${f.family}|${f.style}`;
    if (!faces.has(key)) faces.set(key, within(Promise.resolve(host.loadFontAsync?.(f)), opts.fontTimeoutMs ?? IMPORT_TIMEOUT_MS).then(() => null, (e) => `${f.family} ${f.style} could not be loaded: ${errText(e)}`));
    return faces.get(key)!;
  };
  const { planned, changed, ...r } = await previewOrWrite(host, 'set-text', args, ids, opts, (g) => planEach(g, ids, async (n, i) => {
    if (n.type !== 'TEXT') return { reason: 'not-text', detail: `the layer is ${n.type}, not TEXT` };
    if (inInstance(n)) return { reason: 'in-instance', detail: "text inside an instance is set with set-properties, on the instance's text property" };
    const after = args.edits[i].characters;
    if (n.characters === after) return [];
    if (n.boundVariables?.characters) return { reason: 'bad-value', prop: 'characters', detail: "the layer's text is bound to a variable" };
    const font = (n as { fontName?: unknown }).fontName as { family: string; style: string } | symbol | undefined;
    if (!font || typeof font !== 'object' || (n.getStyledTextSegments?.(RUN_FIELDS).length ?? 1) > 1) return { reason: 'mixed', detail: 'the layer mixes text styles, and new text would take only the first' };
    const why = await load(font);
    if (why) return { reason: 'font-unavailable', detail: why };
    return [{ op: { set: 'characters', value: after }, changes: [{ id: n.id, prop: 'characters', before: n.characters, after }] }];
  }));
  return { ...r, planned: planned.map(bare), changed: changed.map(bare) };
};
