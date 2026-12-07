/**
 * A NESTED INSTANCE'S TEXT, CARRIED ONTO THE SET'S OWN TEXT PROPERTY ACROSS AN UPDATE (#5094).
 *
 * PageNav.Item re-points to NavItem (#4981, `COMPONENT_RENAMES`' `def` entry): the set is renamed in place and every
 * placed item keeps its node and its current state. But PageNav.Item held its label as an override on a NESTED Link
 * instance (the `link` layer, Link's `label` TEXT property), and NavItem holds it as its own `label` TEXT property. The
 * update rebuilds each member without the nested Link, and Figma carries nothing from a removed layer's override to a new
 * property, so every placed item read the default "Nav item" after the first real update (JOB 134). The ledger's
 * `nest-text` entry names the pairing, and this module carries each placed instance across, in two steps around the
 * set's update, as `slot-text-migration.ts` does for Banner's body:
 *
 *   capture  BEFORE the set is touched, every instance of one of its members in the file is read: the nested instance
 *            (the entry's `nest`, by layer name) and each of its component properties that differs from the same nested
 *            instance in the instance's own member. A differing entry's `from` is a value to carry into `to`; any other
 *            differing property has no successor on the new set and is `lost`, named. An instance with neither is left
 *            out: it shows the new set's default after the update, as it showed the old default before.
 *   fill     AFTER the set is updated, each captured instance gets its values written with `setProperties`, then read back.
 *
 * NOTHING IS SILENT. A `lost` value is listed by the dry run before the update and by the apply after it. An instance
 * inside a main component follows that component's own update and is named, not written; an instance inside a placed
 * instance (an item in a placed PageNav) is written, as an override on that sublayer. A value the host refuses or does
 * not keep is a miss naming the instance.
 *
 * MEASURED ON THE SHIM, NOT ON A REAL HOST: the read of a nested instance's `componentProperties`, and `setProperties`
 * on a placed instance after its set changed. JOB 134's step 3, re-run on a fresh copy, is that probe.
 */
import type { ComponentRename } from '@prism3/engine'; import { failureDetail } from './host-detail';

type NestTextEntry = Extract<ComponentRename, { kind: 'nest-text' }>;
type Prop = { type?: string; value?: unknown };
/** The structural reads this module makes on the host. `figma`'s own nodes satisfy it. */
export type NestNode = {
  id?: string; name?: string; type?: string; parent?: NestNode | null; children?: readonly NestNode[];
  componentProperties?: Record<string, Prop>;
  getMainComponentAsync?(): Promise<NestNode | null>;
  getInstancesAsync?(): Promise<readonly NestNode[]>;
  setProperties?(p: Record<string, string>): void;
};

/** One placed instance: the values it carries (by the set's property name), and what it set that has nowhere to go.
 *  `arrow`: the nested Link showed its trailing icon, the item's menu arrow (`ARROW`), kept apart from `lost` because
 *  it has its own approved line. */
export type NestTextCapture = { id: string; name: string; page: string; member: string; values: Record<string, string>; lost: string[]; arrow?: true; owned?: true };
export type NestTextCarry = { nests: string[]; instances: NestTextCapture[] };

const bare = (k: string): string => k.split('#')[0];
/** THE MENU ARROW (#5094, owner decision C, 2026-12-07): on PageNav.Item, an item with children showed a chevron as its
 *  nested Link's trailing icon, swapped to a chevron glyph. A horizontal Nav item has no chevron (`expansion` is a
 *  vertical item's only, #5004 owner call 3), so the item keeps its label, stays horizontal with `expansion=none`, and
 *  the update says so in the owner's words (`ARROW_LINE`). The nested layer, and its two properties, by name. */
const ARROW = { nest: 'link', props: ['trailing icon', '↳ swap trailing icon'] } as const;
const isArrow = (nest: string, name: string): boolean => nest === ARROW.nest && (ARROW.props as readonly string[]).includes(name);
/** A capture with something the new set can't hold: a named `lost` value, or the menu arrow. */
export const nestLossy = (c: NestTextCapture): boolean => c.lost.length > 0 || c.arrow === true;
const pageOf = (n: NestNode): string => {
  let p = n.parent;
  try { while (p && p.type !== 'PAGE') p = p.parent; } catch { return ''; }
  return String(p?.name ?? '');
};
/** Inside a main component (or a set): the library's own build writes it, so the carry leaves it to that update. */
const insideComponent = (n: NestNode): boolean => {
  let p = n.parent;
  try { while (p) { if (p.type === 'COMPONENT' || p.type === 'COMPONENT_SET') return true; p = p.parent; } } catch { return false; }
  return false;
};
/** The first INSTANCE layer named `name` under `n`, not looking inside nested instances. */
const nestOf = (n: NestNode, name: string): NestNode | undefined => {
  for (const k of n.children ?? []) {
    if (k.type === 'INSTANCE' && k.name === name) return k;
    if (k.type === 'INSTANCE') continue;
    const f = nestOf(k, name);
    if (f) return f;
  }
  return undefined;
};
/** A property's value as a designer reads it in the panel: a variant's value bare, as the owner's example reads it
 *  ("hover"), a switch on or off, a swap as swapped, typed text in quotes. */
const shown = (p: Prop): string => typeof p.value === 'boolean' ? (p.value ? 'on' : 'off') : p.type === 'INSTANCE_SWAP' ? 'swapped' : p.type === 'VARIANT' && typeof p.value === 'string' ? p.value : JSON.stringify(p.value);

const instancesOf = async (set: NestNode, breathe?: () => Promise<void>): Promise<NestNode[]> => {
  const out: NestNode[] = [];
  const seen = new Set<string>();
  let k = 0;
  for (const m of set.children ?? []) {
    if (breathe && ++k % 24 === 0) await breathe();
    const list = m.getInstancesAsync ? await m.getInstancesAsync() : [];
    for (const i of list) { const id = String(i.id); if (!seen.has(id)) { seen.add(id); out.push(i); } }
  }
  return out;
};

/** Whether `set` still holds the old shape: a member that nests one of the entries' layers. */
export const holdsNest = (set: NestNode, entries: readonly NestTextEntry[]): boolean =>
  (set.children ?? []).some((m) => entries.some((e) => !!nestOf(m, e.nest)));

/**
 * Every placed instance of `set` whose nested instance a designer changed, read as it stands, before the set changes.
 * The defaults are the instance's own MEMBER's nested instance, read off the main component as it stands.
 */
export const captureNestText = async (set: NestNode, entries: readonly NestTextEntry[], breathe?: () => Promise<void>): Promise<{ carry: NestTextCarry; live: Map<string, NestNode> }> => {
  const nests = [...new Set(entries.map((e) => e.nest))];
  const instances: NestTextCapture[] = [];
  const live = new Map<string, NestNode>();
  for (const inst of await instancesOf(set, breathe)) {
    const member = await inst.getMainComponentAsync?.();
    const cap: NestTextCapture = { id: String(inst.id), name: String(inst.name ?? ''), page: pageOf(inst), member: String(member?.name ?? ''), values: {}, lost: [] };
    for (const nest of nests) {
      const placed = nestOf(inst, nest);
      if (!placed) continue;
      const main = member ? nestOf(member, nest) : undefined;
      const was = main?.componentProperties ?? {};
      for (const [key, p] of Object.entries(placed.componentProperties ?? {})) {
        const name = bare(key);
        const def = Object.entries(was).find(([k]) => bare(k) === name)?.[1];
        if (def && def.value === p.value) continue;
        const e = entries.find((x) => x.nest === nest && x.from === name);
        if (e && p.type === 'TEXT' && typeof p.value === 'string') cap.values[e.to] = p.value;
        else if (isArrow(nest, name)) cap.arrow = true;
        else cap.lost.push(lostLine(name, shown(p)));
      }
    }
    if (!Object.keys(cap.values).length && !nestLossy(cap)) continue;
    if (insideComponent(inst)) cap.owned = true;
    instances.push(cap);
    if (!cap.owned) live.set(cap.id, inst);
  }
  return { carry: { nests, instances }, live };
};

/** The instances read back from a capture kept on the set (`slot-carry.ts`, #3761's rule), found among the set's by id. */
export const keptNestLive = async (set: NestNode, kept: readonly NestTextCapture[], breathe?: () => Promise<void>): Promise<Map<string, NestNode>> => {
  const out = new Map<string, NestNode>();
  const want = new Set(kept.filter((c) => !c.owned).map((c) => c.id));
  if (!want.size) return out;
  for (const inst of await instancesOf(set, breathe)) if (want.has(String(inst.id))) out.set(String(inst.id), inst);
  return out;
};

// ---- the words (#5094, #5099: every line here is the owner's wording, owner-approved 2026-12-07) ----------------
// The words are Nav item's: `nav-item` is the only def with a `nest-text` entry. A new entry for another set needs its
// own wording from the owner before it ships.

/** The menu arrow's line, the owner's wording (#5094, owner-approved 2026-12-07). */
export const ARROW_LINE = "Couldn't keep this item's menu arrow: a horizontal Nav item doesn't have one yet.";
/** Any other value on the nested Link that a Nav item can't hold, such as a `state` override: one sentence per value,
 *  owner-approved 2026-12-07 (#5099). Each value gets the whole approved sentence, rather than one sentence listing
 *  several, so every line reads exactly as approved and no plural form is invented for the owner. */
const lostLine = (prop: string, value: string): string => `Couldn't keep this item's "${prop}" setting (${value}): a Nav item has no place for it.`;

/** Which item, as a designer finds it: `"‹label›" on ‹page›`, owner-approved 2026-12-07 (#5099). The label is the one
 *  the item carries. An item with no label to carry (one whose only change has nowhere to go) is named by its layer
 *  name instead, in the same quotes, as the layers panel shows it; an item with neither reads "An item". With no page
 *  (an item the host can't place on one), the line drops " on ‹page›" rather than naming an empty one. */
const who = (c: NestTextCapture): string => {
  const label = Object.values(c.values)[0] ?? (c.name || undefined);
  return `${label !== undefined ? JSON.stringify(label) : 'An item'}${c.page ? ` on ${c.page}` : ''}`;
};

/** One item's line, owner-approved 2026-12-07 (#5099): it keeps its label, or has nothing to carry, then the arrow's
 *  and each lost value's sentence. An item inside another component is that component's update's to write. */
export const nestTextLine = (c: NestTextCapture): string => {
  const where = who(c);
  if (c.owned) return `${where}: part of another component, so that component's update handles it.`;
  const head = Object.keys(c.values).length ? 'keeps its label.' : 'nothing to carry.';
  return [`${where}: ${head}`, ...(c.arrow ? [ARROW_LINE] : []), ...c.lost].join(' ');
};

/** The apply's line for what one item could not keep, after the update: the same prefix, then the menu arrow and each
 *  other value, in the owner's words (2026-12-07). */
export const nestLostLine = (c: NestTextCapture): string => [`${who(c)}:`, ...(c.arrow ? [ARROW_LINE] : []), ...c.lost].join(' ');

/** The set's summary line, owner-approved 2026-12-07 (#5099), then one line per item, every one listed. */
export const nestTextLines = (m: NestTextCarry): string[] => {
  const n = m.instances.length;
  const lossy = m.instances.filter(nestLossy).length;
  const count = `${n} item${n === 1 ? '' : 's'} in this file`;
  return [`Nav item: page names move from the old link onto each item's own label. ${count}${lossy ? `, ${lossy} with something that couldn't be kept` : ''}.`, ...m.instances.map(nestTextLine)];
};

// ---- the fill -------------------------------------------------------------------------------------------------

/** `lost` repeats each instance's line that names what could not carry, so the apply lists it after the update too.
 *  `pending`: the instances the fill could not write yet (the set's property not there), kept on the set for the next run. */
export type NestTextOutcome = { instances: number; /** values written and read back */ carried: number; lost: string[]; misses: string[]; pending: string[] };

/** Write each captured instance's values, after the set was updated, and read each back; a difference is a miss naming it. */
export const fillNestText = async (setName: string, live: Map<string, NestNode>, captured: NestTextCarry, breathe?: () => Promise<void>): Promise<NestTextOutcome> => {
  const out: NestTextOutcome = { instances: 0, carried: 0, lost: [], misses: [], pending: [] };
  let k = 0;
  for (const c of captured.instances) {
    if (c.owned) continue;
    if (breathe && ++k % 24 === 0) await breathe();
    if (nestLossy(c)) out.lost.push(nestLostLine(c));
    if (!Object.keys(c.values).length) continue;
    const inst = live.get(c.id);
    const where = `${setName} instance "${c.name}"`;
    if (!inst) { out.misses.push(`${where}: no longer in the file`); continue; }
    const keys = Object.keys(inst.componentProperties ?? {});
    const want: Record<string, string> = {};
    for (const [to, v] of Object.entries(c.values)) {
      const key = keys.find((x) => bare(x) === to);
      if (key) want[key] = v;
      else { out.misses.push(`${where}: has no "${to}" property after the update`); if (!out.pending.includes(c.id)) out.pending.push(c.id); }
    }
    if (!Object.keys(want).length) continue;
    try { inst.setProperties?.(want); } catch (err) { out.misses.push(`${where}: values -> REFUSED (${failureDetail(err)})`); continue; }
    // READ BACK every value written.
    for (const [key, v] of Object.entries(want)) {
      const got = inst.componentProperties?.[key]?.value;
      if (got !== v) out.misses.push(`${where}: ${bare(key)} reads ${JSON.stringify(got)}, expected ${JSON.stringify(v)}`);
      else out.carried++;
    }
    out.instances++;
  }
  return out;
};
