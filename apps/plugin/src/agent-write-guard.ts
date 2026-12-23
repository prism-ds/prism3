/**
 * THE AGENT LINK'S WRITE GUARD (#5316, #3147 Phase 2b; the proposal's §4, approved as Q3147.11 A and Q3147.12 A).
 *
 * Every command that writes a layer of the open file goes through ONE guard, made per command run by `openWriteGuard`.
 * A command never calls a write on a node itself: it asks the guard for each listed id (`target`), and writes only
 * through the guard (`write`), which holds these rules for every command at once:
 *
 *   · PROTECTED BY DEFAULT (Q3147.11 A). A layer on a page whose name contains `FINAL`, a locked layer and anything
 *     inside one, and an `Original · …` copy (the rebind skill's backups) and anything inside one, are refused. The
 *     rules are `PROTECTED_DEFAULTS`, the same constant `context` lists them from. `protect` can only ADD: layer ids
 *     and name patterns, each covering what is inside it too. Nothing in its shape removes a default
 *     (`parseCommand` refuses any other key).
 *   · A VERSION FIRST (Q3147.12 A). `version` is required (`parseCommand` refuses a command without one, before
 *     anything runs). The named version is saved before the FIRST write, through `version-title.ts`, the plugin's one
 *     caller of the host's save. A run that refuses every edit writes nothing, so it saves no version either, unless the
 *     refusals come after the save: a layer write's (#5317) second reading, and what the host itself refuses.
 *     An import by key brings a library component or style into the file, so it goes through `importing`, which saves
 *     the same version first (#5333). The save is one promise, so writes that overlap still save once (#5332).
 *   · ONLY WHAT IS LISTED. `write` takes only a target this guard handed out, so a command can write only the ids its
 *     args listed and the guard cleared. It never calls `resetOverrides`, never deletes, detaches, inserts or appends:
 *     those methods are refused by name (`NEVER_CALLED`).
 *   · NO SPEC OVERRIDE ON AN INSTANCE. A paint, padding, radius or size field (`SPEC_FIELDS`) is never written on an
 *     instance or on anything inside one. Component properties are not spec fields: `set-properties` writes them only.
 *     `swap-instances` calls `swapComponent` only, and `restyle-text` `setTextStyleIdAsync` only (#5316 part 2).
 *     The rule is DENY BY DEFAULT (#5328 review): on an instance or inside one, a write may only be a call named in
 *     `INSTANCE_CALLS`; any other field or method is a breach. A list of what is refused would have to know every
 *     route the host has to a spec field (`setBoundVariable('paddingLeft', …)`, `setFillStyleIdAsync`, `setRangeFills`,
 *     and whatever the host adds next), and the one it missed would pass. The allowlist misses nothing by construction:
 *     a command that needs a new call on an instance adds it here, in a diff a reviewer reads. `SPEC_FIELDS` and
 *     `SPEC_METHODS` only choose the message a breach carries. A field assigned on an instance is allowed the same way, by
 *     name in `INSTANCE_SETS_BY_CMD` (#5317): `rename-layers` its `name`, `annotate` its `annotations`.
 *
 * A breach of the last two is a defect in a command, not the agent's mistake: `write` throws `GuardBreach`, which the
 * dispatcher answers as `handler-threw`, and nothing more is written. The rest are the agent's to read: each refused
 * id comes back in the command's `refused` list with its reason.
 *
 * MAIN THREAD, but no plugin typings: the host is the structural `WriteHost` (`figma` in `main.ts`, `NodeShim` in
 * `test-agent-writes.ts`), so this file compiles under either tsconfig. NAMES NO BRAND: what a team protects beyond
 * the defaults reaches a command as `protect` data.
 */
import { PROTECTED_DEFAULTS, KnownThrow } from './agent-reads';
import type { ReadNode } from './agent-reads';
import type { ProtectArgs } from './agent-protocol';
import { saveVersion } from './version-title';

/** The host slice a node write uses. */
export type WriteHost = {
  getNodeByIdAsync(id: string): Promise<ReadNode | null>;
  saveVersionHistoryAsync?(title: string, description?: string): Promise<unknown>;
  importComponentByKeyAsync?(key: string): Promise<ReadNode>;
  /** #5366: a library's text style by its key, for `restyle-text`'s `styleKeys`. */
  importStyleByKeyAsync?(key: string): Promise<TextStyleLike>;
  /** #5316 part 2, `restyle-text`: the file's text styles, a style by id, and a font loaded before a style is attached. */
  getLocalTextStylesAsync?(): Promise<TextStyleLike[]>;
  getStyleByIdAsync?(id: string): Promise<TextStyleLike | { id: string; name: string } | null>;
  loadFontAsync?(font: { family: string; style: string }): Promise<void>;
  /** #5317: the file's own number variables, which `set-layout` binds by name. */
  variables?: { getLocalVariablesAsync?(type: 'FLOAT'): Promise<VariableLike[]>; getVariableByIdAsync?(id: string): Promise<{ name: string } | null> };
};
/** The slice of a variable `set-layout` reads. */
export type VariableLike = { id: string; name: string };
/** The slice of a text style `restyle-text` reads. */
export type TextStyleLike = { id: string; name: string; type?: string; fontName?: { family: string; style: string } | symbol; fontSize?: number | symbol };

/** Which default (or `protect`) refused a layer. `at` is the layer the rule matched: the target or one it is inside. */
export type ProtectRule = 'final' | 'locked' | 'original' | 'protect';
// Owner-approved wording (#5316, 2026-12-13): the reason and rule words below are agent-facing (each command's `refused` list).
export type Refused = {
  id: string;
  reason: 'not-found' | 'unreadable' | 'protected' | 'not-instance' | 'unknown-property' | 'bad-value'
    // DRAFT (#5317): the layer writes' own reasons.
    | 'in-instance' | 'not-a-layer' | 'not-text' | 'mixed' | 'font-unavailable' | 'changed';
  rule?: ProtectRule; at?: string; prop?: string; detail?: string;
};

/** Paint, padding, radius and size: never written on an instance or inside one (the proposal's §4). */
export const SPEC_FIELDS: ReadonlySet<string> = new Set([
  'fills', 'strokes', 'effects', 'fillStyleId', 'strokeStyleId', 'effectStyleId', 'opacity',
  'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'horizontalPadding', 'verticalPadding', 'itemSpacing', 'counterAxisSpacing',
  'cornerRadius', 'topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius',
  'width', 'height', 'resize', 'resizeWithoutConstraints', 'rescale', 'minWidth', 'maxWidth', 'minHeight', 'maxHeight',
  'layoutSizingHorizontal', 'layoutSizingVertical',
]);
/** Methods that write a spec field without naming it, and `setBoundVariable`'s spec fields (its first argument). */
export const SPEC_METHODS: ReadonlySet<string> = new Set(['setFillStyleIdAsync', 'setStrokeStyleIdAsync', 'setEffectStyleIdAsync', 'setRangeFills']);
/** The only writes an agent command makes on an instance or a layer inside one: calls, by name. Deny by default. */
// #5316 part 2: `swapComponent` (swap-instances, on the instance itself) and `setTextStyleIdAsync` (restyle-text, on a text
// layer inside an instance). Neither is a spec field: a swap changes the main component, and a text style re-attached
// only on a family, style and size match changes no paint, padding, radius or size it does not already have.
// #5316 review: keyed by command, so each may make only its own call: `restyle-text` calling `swapComponent` is a breach.
// A command not listed may make none.
export const INSTANCE_CALLS_BY_CMD: Readonly<Record<string, ReadonlySet<string>>> = {
  'set-properties': new Set(['setProperties']),
  'swap-instances': new Set(['swapComponent']),
  'restyle-text': new Set(['setTextStyleIdAsync']),
};
/** #5317: the fields a command may assign on an instance or a layer inside one. None is a spec field. */
export const INSTANCE_SETS_BY_CMD: Readonly<Record<string, ReadonlySet<string>>> = {
  'rename-layers': new Set(['name']),
  annotate: new Set(['annotations']),
};
/** Every command's instance calls together. */
export const INSTANCE_CALLS: ReadonlySet<string> = new Set(Object.values(INSTANCE_CALLS_BY_CMD).flatMap((c) => [...c]));
/** The spec field `op` writes, if it writes one: a field, a sizing method, a style or range-paint method, or a bound variable. */
const specFieldOf = (op: WriteOp): string | null => {
  const name = 'set' in op ? op.set : op.call;
  if (SPEC_FIELDS.has(name) || SPEC_METHODS.has(name)) return name;
  if ('call' in op && op.call === 'setBoundVariable' && SPEC_FIELDS.has(String(op.args?.[0]))) return `setBoundVariable(${String(op.args[0])})`;
  return null;
};
/** Methods no write command calls on a node, whatever it is. */
export const NEVER_CALLED: ReadonlySet<string> = new Set(['remove', 'resetOverrides', 'detachInstance', 'appendChild', 'insertChild']);

/** A guard rule a command broke: a defect in the command, never the agent's to fix. */
export class GuardBreach extends KnownThrow {}
/** The host refused the write itself (a value it does not take). The guard passed it; nothing of it landed. */
export class HostRefused extends Error {}
/** The named version could not be saved. It ends the run, where a layer that can't be read ends only its own edit (#5920). */
export class VersionUnsaved extends Error {}

/** One write: a field assigned, or a method called with its arguments. */
export type WriteOp = { set: string; value: unknown } | { call: string; args: unknown[] };

/** A listed layer the guard cleared for writing. Only `target` makes one. */
export type Target = { readonly id: string; readonly layer: ReadNode };

const errText = (e: unknown): string => (e as Error)?.message ?? String(e);

/** Whether `n` is an instance or sits inside one. */
export const inInstance = (n: ReadNode): boolean => {
  for (let p: ReadNode | null | undefined = n, i = 0; p && i < 500; p = p.parent, i++) if (p.type === 'INSTANCE') return true;
  return false;
};

/**
 * Why `n` is protected, or `null`. The page first (a FINAL page protects all of it), then the layer and each layer it
 * sits in, nearest first: locked, an original, an id or a name `protect` adds. Last, the page again: a page id or a
 * page-name pattern in `protect` protects everything on that page (#5328 review: the walk used to stop at the page
 * before `protect` was checked, so a page protected nothing, silently).
 */
export const protectedBy = (n: ReadNode, protect: ProtectArgs | undefined): { rule: ProtectRule; at: string } | null => {
  const chain: ReadNode[] = [];
  for (let p: ReadNode | null | undefined = n, i = 0; p && i < 500; p = p.parent, i++) chain.push(p);
  const page = chain.find((p) => p.type === 'PAGE');
  if (page && String(page.name).includes(PROTECTED_DEFAULTS.finalPageContains)) return { rule: 'final', at: page.id };
  const ids = new Set(protect?.ids ?? []);
  const names = (protect?.names ?? []).map((s) => new RegExp(s));
  const added = (p: ReadNode): boolean => ids.has(p.id) || names.some((r) => r.test(String(p.name)));
  for (const p of chain) {
    if (p.type === 'PAGE') return added(p) ? { rule: 'protect', at: p.id } : null;
    if (p.locked === true) return { rule: 'locked', at: p.id };
    if (String(p.name).startsWith(PROTECTED_DEFAULTS.originalPrefix)) return { rule: 'original', at: p.id };
    if (added(p)) return { rule: 'protect', at: p.id };
  }
  return null;
};

/**
 * The guard for one command run. `ids` are the layers its args list; `version` the title its args carry; `layers` how
 * many it lists, for the version's description.
 */
// Owner-approved wording (#5316, 2026-12-13): the `GuardBreach` messages below reach an agent as a `handler-threw` message.
export const openWriteGuard = (host: WriteHost, run: { cmd: string; version: string; ids: readonly string[]; protect?: ProtectArgs }) => {
  const listed = new Set(run.ids);
  const cleared = new WeakSet<object>();
  let saved: { title: string; id: string | null } | null = null;
  let saving: Promise<void> | null = null;
  let wrote = 0;
  /** The named version, saved once: every caller awaits the one save (#5332), so a refused save refuses them all. */
  const saveOnce = (): Promise<void> => saving ??= (async () => {
    // Owner-approved wording (#5316, 2026-12-13).
    try { const v = await saveVersion(host, { run: 'agent-write', title: run.version, cmd: run.cmd, layers: listed.size }); saved = { title: v.title, id: v.id }; } catch (e) { throw new VersionUnsaved(`${run.cmd}: the named version could not be saved, so nothing was written (${errText(e)})`); }
  })();
  return {
    /** A listed layer, cleared for writing, or why it is refused. Reads only. */
    async target(id: string): Promise<{ ok: true; target: Target } | { ok: false; refused: Refused }> {
      if (!listed.has(id)) throw new GuardBreach(`${run.cmd}: layer ${id} is not in the command's list`);
      let n: ReadNode | null;
      try { n = await host.getNodeByIdAsync(id); } catch (e) { return { ok: false, refused: { id, reason: 'unreadable', detail: errText(e) } }; }
      if (!n) return { ok: false, refused: { id, reason: 'not-found' } };
      let why: ReturnType<typeof protectedBy>;
      try { why = protectedBy(n, run.protect); } catch (e) { return { ok: false, refused: { id, reason: 'unreadable', detail: errText(e) } }; }
      if (why) return { ok: false, refused: { id, reason: 'protected', rule: why.rule, at: why.at } };
      const t: Target = { id, layer: n };
      cleared.add(t);
      return { ok: true, target: t };
    },
    /** Write `op` on a cleared target, saving the named version first if nothing has been written yet. */
    async write(t: Target, op: WriteOp): Promise<unknown> {
      if (!cleared.has(t) || !listed.has(t.id)) throw new GuardBreach(`${run.cmd}: a write reached layer ${t.id}, which the guard did not clear`);
      const name = 'set' in op ? op.set : op.call;
      if (NEVER_CALLED.has(name)) throw new GuardBreach(`${run.cmd}: ${name} is never called by an agent write`);
      if (inInstance(t.layer)) {
        const spec = specFieldOf(op);
        if (spec) throw new GuardBreach(`${run.cmd}: ${spec} on ${t.id} would be a spec override on an instance`);
        // Owner-approved wording (#5316, 2026-12-13).
        if (!('call' in op ? INSTANCE_CALLS_BY_CMD : INSTANCE_SETS_BY_CMD)[run.cmd]?.has(name)) throw new GuardBreach(`${run.cmd}: ${name} on ${t.id} is not a write an agent command makes on an instance`);
      }
      await saveOnce();
      wrote++;
      const node = t.layer as unknown as Record<string, unknown>;
      try {
        if ('set' in op) { node[op.set] = op.value; return undefined; }
        const f = node[op.call];
        if (typeof f !== 'function') throw new Error(`layer ${t.id} has no ${op.call}`);
        return await (f as (...a: unknown[]) => unknown).apply(node, op.args);
      } catch (e) { throw new HostRefused(errText(e)); }
    },
    /** Run an import by key, saving the named version first (#5333): the import adds to the file. The caller bounds it. */
    async importing<T>(load: () => Promise<T>): Promise<T> { await saveOnce(); return load(); },
    /** The version saved before the first write or import, or null when there was neither. */
    version: (): { title: string; id: string | null } | null => saved,
    writes: () => wrote,
  };
};
export type WriteGuard = ReturnType<typeof openWriteGuard>;
