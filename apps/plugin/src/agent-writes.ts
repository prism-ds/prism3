/**
 * THE AGENT LINK'S NODE WRITES (#5316, #3147 Phase 2b; command names approved as Q3147.14 A). Today: `set-properties`.
 *
 * Each writes ONLY through the shared write guard (`agent-write-guard.ts`): the guard clears each listed layer, saves the
 * named version before the first write, and refuses a spec override on an instance, a call that removes or resets, and a
 * write to a layer it did not clear. A command here never calls a node's write methods itself.
 *
 * `set-properties` (T6 in the proposal's §1) sets an instance's COMPONENT PROPERTIES and nothing else: a variant option,
 * a boolean, a text value, or an instance swap to a component imported by key. It never writes a fill, padding, radius or
 * size, so it cannot make a spec override, and it touches no property the edit does not name. Each edit is checked whole
 * before it is written and is all or nothing: one property that cannot be set refuses the edit, with that property named.
 *
 * BOUNDED. An import by key can hang (60 s seen in the Mac mini's queue), so it races `IMPORT_TIMEOUT_MS` and a stalled
 * one refuses only its own edit. `budgetMs` stops the run between edits, with `partial: true` and the rest in `notRun`.
 *
 * MAIN THREAD, no plugin typings (the structural `WriteHost`), like `agent-reads.ts`.
 */
import type { SetPropertiesArgs, PropValue } from './agent-protocol';
import type { ReadNode } from './agent-reads';
import { HostRefused, openWriteGuard, type Refused, type WriteHost } from './agent-write-guard';

/** How long one import by key may take before its edit is refused. */
export const IMPORT_TIMEOUT_MS = 20_000;

const errText = (e: unknown): string => (e as Error)?.message ?? String(e);

/** `p`, or a rejection after `ms`. The timer is cleared either way. */
const within = <T>(p: Promise<T>, ms: number): Promise<T> => new Promise<T>((resolve, reject) => {
  const t = setTimeout(() => reject(new Error(`no answer after ${ms} ms`)), ms);
  p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
});

/** The instance's property key a name means: the key itself, or the one key whose name before `#` it is. */
const keyFor = (props: Record<string, unknown>, name: string): string | null => {
  if (Object.prototype.hasOwnProperty.call(props, name)) return name;
  const hits = Object.keys(props).filter((k) => k.includes('#') && k.slice(0, k.indexOf('#')) === name);
  return hits.length === 1 ? hits[0] : null;
};

/** A variant property's options, from the main component's set; null when they cannot be read. */
const variantOptions = async (n: ReadNode, key: string): Promise<string[] | null> => {
  try {
    const m = await n.getMainComponentAsync?.();
    const set = m?.parent?.type === 'COMPONENT_SET' ? m.parent : null;
    return set?.componentPropertyDefinitions?.[key]?.variantOptions ?? null;
  } catch { return null; }
};

/** `set-properties`: each edit's properties on its instance, through the guard. */
export const setProperties = async (host: WriteHost, args: SetPropertiesArgs, opts: { importTimeoutMs?: number; now?: () => number } = {}) => {
  const now = opts.now ?? (() => Date.now());
  const started = now();
  const guard = openWriteGuard(host, { cmd: 'set-properties', version: args.version, ids: args.edits.map((e) => e.id), protect: args.protect });
  const changed: Array<{ id: string; prop: string; before: unknown; after: unknown }> = [];
  const refused: Refused[] = [];
  const notRun: string[] = [];
  // Owner-approved wording (#5316, 2026-12-13): every `detail` below is agent-facing.
  for (const [i, edit] of args.edits.entries()) {
    if (args.budgetMs !== undefined && i > 0 && now() - started >= args.budgetMs) { notRun.push(...args.edits.slice(i).map((e) => e.id)); break; }
    const got = await guard.target(edit.id);
    if (!got.ok) { refused.push(got.refused); continue; }
    const n = got.target.layer;
    if (n.type !== 'INSTANCE') { refused.push({ id: edit.id, reason: 'not-instance', detail: `a ${n.type} layer has no component properties` }); continue; }
    const props = (n.componentProperties ?? {}) as Record<string, { type: string; value: unknown }>;
    const payload: Record<string, string | boolean> = {};
    let bad: Refused | null = null;
    for (const [name, value] of Object.entries(edit.props) as Array<[string, PropValue]>) {
      const key = keyFor(props, name);
      if (!key) { bad = { id: edit.id, reason: 'unknown-property', prop: name, detail: `the instance has ${Object.keys(props).join(', ') || 'no properties'}` }; break; }
      const type = props[key].type;
      const fail = (detail: string): Refused => ({ id: edit.id, reason: 'bad-value', prop: key, detail });
      if (type === 'BOOLEAN') { if (typeof value !== 'boolean') { bad = fail('a boolean property takes true or false'); break; } payload[key] = value; continue; }
      if (type === 'TEXT') { if (typeof value !== 'string') { bad = fail('a text property takes a string'); break; } payload[key] = value; continue; }
      if (type === 'VARIANT') {
        if (typeof value !== 'string') { bad = fail('a variant property takes one of its options, as a string'); break; }
        const options = await variantOptions(n, key);
        if (options && !options.includes(value)) { bad = fail(`not an option; the options are ${options.join(', ')}`); break; }
        payload[key] = value;
        continue;
      }
      if (type === 'INSTANCE_SWAP') {
        if (typeof value !== 'object' || value === null) { bad = fail('an instance swap property takes { key }: a component key'); break; }
        if (!host.importComponentByKeyAsync) { bad = fail('this host cannot import a component by key'); break; }
        let c: ReadNode;
        try { c = await within(host.importComponentByKeyAsync(value.key), opts.importTimeoutMs ?? IMPORT_TIMEOUT_MS); } catch (e) { bad = fail(`the component with key ${value.key} could not be imported: ${errText(e)}`); break; }
        if (!c || c.type !== 'COMPONENT') { bad = fail(`key ${value.key} is not a component`); break; }
        payload[key] = c.id;
        continue;
      }
      bad = fail(`a ${type} property cannot be set`);
      break;
    }
    if (bad) { refused.push(bad); continue; }
    const before = Object.fromEntries(Object.keys(payload).map((k) => [k, props[k].value]));
    try {
      await guard.write(got.target, { call: 'setProperties', args: [payload] });
    } catch (e) {
      if (!(e instanceof HostRefused)) throw e;
      // The host refused the values (a variant combination the set does not hold, say): nothing of this edit landed.
      refused.push({ id: edit.id, reason: 'bad-value', detail: `the host refused the edit: ${errText(e)}` });
      continue;
    }
    const after = (n.componentProperties ?? {}) as Record<string, { value: unknown }>;
    for (const k of Object.keys(payload)) changed.push({ id: edit.id, prop: k, before: before[k], after: after[k]?.value });
  }
  const v = guard.version();
  return { version: v?.title ?? null, versionId: v?.id ?? null, changed, refused, partial: notRun.length > 0, notRun };
};
