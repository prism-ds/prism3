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
 *            differing property has no successor on the new set and is `lost`, named, except a trailing icon showing the
 *            down arrow, which carries as `expansion=collapsed` (`ARROW`, #5115). What is set by hand on a layer in the
 *            nested instance, which no property says (#6917), is read by value too (`holdOn`): how its label looks goes
 *            to the set's own label, and anything else is `lost`, named. An instance with none of these is left
 *            out: it shows the new set's default after the update, as it showed the old default before.
 *   fill     AFTER the set is updated, each captured instance gets its values written with `setProperties`, then read back.
 *
 * NOTHING IS SILENT. A `lost` value is listed by the dry run before the update and by the apply after it. An instance
 * inside a variant of a set Prism3 built follows that set's own update and is named, not written. One inside a person's own
 * component has no such update, so it is written (#6917), before the copies of it, which then show it. An instance inside a placed
 * instance (an item in a placed PageNav) is written, as an override on that sublayer. A value the host refuses or does
 * not keep is a miss naming the instance.
 *
 * MEASURED ON THE SHIM, NOT ON A REAL HOST: the read of a nested instance's `componentProperties`, and `setProperties`
 * on a placed instance after its set changed. JOB 134's step 3, re-run on a fresh copy, is that probe.
 */
import { instancesInFile } from './live-instances';
import type { ComponentRename } from '@prism3/engine'; import { failureDetail } from './host-detail';
import { copiedFrom, differIn, holdOn, LOOK, places, unworn, wear, type Held, type Worn } from './carry-overrides';
import { builtByPrism3, readBaseline } from './member-baseline';
import { canon, NS } from './persist-figma';
import { STAMP_KEY } from './write-components';
import { changedLine, changedSince, refusedLine, type LoadFaces } from './slot-carry';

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
 *  `arrow`: the nested Link's trailing icon was changed and is not a down arrow on show, so it can't carry. Kept apart
 *  from `lost` because it has its own approved line. A down arrow on show is a value: `expansion` (`ARROW`). */
export type NestTextCapture = { id: string; name: string; page: string; member: string; values: Record<string, string>; /** #6917: how the label looked, where that was set by hand. */ look?: Worn[]; lost: string[]; arrow?: true; owned?: true;
  /** #5718: the label already written, kept only to name the item (`reportOnly`). Never a value to write. */ named?: string;
  /** #5893: read back from an unfinished run, the values changed since, by property. Read each time, never written. */ changed?: string[];
  /** #5890: changed while the update was running. */ meanwhile?: true };
export type NestTextCarry = { nests: string[]; instances: NestTextCapture[] };

const bare = (k: string): string => k.split('#')[0];
/** THE MENU ARROW (#5115, owner decision Q5 A, 2026-12-22): on PageNav.Item, an item with children showed a down arrow as
 *  its nested Link's trailing icon. A horizontal Nav item shows one at `expansion=collapsed`, so an item showing `icon`
 *  carries `value` into `to`. Any other trailing icon has no place there, and the update says so (`ARROW_LINE`). The
 *  nested layer, its switch and its swap, by name. */
const ARROW = { nest: 'link', show: 'trailing icon', swap: '↳ swap trailing icon', icon: 'icon/chevron-down', to: 'expansion', value: 'collapsed', none: 'none' } as const;
const isArrow = (nest: string, name: string): boolean => nest === ARROW.nest && (name === ARROW.show || name === ARROW.swap);
/** Whether a placed nested Link shows the down arrow: its trailing icon is on, and the icon instance in it is one of
 *  `ARROW.icon`. Read off the instance's main component, not the swap's value, which is only a node id. The trailing icon
 *  is the one icon a Link holds. An icon that can't be read is not taken for an arrow, so it is named as not kept. */
const showsArrow = async (nest: string, link: NestNode): Promise<boolean> => {
  if (nest !== ARROW.nest || Object.entries(link.componentProperties ?? {}).find(([k]) => bare(k) === ARROW.show)?.[1]?.value !== true) return false;
  const under = async (n: NestNode): Promise<boolean> => {
    for (const k of n.children ?? []) {
      if (k.type === 'INSTANCE' ? (await k.getMainComponentAsync?.())?.name === ARROW.icon : await under(k)) return true;
    }
    return false;
  };
  try { return await under(link); } catch { return false; }
};
/** Whether an item has anything to write. */
export const toWrite = (c: NestTextCapture): boolean => Object.keys(c.values).length > 0 || !!c.look?.length;
/** The label an item carries, if any: the one value that is not the arrow's. */
const labelOf = (c: NestTextCapture): string | undefined => Object.entries(c.values).find(([to]) => to !== ARROW.to)?.[1];
/** An item whose label is written, cut to what is still to report (#5718): no value left to write, and the label kept as
 *  the name its line gives it. */
export const reportOnly = (c: NestTextCapture): NestTextCapture => {
  const label = labelOf(c) ?? c.named;
  const { look: _look, ...rest } = c;
  return { ...rest, values: {}, ...(label !== undefined ? { named: label } : {}) };
};
/** A capture with something the new set can't hold: a named `lost` value, or its trailing icon. */
export const nestLossy = (c: NestTextCapture): boolean => c.lost.length > 0 || c.arrow === true;
const pageOf = (n: NestNode): string => {
  let p = n.parent;
  try { while (p && p.type !== 'PAGE') p = p.parent; } catch { return ''; }
  return String(p?.name ?? '');
};
/** Inside a variant Prism3 built, of a set: that set's own update writes it, so the carry leaves it to that. Owned by the stamp and the
 *  record, never the name (#2510). A component of a person's own has no update to write it (#6917). */
const insidePrism3 = (n: NestNode): boolean => {
  try {
    let p = n.parent;
    while (p && p.type !== 'COMPONENT') p = p.parent;
    if (!p || p.parent?.type !== 'COMPONENT_SET') return false;
    const reads = (p.parent.children ?? []).map((m) => ({ id: m.id === undefined ? undefined : String(m.id), stamp: (m as { getSharedPluginData?(ns: string, k: string): string }).getSharedPluginData?.(NS, STAMP_KEY) ?? '', recordId: readBaseline(m)?.id }));
    const own = reads.find((r) => r.id === String(p!.id));
    return !!own && builtByPrism3(reads)(own);
  } catch { return false; }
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
/** The nested instance on a placed one: the layer standing where the component's own does, whatever somebody renamed it to (#6917). */
const nestOn = (inst: NestNode, member: NestNode | null | undefined, name: string): NestNode | undefined => {
  const own = member ? nestOf(member, name) : undefined, at = own && [...places(member as Record<string, unknown>)].find(([, x]) => x === own || (x.id !== undefined && x.id === own.id))?.[0];
  const there = at === undefined ? undefined : places(inst as Record<string, unknown>).get(at) as NestNode | undefined;
  return there?.type === 'INSTANCE' ? there : nestOf(inst, name);
};
/** What differs between two texts that each have one look throughout, by field; `null` where either has more, or can't be read. */
const RUN = ['fontName', 'fontSize', 'fills', 'textDecoration', 'textCase', 'letterSpacing', 'lineHeight', 'hyperlink', 'textStyleId'];
const runDiffers = (a: Record<string, any>, b: Record<string, any> | undefined): string[] | null => {
  const run = (n: Record<string, any> | undefined): Record<string, unknown> | null => { try { const l = n?.getStyledTextSegments?.(RUN) as Record<string, unknown>[] | undefined; return l?.length === 1 ? l[0] : null; } catch { return null; } };
  const x = run(a), y = run(b);
  return x && y && RUN.filter((k) => canon(x[k] ?? null) !== canon(y[k] ?? null));
};
/** A property's value as a designer reads it in the panel: a variant's value bare, as the owner's example reads it
 *  ("hover"), a switch on or off, a swap as swapped, typed text in quotes. */
const shown = (p: Prop): string => typeof p.value === 'boolean' ? (p.value ? 'on' : 'off') : p.type === 'INSTANCE_SWAP' ? 'swapped' : p.type === 'VARIANT' && typeof p.value === 'string' ? p.value : JSON.stringify(p.value);

/** The set's own label on an instance: the text layer named as its property is. */
const labelLayer = (n: NestNode | null | undefined, name: string): NestNode | undefined => {
  for (const k of n?.children ?? []) { const f = k.type === 'TEXT' && k.name === name ? k : k.type === 'INSTANCE' ? undefined : labelLayer(k, name); if (f) return f; }
  return undefined;
};
/** What each field is called where it couldn't be kept. DRAFT (#6917). */
const FIELD: Record<string, string> = { fills: 'color', fillStyleId: 'color style', strokes: 'stroke color', effects: 'effect', reactions: 'prototype link', fontSize: 'text size', fontName: 'font', textStyleId: 'text style', styledTextSegments: 'styling on part of the text', visible: 'visibility', explicitVariableModes: 'variable mode', annotations: 'annotation', mainComponent: 'swapped component', componentProperties: 'nested properties' };
const fieldName = (f: string): string => FIELD[f] ?? f.replace(/([A-Z])/g, ' $1').toLowerCase();
/** One thing that can't be kept. `key`: where it is, the field and its value, so a copy's own is told from the one it only shows. */
type Loss = { line: string; key: string };
/** #6917: WHAT IS SET BY HAND INSIDE THE NESTED INSTANCE, WHICH THE UPDATE TAKES AWAY. What one of its properties drives is that property's,
 *  read by the caller. The name of a layer that goes, and what Figma binds where a paint is bound, are not somebody's to keep. */
const setInside = async (inst: NestNode, member: NestNode | null | undefined, placed: NestNode, from: string, find: (id: string) => Promise<unknown>): Promise<{ look: Worn[]; lost: Loss[] }> => {
  const at = places(inst as Record<string, unknown>), twins = places((member ?? {}) as Record<string, unknown>);
  const root = [...at].find(([, x]) => x === placed || (x.id !== undefined && x.id === placed.id))?.[0];
  const look: Worn[] = [], lost: Loss[] = [];
  if (root === undefined) return { look, lost };
  const { held, no = [] } = await holdOn(inst as Record<string, unknown>, member, find);
  const swaps = Object.values(placed.componentProperties ?? {}).some((p) => p.type === 'INSTANCE_SWAP');
  const others = (x: Record<string, any> | undefined): string => JSON.stringify(Object.entries(x?.boundVariables ?? {}).filter(([, b]) => !Array.isArray(b)).sort(([a], [b]) => (a < b ? -1 : 1)));
  const mine = ([...held, ...no] as Held[]).filter((h) => h.at === root || h.at.startsWith(`${root}.`));
  const lose = (h: Held, field: string, value = 'set by hand'): void => { lost.push({ line: lostLine(fieldName(field), value), key: canon([h.at, field, h.said]) }); };
  // Another component put in its place: its words aren't the label's. A variant of the same set is said by its properties. One with no parent, as a
  // library's own can have, is known by its own id, and one Figma won't give is named, since what was on it may be lost.
  const mainOf = async (n: NestNode | undefined): Promise<NestNode | null> => { try { return await n?.getMainComponentAsync?.() ?? null; } catch { return null; } };
  const shows = await mainOf(placed), was = await mainOf(twins.get(root) as NestNode | undefined);
  const same = !!shows && !!was && (shows.id === was.id || (shows.parent?.id !== undefined && shows.parent.id === was.parent?.id));
  if (placed.getMainComponentAsync && was && !same) lost.push({ line: lostLine(fieldName('mainComponent'), 'set by hand'), key: canon([root, 'mainComponent', shows ? shows.id : `unread on ${inst.id}`]) });
  for (const h of mine) {
    const x = at.get(h.at)!, refs = (x.componentPropertyReferences ?? {}) as Record<string, string>, twin = twins.get(h.at);
    if (h.field === 'name' || refs[h.field] || (h.at === root && (h.field === 'mainComponent' || h.field === 'componentProperties'))) continue;
    // An icon in it is the one its swap property shows, which has its own line (`ARROW`).
    if (h.field === 'mainComponent' && swaps) continue;
    if (h.field === 'styledTextSegments') {
      // One look throughout: each part of it is a field of the text's own, and only one Figma didn't list there is still to be said.
      const differs = runDiffers(x, twin);
      if (differs) { for (const f of differs) if (!mine.some((o) => o.at === h.at && o.field === f)) lose(h, f); continue; }
    }
    if (h.field === 'boundVariables' && others(x) === others(twin)) continue;
    const label = h.type === 'TEXT' && (refs.characters ? bare(refs.characters) === from : h.own === from);
    if (label && !no.includes(h) && h.raw !== undefined && LOOK.includes(h.field)) look.push({ field: h.field, raw: h.raw, said: h.said });
    else lose(h, h.field, /^(string|number|boolean)$/.test(typeof h.raw) && !/Id$/.test(h.field) ? String(h.raw) : undefined);
  }
  return { look, lost };
};

const instancesOf = async (set: NestNode, breathe?: () => Promise<void>): Promise<NestNode[]> => {
  const out: NestNode[] = [];
  const seen = new Set<string>();
  let k = 0;
  for (const m of set.children ?? []) {
    if (breathe && ++k % 24 === 0) await breathe();
    const list = await instancesInFile(m);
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
  const all = (await instancesOf(set, breathe)).sort((a, b) => copiedFrom(a.id).length - copiedFrom(b.id).length), here = new Map(all.map((i) => [String(i.id), i] as const));
  const host = (globalThis as { figma?: { getNodeByIdAsync?(id: string): Promise<unknown> } }).figma;
  const find = async (id: string): Promise<unknown> => here.get(id) ?? await host?.getNodeByIdAsync?.(id) ?? null;
  const named = new Map<string, string[]>();
  for (const inst of all) {
    const member = await inst.getMainComponentAsync?.();
    const cap: NestTextCapture = { id: String(inst.id), name: String(inst.name ?? ''), page: pageOf(inst), member: String(member?.name ?? ''), values: {}, lost: [] };
    for (const nest of nests) {
      const placed = nestOn(inst, member, nest);
      if (!placed) continue;
      const main = member ? nestOf(member, nest) : undefined;
      const was = main?.componentProperties ?? {};
      const arrow = await showsArrow(nest, placed);
      if (arrow) cap.values[ARROW.to] = ARROW.value;
      for (const [key, p] of Object.entries(placed.componentProperties ?? {})) {
        const name = bare(key);
        const def = Object.entries(was).find(([k]) => bare(k) === name)?.[1];
        if (def && def.value === p.value) continue;
        const e = entries.find((x) => x.nest === nest && x.from === name);
        if (e && p.type === 'TEXT' && typeof p.value === 'string') cap.values[e.to] = p.value;
        else if (isArrow(nest, name)) { if (!arrow) cap.arrow = true; }
        else cap.lost.push(lostLine(name, shown(p)));
      }
      const e = entries.find((x) => x.nest === nest), set = e && await setInside(inst, member, placed, e.from, find);
      if (set?.look.length) cap.look = [...cap.look ?? [], ...set.look];
      // What a copy only shows from the one it is a copy of is named there, unless that one is left to its own set's update, which says nothing of it.
      const above = new Set(copiedFrom(inst.id).flatMap((id) => named.get(id) ?? []));
      cap.lost.push(...new Set((set?.lost ?? []).filter((l) => !above.has(l.key)).map((l) => l.line)));
      if (set?.lost.length && !insidePrism3(inst)) named.set(cap.id, [...named.get(cap.id) ?? [], ...set.lost.map((l) => l.key)]);
    }
    if (!toWrite(cap) && !nestLossy(cap)) continue;
    if (insidePrism3(inst)) cap.owned = true;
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

/** #5893: the values of a saved item that were changed since, by property. The arrow is a variant, so an item nobody
 *  touched reads the one the update moves it to, `none`, not the set's default. */
export const changedValues = (c: NestTextCapture, props: Record<string, Prop> | undefined, defs: Record<string, { defaultValue?: unknown }> | undefined): string[] =>
  Object.keys(c.values).filter((to) => changedSince(props, to === ARROW.to ? { [to]: { defaultValue: ARROW.none } } : defs, to, c.values[to]));

/** #6917: a saved item with a `look` this version can read, or without one. Checked here, not in `slot-carry.ts`: that is the executor's too. */
export const readLook = (c: NestTextCapture): void => {
  const l: unknown = c.look;
  if (l !== undefined && !(Array.isArray(l) && l.every((w) => !!w && typeof w === 'object' && typeof w.field === 'string' && typeof w.said === 'string' && 'raw' in w))) delete c.look;
};
/** #6917: the same for how a saved item's label looks: a field that reads neither as saved nor as its variant's own was set since. */
export const changedLook = async (c: NestTextCapture, inst: NestNode | undefined, to: string): Promise<string[]> => {
  const at = c.look?.length ? labelLayer(inst, to) : undefined, own = at && labelLayer(await inst!.getMainComponentAsync?.(), to), out: string[] = [];
  if (at && own) for (const w of c.look!) if ((await unworn(at, [w])).length && await differIn(at, own, w.field)) out.push(w.field);
  return out;
};

// ---- the words (#5094, #5099: every line here is the owner's wording, owner-approved 2026-12-07) ----------------
// The words are Nav item's: `nav-item` is the only def with a `nest-text` entry. A new entry for another set needs its
// own wording from the owner before it ships.

/** The line for a trailing icon that is not a down arrow, the owner's wording (#5115 Q5 A, owner-approved 2026-12-22). */
export const ARROW_LINE = "Couldn't keep this item's trailing icon: a Nav item can only show a menu arrow there.";
/** Any other value on the nested Link that a Nav item can't hold, such as a `state` override: one sentence per value,
 *  owner-approved 2026-12-07 (#5099). Each value gets the whole approved sentence, rather than one sentence listing
 *  several, so every line reads exactly as approved and no plural form is invented for the owner. */
const lostLine = (prop: string, value: string): string => `Couldn't keep this item's "${prop}" setting (${value}): a Nav item has no place for it.`;

/** Which item, as a designer finds it: `"‹label›" on ‹page›`, owner-approved 2026-12-07 (#5099). The label is the one
 *  the item carries. An item with no label to carry (one whose only change has nowhere to go) is named by its layer
 *  name instead, in the same quotes, as the layers panel shows it; an item with neither reads "An item". With no page
 *  (an item the host can't place on one), the line drops " on ‹page›" rather than naming an empty one. */
const who = (c: NestTextCapture): string => {
  const label = labelOf(c) ?? c.named ?? (c.name || undefined);
  return `${label !== undefined ? JSON.stringify(label) : 'An item'}${c.page ? ` on ${c.page}` : ''}`;
};

/** Some of an item's saved values, as a line names them. DRAFT (#5893). */
const savedValues = (c: NestTextCapture, names: readonly string[]): string => names.map((to) => (to in c.values ? `${to} ${JSON.stringify(c.values[to])}` : `a ${fieldName(to)} set by hand`)).join(', ');

/** One item's line, owner-approved 2026-12-07 (#5099): it keeps its label, or has nothing to carry, then the trailing
 *  icon's and each lost value's sentence. An item inside another component is that component's update's to write. No
 *  words are approved yet for a kept arrow, so an item that carries only one claims neither, and `nestTextLines` leaves
 *  out its line when nothing was lost (#5115). */
export const nestTextLine = (c: NestTextCapture): string => {
  const where = who(c);
  if (c.changed?.length) return changedLine(where, savedValues(c, c.changed));
  if (c.owned) return `${where}: part of another component, so that component's update handles it.`;
  const head = labelOf(c) !== undefined ? ['keeps its label.'] : toWrite(c) ? [] : ['nothing to carry.'];
  return [`${where}:`, ...head, ...(c.arrow ? [ARROW_LINE] : []), ...c.lost].join(' ');
};

/** The apply's line for what one item could not keep, after the update: the same prefix, then the trailing icon and each
 *  other value, in the owner's words (2026-12-07). */
export const nestLostLine = (c: NestTextCapture): string => [`${who(c)}:`, ...(c.arrow ? [ARROW_LINE] : []), ...c.lost].join(' ');

/** The set's summary line, owner-approved 2026-12-07 (#5099), then one line per item, every one with a
 *  label or a loss listed. */
export const nestTextLines = (m: NestTextCarry): string[] => {
  const n = m.instances.length;
  const lossy = m.instances.filter(nestLossy).length;
  const count = `${n} item${n === 1 ? '' : 's'} in this file`;
  return [`Nav item: page names move from the old link onto each item's own label. ${count}${lossy ? `, ${lossy} with something that couldn't be kept` : ''}.`, ...m.instances.filter((c) => c.owned || nestLossy(c) || labelOf(c) !== undefined).map(nestTextLine)];
};

// ---- the fill -------------------------------------------------------------------------------------------------

/** `lost` repeats each instance's line that names what could not carry, so the apply lists it after the update too.
 *  `pending`: the instances the fill could not write yet (the set's property not there, or the arrow on a set that stopped),
 *  kept on the set for the next run, and since #5892 the ones whose label Figma refused, each a line in `refused`. `left`
 *  (#5893): a line for each instance changed since its values were saved. */
export type NestTextOutcome = { instances: number; /** values written and read back */ carried: number; /** #6917: the same, of how a label looks */ kept?: number; lost: string[]; misses: string[]; pending: string[]; refused: string[]; left: string[] };

/** Write each captured instance's values, after the set was updated, and read each back; a difference is a miss naming it.
 *  Each value is its own write, so a refused arrow never costs the label. `stopped`: the set's update stopped part-way, so
 *  its `expansion=collapsed` members may not be there yet, and an arrow that didn't land stays pending for the run that
 *  finishes the set. */
export const fillNestText = async (setName: string, live: Map<string, NestNode>, captured: NestTextCarry, breathe?: () => Promise<void>, stopped = false, faces?: LoadFaces, /** The set's own label. */ to = 'label'): Promise<NestTextOutcome> => {
  const out: NestTextOutcome = { instances: 0, carried: 0, lost: [], misses: [], pending: [], refused: [], left: [] };
  let k = 0;
  for (const c of captured.instances) {
    if (c.owned) continue;
    if (breathe && ++k % 24 === 0) await breathe();
    if (nestLossy(c)) out.lost.push(nestLostLine(c));
    if (!toWrite(c)) continue;
    const inst = live.get(c.id);
    const where = `${setName} instance "${c.name}"`;
    if (!inst) { out.misses.push(`${where}: no longer in the file`); continue; }
    const on = c.page ? `${where} on ${c.page}` : where;
    if (c.changed?.length) out.left.push(changedLine(on, savedValues(c, c.changed), c.meanwhile));
    const keys = Object.keys(inst.componentProperties ?? {});
    const want: Record<string, string> = {};
    for (const [to, v] of Object.entries(c.values)) {
      if (c.changed?.includes(to)) continue;
      const key = keys.find((x) => bare(x) === to);
      if (key) want[key] = v;
      else { out.misses.push(`${where}: has no "${to}" property after the update`); if (!out.pending.includes(c.id)) out.pending.push(c.id); }
    }
    const look = (c.look ?? []).filter((w) => !c.changed?.includes(w.field));
    if (!Object.keys(want).length && !look.length) continue;
    const missed = (key: string, why: string): void => {
      out.misses.push(`${where}: ${bare(key)} ${why}`);
      // An arrow a finished set has no variant for would be refused every time, so only a label waits for the next run.
      if (bare(key) !== ARROW.to) out.refused.push(refusedLine(on, savedValues(c, [bare(key)])));
      if ((stopped || bare(key) !== ARROW.to) && !out.pending.includes(c.id)) out.pending.push(c.id);
    };
    await faces?.(inst);
    const written: string[] = [];
    for (const [key, v] of Object.entries(want)) {
      // A copy that shows it already, from the one it is a copy of, goes on following that one.
      if (copiedFrom(c.id).length && inst.componentProperties?.[key]?.value === v) { written.push(key); continue; }
      try { inst.setProperties?.({ [key]: v }); written.push(key); } catch (err) { missed(key, `-> REFUSED (${failureDetail(err)})`); }
    }
    // READ BACK every value written, once all are.
    for (const key of written) {
      const got = inst.componentProperties?.[key]?.value;
      if (got !== want[key]) missed(key, `reads ${JSON.stringify(got)}, expected ${JSON.stringify(want[key])}`);
      else out.carried++;
    }
    if (look.length) {
      const at = labelLayer(inst, to), off = at ? await wear(at, look) : look.map((w) => w.field);
      for (const f of off) {
        out.misses.push(`${where}: the label's ${fieldName(f)} ${at ? 'could not be put back' : 'has no layer to go on'}`);
        out.refused.push(refusedLine(on, savedValues(c, [f])));
        if (!out.pending.includes(c.id)) out.pending.push(c.id);
      }
      const k = look.length - off.length;
      if (k) out.kept = (out.kept ?? 0) + k;
      if (k && !written.length) out.instances++;
    }
    if (written.length) out.instances++;
  }
  return out;
};
