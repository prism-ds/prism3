/**
 * THE OPT-IN ICON DELETE IN UPDATE FILE (#4100, owner decisions #3076 Q4 A and #5052 Q6 A).
 *
 * A Prism3 icon the brand's file no longer needs, one the brand's icon map replaced or one of the six #5123 retired, is
 * kept by an update and marked deprecated (Q2). This is the one path that removes it, and only when the person ticks it
 * in the Queue. It follows #1521's rule: nothing is deleted that was not listed first, and the delete reads the file
 * again rather than trusting the list.
 *
 * ── WHAT IS NEVER REMOVED ────────────────────────────────────────────────────────────────────────────────
 *
 *   no Prism3 stamp        never listed, whatever its name: a designer's own `icon/plus` is not ours to name.
 *   a name the plan has    never listed: the icon is current.
 *   a copy                 its as-built record names another node (Figma's Duplicate copies stamp and record).
 *   no as-built record     a hand edit could not be told from what Prism3 drew.
 *   a record too old       it holds no hash of the artwork (before #3027) or of the prototype links, and the icon has
 *                          some: a redraw could not be told. An update may stay silent there; a delete may not. Nor
 *                          may it once an update has upgraded that record (`Baseline.unproven`).
 *   a record of itself     Capture baseline, or an update of an icon this list would keep, recorded the icon as it stood
 *                          (`UNPROVEN_KEY`), so a person's edit may be in the record as built. An edit accepted as the
 *                          baseline is one.
 *   edited by hand         its drawing differs from its record, or its description from the one Prism3 wrote.
 *   a changed opacity      a bound paint's opacity, which an update reads as the theme's: a person may have set it.
 *   an unrecorded note     a description with no record (before #4408) that is no text Prism3 writes today.
 *   published              or Figma would not say: files using the library hold instances this one cannot see.
 *   in use                 one instance anywhere in the file keeps it, and it is listed with where.
 *   named by a property    a component property starts on it, or lists it as a preferred value (review Q1 A). Prism3's own
 *                          icon swaps list every icon in the file (#4164), so those lists alone are no use: the removed
 *                          icon's key is taken out of them instead (`unlist`). A property nobody can read counts as one.
 *   not counted            a count that failed is not a count of zero.
 *   edited meanwhile       it reads differently after the count than before the first read (`faceOf`).
 *   set by hand            something Prism3 never leaves on an icon, which its record has no field for (#5709): a blend mode,
 *                          a turn, a lock, an export setting (`setByHand`), or a component property.
 *   not where it was drawn the glyph's place or size, or the icon's size, isn't the one its SVG gives (`asDrawn`). Its record
 *                          can't say who changed it: a person, or a brand's own drawing from before.
 *
 * ── TWO READS, AND THE SECOND DECIDES ────────────────────────────────────────────────────────────────────
 *
 * The check runs before the update re-points the generated components, so an icon they still draw has instances then. It
 * offers an icon whose only instances sit in a Prism3 component or inside another instance, which the update may clear,
 * and keeps one a designer placed. The apply (`retireIcons`) runs after every set is written and reads each chosen icon
 * again, in full. THE COUNT IS THE LAST THING AWAITED: the component properties are read after it, in one turn with
 * `remove()`, so neither an instance nor a property naming the icon can arrive in between.
 *
 * Not executor code: `write-components.ts` does not import it, so it moves no `EXECUTOR_REVISION`.
 */
import { inFile } from './live-instances';
import { COMPONENT_RENAMES } from '@prism3/engine';
import { brandIconNames, componentDefs, componentDescription, figmaAnatomyMembers, glyphInkBox, planSetProperties, standaloneComponentDescription, withIconFallbacks, type BrandIcons } from '@prism3/engine/components';
import { byWhy } from '../../studio/src/state/update-scope';
import { failureDetail } from './apply-summary';
import { SWAP_TARGET, sourceIdOf } from './build-deps';
import { heldByHand, setByHand } from './by-hand';
import { STAMP_SHAPE, UNPROVEN_KEY, UPDATING_KEY, baselineDiff, baselineOf, faceOf, markUnproven, propId, readBaseline, snapshotMember, upgradeRecord } from './member-baseline';
import { iconOptions, optionsMade, optionsWas, recordOptions } from './swap-options';
import { NS } from './persist-figma';
import { ownDescription } from './update-plan';
import { readUpdatesOff } from './updates-off';
import { DESCRIPTION_KEY, STAMP_KEY, descriptionIsOurs } from './write-components';

const PREFIX = 'icon/';
const ICON_LEDGER = COMPONENT_RENAMES.filter((r) => r.def === 'icon');
/** The icon names Prism3 retired with no successor (#5123), from the rename ledger. The test holds the list to the six
 *  the owner named, so a later retirement is a decision, never a side effect. */
export const RETIRED_ICONS: readonly string[] = ICON_LEDGER.flatMap((r) => (r.kind === 'drop' && r.value !== undefined ? [r.value] : []));
export const isIconName = (name: string): boolean => name.startsWith(PREFIX);
const RENAMED = new Map(ICON_LEDGER.flatMap((r) => (r.kind === 'value' ? [[r.from, r.to] as const] : [])));

/** The names this brand's file may retire: the retired six and the names its map replaces, less any the brand still builds. */
export const retireNames = (icons: BrandIcons | undefined): Set<string> => {
  const now = withIconFallbacks(icons);
  const built = new Set(brandIconNames(now));
  return new Set([...RETIRED_ICONS, ...Object.keys(now?.map ?? {})].filter((n) => !built.has(n)));
};

type PropDef = { type?: string; defaultValue?: unknown; preferredValues?: readonly { type: string; key: string }[] };
export type Live = {
  id: string; name: string; key?: string; type?: string; description?: string; documentationLinks?: readonly unknown[]; parent?: Live | null; children?: readonly Live[]; removed?: boolean;
  componentPropertyDefinitions?: Record<string, PropDef>;
  editComponentProperty?(key: string, edit: { preferredValues: { type: string; key: string }[] }): string;
  getSharedPluginData?(ns: string, k: string): string;
  getPublishStatusAsync?(): Promise<unknown>;
  getInstancesAsync?(): Promise<unknown>;
  remove(): void;
};
export type Root = { findAllWithCriteria(c: { types: string[] }): readonly unknown[] };

const stamped = (n: Live): boolean => { try { return STAMP_SHAPE.test(n.getSharedPluginData?.(NS, STAMP_KEY) ?? ''); } catch { return false; } };
/** Whether `n` is a Prism3 icon under one of `names`. A name from before a rename counts as the name it has now. */
export const isRetired = (n: unknown, name: string, names: ReadonlySet<string>): boolean => {
  if (!name.startsWith(PREFIX)) return false;
  const v = name.slice(PREFIX.length);
  try { return names.has(RENAMED.get(v) ?? v) && (n as Live).parent?.type !== 'COMPONENT_SET' && stamped(n as Live); } catch { return false; }
};

export type IconKept = { name: string; why: string };
/** What the check offers: the icons a ticked delete would act on, and the ones it would leave, each with why. */
export type IconOffer = { offer: { id: string; name: string }[]; kept: IconKept[] };
/** What the apply did. `failed`: the host refused these removals. `gone`: someone else deleted these while the update ran.
 *  `listed`: the sets whose swap list still names a removed icon, each with why. `skipped`: the update stopped, so none was tried.
 *  `stopped`: a person pressed Stop with this many still to do (#5884). */
export type IconsRetired = { removed: string[]; kept: IconKept[]; failed: IconKept[]; gone: string[]; listed: IconKept[]; skipped?: true; stopped?: number };
export const noneRetired = (): IconsRetired => ({ removed: [], kept: [], failed: [], gone: [], listed: [] });

const n = (k: number, one: string): string => `${k} ${one}${k === 1 ? '' : 's'}`;
const some = (where: readonly string[]): string => `${where.slice(0, 2).join(', ')}${where.length > 2 ? `, and ${where.length - 2} more` : ''}`;
/** DRAFT wording for the owner (#4100). */
export const RETIRE_COPY = {
  copy: 'a copy of another icon',
  record: 'Prism3 has no record of how it was built',
  early: 'its record can’t show whether it was edited',
  edited: 'edited by hand',
  opacity: 'a color’s opacity changed since Prism3 drew it',
  note: 'Prism3 has no record of writing its description',
  published: 'published, so other files may use it',
  unknown: 'Figma didn’t say whether it is published',
  uncounted: 'its instances couldn’t be counted',
  changed: 'it changed since the check',
  unread: (detail: string): string => `it couldn’t be read (${detail})`,
  named: (where: readonly string[]): string => `a component property names it (${some(where)})`,
  unreadProps: (where: readonly string[]): string => `component properties that may name it couldn’t be read (${some(where)})`,
  used: (k: number, where: readonly string[]): string => `${n(k, 'instance')} still ${k === 1 ? 'uses' : 'use'} it (${some(where)})`,
  keptLine: (x: { names: readonly string[]; why: string }): string => `Kept ${x.names.join(', ')}: ${x.why}.`,
  removed: (names: readonly string[]): string => `Removed ${n(names.length, 'unused icon')}: ${names.join(', ')}.`,
  failed: (x: IconKept): string => `${x.name} could not be removed (${x.why}).`,
  gone: (name: string): string => `${name} was already deleted.`,
  listed: (x: IconKept): string => `${x.name} still lists a removed icon in its swap menu (${x.why}).`,
  skipped: 'No icons were removed, because the update stopped first.',
  stopped: (k: number): string => `${n(k, 'more icon')} stayed because the update was stopped first.`,
  head: (k: number): string => (k ? `removed ${n(k, 'unused icon')}` : 'no icons removed'),
} as const;

/** The descriptions Prism3 writes on an icon today: its own brief, and the Icon def's. */
const writtenByPrism3 = (name: string): string[] => {
  const def = componentDefs.find((d) => d.id === 'icon')!;
  const v = name.slice(PREFIX.length);
  return [standaloneComponentDescription(def, PREFIX + (RENAMED.get(v) ?? v)), componentDescription(def)];
};

/** #6823: what made an icon read as edited, in the run log: the result says only that it did. */
const logEdited = (c: Live, what: readonly string[]): string => { console.log(`[prism3] icons: ${c.name} reads as edited by hand (${what.slice(0, 8).join('; ')})`); return RETIRE_COPY.edited; };

/** Why the icon's as-built record keeps it, or `null`. */
const recordReason = async (c: Live): Promise<string | null> => {
  const rec = readBaseline(c);
  if (!rec?.id) return RETIRE_COPY.record;
  if (rec.id !== c.id) return RETIRE_COPY.copy;
  const snap = await snapshotMember(c);
  const now = baselineOf(snap);
  // The STORED record, before the upgrade below: a path it holds no artwork for is one `baselineDiff` stays silent on. `unproven` is what an
  // earlier update's upgrade took on trust, so the icon stays kept on every later check.
  if (c.getSharedPluginData?.(NS, UNPROVEN_KEY) || rec.unproven?.length || Object.keys(now.art ?? {}).some((p) => rec.art?.[p] === undefined) || (snap.reactions?.length && rec.reactions === undefined)) return RETIRE_COPY.early;
  const d = baselineDiff(upgradeRecord(rec, snap).record, now);
  // A marker says an update stopped inside it, so its differences are not all the designer's: kept either way.
  if (d.changed.length + d.added.length + d.removed.length || c.getSharedPluginData?.(NS, UPDATING_KEY)) return logEdited(c, [...d.changed.map((p) => `changed ${p}`), ...d.added.map((p) => `added ${p}`), ...d.removed.map((p) => `removed ${p}`), ...(c.getSharedPluginData?.(NS, UPDATING_KEY) ? ['an update stopped inside it'] : [])]);
  // The whole hash, which holds the bound paints' opacity `baselineDiff` leaves out as the theme's.
  if (Object.keys(now.nodes).some((p) => now.nodes[p] !== rec.nodes[p])) return RETIRE_COPY.opacity;
  return null;
};
/** AN UPDATE NEVER MAKES AN ICON LOOK UNEDITED: called before an update writes the icons, each of which then gets a new
 *  record of itself as it stands, a person's leftover edit included. One whose record can't clear it now is marked, and
 *  stays kept. An edit the update keeps needs no mark (`rewrites` false), because its record keeps the old hash.
 *  Nor does one with no record that the update skips (`bare` false): it is left exactly as it is. */
export const holdUnproven = async (icons: readonly unknown[], rewrites: boolean, bare: boolean): Promise<void> => {
  for (const c of icons as readonly Live[]) {
    if (!stamped(c) || (!bare && !readBaseline(c))) continue;
    const why = await recordReason(c);
    if (why && (rewrites || (why !== RETIRE_COPY.edited && why !== RETIRE_COPY.opacity) || c.getSharedPluginData?.(NS, UPDATING_KEY))) markUnproven(c);
  }
};

/** Where each icon's glyph sits on its artboard: left, top, width, height. The six retired ones are in no plan any more. */
const RETIRED_INK: Record<string, readonly number[]> = {
  'minus-filled': [5, 11, 14, 2], 'plus-filled': [5, 5, 14, 14], 'plus-circle': [2, 2, 20, 20], 'plus-circle-filled': [2, 2, 20, 20],
  'eye-filled': [1.182, 3, 21.637, 18], 'eye-off-filled': [1.182, 1.394, 21.637, 21.213],
};
const ARTBOARD = 24;
let ink: Map<string, readonly number[]> | undefined;
const inkOf = (v: string): readonly number[] | undefined => {
  if (!ink) {
    ink = new Map(Object.entries(RETIRED_INK));
    for (const p of figmaAnatomyMembers(componentDefs.find((d) => d.id === 'icon')!, { swapTarget: SWAP_TARGET })) {
      const box = glyphInkBox(/ d="([^"]*)"/.exec(p.root.glyphSvg ?? '')?.[1] ?? '');
      if (typeof box !== 'string') ink.set(String(p.coord.name), [box.minX, box.minY, box.maxX - box.minX, box.maxY - box.minY]);
    }
  }
  return ink.get(v);
};
/** The icon at its artboard's size, with its one glyph where Prism3's SVG puts it. Curves are sampled, so to a tenth. */
const asDrawn = (c: Live): boolean => {
  type Box = Live & { x?: number; y?: number; width?: number; height?: number };
  const v = c.name.slice(PREFIX.length), want = inkOf(RENAMED.get(v) ?? v), at = c as Box, [g, ...more] = (c.children ?? []) as Box[];
  const near = (a: number | undefined, b: number): boolean => Math.abs((a ?? NaN) - b) < 0.1;
  return !!want && !!g && !more.length && near(at.width, ARTBOARD) && near(at.height, ARTBOARD) && [g.x, g.y, g.width, g.height].every((x, i) => near(x, want[i]));
};
/** What the record has no field for, or `null`. Awaits nothing, so the delete asks it again in the turn that removes. */
const unrecorded = (c: Live): string | null => {
  try {
    if (setByHand(c)) return logEdited(c, heldByHand(c));
    if (Object.keys(c.componentPropertyDefinitions ?? {}).length || c.documentationLinks?.length) return logEdited(c, ['a component property or a link']);
  } catch { return RETIRE_COPY.edited; }
  return asDrawn(c) ? null : RETIRE_COPY.early;
};

/** Why an icon stays whatever uses it, or `null`. Everything but the instance count. */
const keepReason = async (c: Live): Promise<string | null> => {
  const why = await recordReason(c) ?? unrecorded(c);
  if (why) return why;
  // The description under the deprecation marks, against the one Prism3 recorded.
  const text = ownDescription(String(c.description ?? ''));
  if (!descriptionIsOurs({ description: text, getSharedPluginData: (a, b) => c.getSharedPluginData?.(a, b) ?? '' })) return logEdited(c, ['its description']);
  if (text && !c.getSharedPluginData?.(NS, DESCRIPTION_KEY) && !writtenByPrism3(c.name).includes(text)) return RETIRE_COPY.note;
  let status: unknown;
  try { status = await c.getPublishStatusAsync?.(); } catch { status = undefined; }
  return status === 'UNPUBLISHED' ? null : status === 'CURRENT' || status === 'CHANGED' ? RETIRE_COPY.published : RETIRE_COPY.unknown;
};

/** Every instance of `c` in the file (`live-instances`), or `null` when the host did not answer with a list. */
export const instancesOf = async (c: Live): Promise<Live[] | null> => {
  try { const l = await c.getInstancesAsync?.(); return Array.isArray(l) ? inFile(l as Live[]) : null; } catch { return null; }
};
export const above = (x: Live): Live[] => { const out: Live[] = []; for (let p = x.parent; p && out.length < 1000; p = p.parent) out.push(p); return out; };
/** The top layer each instance sits in and its page, each once: `Card on Cards`. */
export const placesOf = (xs: readonly Live[]): string[] => [...new Set(xs.map((x) => {
  const up = [x, ...above(x)];
  const at = up.findIndex((p) => p.type === 'PAGE');
  return at > 0 ? `${up[at - 1].name} on ${up[at].name}` : up[up.length - 1].name;
}))];
/** An instance the update cannot clear: not inside another instance, and in no component Prism3 built. */
const placedByHand = (x: Live): boolean => !above(x).some((p) => p.type === 'INSTANCE' || (p.type === 'COMPONENT' && stamped(p)));

/** Everything that can hold component properties: each set, and each component that is no set's variant. */
export const holdersIn = (root: Root): Live[] => (root.findAllWithCriteria({ types: ['COMPONENT', 'COMPONENT_SET'] }) as readonly Live[]).filter((h) => h.parent?.type !== 'COMPONENT_SET');
/** Built by Prism3 and still its to update. A Duplicate's records name the nodes it was copied from, so it is the
 *  designer's here, as a set whose updates are off is. */
export const prism3s = (h: Live): boolean => !readUpdatesOff(h) && (h.type === 'COMPONENT_SET' ? h.children ?? [] : [h]).some((m) => stamped(m) && readBaseline(m)?.id === m.id);
const iconSwaps = new Map<string, string | null>();
/** The icon this property starts on where Prism3's own plan for the set declares it an icon swap, whose list the build writes, or null. A property a
 *  designer added to the set is not in the plan. */
const iconSwapOf = (set: string, prop: string): string | null => {
  const k = `${set}/${prop}`;
  if (!iconSwaps.has(k)) {
    const def = componentDefs.find((d) => d.id === sourceIdOf(set));   // a right-to-left set has its component's swaps
    let hit: string | null = null;
    if (def) for (const p of figmaAnatomyMembers(def, { swapTarget: SWAP_TARGET })) { const x = planSetProperties([p]).find((q) => q.type === 'INSTANCE_SWAP' && q.name === prop && q.preferIcons); if (x?.type === 'INSTANCE_SWAP') { hit = x.swapTarget; break; } }
    iconSwaps.set(k, hit);
  }
  return iconSwaps.get(k)!;
};
const ownSwap = (h: Live, key: string, d: PropDef): boolean => d.type === 'INSTANCE_SWAP' && iconSwapOf(h.name, key.split('#')[0]) !== null && prism3s(h);

/** Why the file's component properties keep `c`, or `null`. `before`: the update has not run, so a Prism3 swap that starts
 *  on it may yet be pointed elsewhere, as an instance in a Prism3 component may. */
const namedBy = (c: Live, holders: readonly Live[], before: boolean): string | null => {
  const by: string[] = [], unread: string[] = [];
  for (const h of holders) {
    try {
      for (const [k, d] of Object.entries(h.componentPropertyDefinitions ?? {})) {
        const starts = d.defaultValue === c.id;
        if (!starts && !d.preferredValues?.some((v) => v.key === c.key)) continue;
        if ((starts && !before) || !ownSwap(h, k, d)) { by.push(h.name); break; }
      }
    } catch { unread.push(h.name); }
  }
  return by.length ? RETIRE_COPY.named(by) : unread.length ? RETIRE_COPY.unreadProps(unread) : null;
};
/** #5929: every swap list in the file that is just what Prism3 would write today, and has nothing recorded of it, is Prism3's. Asked before a run adds an
 *  icon, which would make each of them an older list that nobody can place. Never throws. */
export const noteLists = (root: Root): void => {
  const today = new Map<string, readonly { key: string }[]>();
  let comps: readonly Live[] | undefined;
  const offered = (h: Live, k: string): readonly { key: string }[] => {
    const target = iconSwapOf(h.name, k.split('#')[0]) as string;
    if (!today.has(target)) today.set(target, iconOptions(comps ??= root.findAllWithCriteria({ types: ['COMPONENT'] }) as readonly Live[], target).options);
    return today.get(target)!;
  };
  for (const h of root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as readonly Live[]) {
    try {
      const made = optionsMade(h);
      for (const [k, d] of Object.entries(h.componentPropertyDefinitions ?? {}))
        if (d.type === 'INSTANCE_SWAP' && d.preferredValues?.length && !(propId(k) in made) && ownSwap(h, k, d) && !optionsWas(k, d.preferredValues, made, () => offered(h, k))) recordOptions(h, k, d.preferredValues);
    } catch { /* read as with none */ }
  }
};
/** Take the removed icons' keys out of Prism3's own swap lists, which the update wrote while the icons were still there. */
const unlist = (root: Root, keys: ReadonlySet<string>, out: IconsRetired): void => {
  for (const h of holdersIn(root)) {
    try {
      for (const [k, d] of Object.entries(h.componentPropertyDefinitions ?? {})) {
        const list = d.preferredValues ?? [];
        const left = list.filter((v) => !keys.has(v.key));
        if (left.length === list.length || !ownSwap(h, k, d)) continue;
        const made = optionsMade(h), own = propId(k) in made && !optionsWas(k, list, made, () => undefined);
        h.editComponentProperty!(k, { preferredValues: left.map((v) => ({ type: v.type, key: v.key })) });
        if (own) recordOptions(h, k, left);   // #5929: still Prism3's list, less an icon
      }
    } catch (e) { out.listed.push({ name: h.name, why: failureDetail(e) }); }
  }
};

const gone = (c: Live): boolean => { try { return !!c.removed; } catch { return true; } };
const iconsIn = (root: Root): Live[] => (root.findAllWithCriteria({ types: ['COMPONENT'] }) as readonly Live[]).filter((c) => c.name.startsWith(PREFIX));

/** THE CHECK: reads only, over the nodes the check's own search found under an icon's name (`isIconName`). `null` when
 *  none is one to retire. */
export const offerIcons = async (root: Root, icons: readonly unknown[], names: ReadonlySet<string>, breathe?: () => Promise<void>): Promise<IconOffer | null> => {
  const out: IconOffer = { offer: [], kept: [] };
  // Searched only once an icon has passed every other test: most files never ask.
  let holders: Live[] | undefined;
  for (const c of icons as readonly Live[]) {
    if (c.type !== 'COMPONENT' || !isRetired(c, c.name, names)) continue;
    let why = await keepReason(c);
    if (!why) {
      const uses = await instancesOf(c);
      const hand = uses?.filter(placedByHand) ?? [];
      why = !uses ? RETIRE_COPY.uncounted : hand.length ? RETIRE_COPY.used(hand.length, placesOf(hand)) : namedBy(c, holders ??= holdersIn(root), true);
    }
    if (why) out.kept.push({ name: c.name, why }); else out.offer.push({ id: c.id, name: c.name });
    await breathe?.();
  }
  return out.offer.length + out.kept.length ? out : null;
};

/** THE DELETE, after every set is written: each icon in `ids`, read again in full, removed only if nothing keeps it. `out` is
 *  the caller's, filled as it goes, so a run that throws part-way still says what it removed. `root` is the FILE's root, never the
 *  run's kept search: a component made while the update ran counts. */
export const retireIcons = async (root: Root, ids: readonly string[], names: ReadonlySet<string>, out: IconsRetired, breathe?: () => Promise<void>, stop?: () => boolean): Promise<void> => {
  const live = new Map(iconsIn(root).map((c) => [c.id, [c, c.name]] as const));
  const keys = new Set<string>(), todo = [...new Set(ids)];
  // #5884: Stop is read before each icon, and again after its count, so one pressed meanwhile keeps it.
  const halted = (i: number): boolean => !!stop?.() && !!(out.stopped = todo.length - i);
  for (const [i, id] of todo.entries()) {
    if (halted(i)) break;
    const [c, name] = live.get(id) ?? [undefined, 'An icon'];
    try {
      if (!c || (!gone(c) && !isRetired(c, c.name, names))) { out.kept.push({ name, why: RETIRE_COPY.changed }); continue; }
      const was = faceOf(c);
      let why = await keepReason(c);
      if (!why) {
        await breathe?.();
        const uses = await instancesOf(c);
        // Nothing is awaited from here to `remove()`.
        why = !uses ? RETIRE_COPY.uncounted : uses.length ? RETIRE_COPY.used(uses.length, placesOf(uses)) : namedBy(c, holdersIn(root), false) ?? (faceOf(c) === was && !unrecorded(c) ? null : RETIRE_COPY.changed);
      }
      if (gone(c)) out.gone.push(name);
      else if (why) out.kept.push({ name, why });
      else if (halted(i)) break;
      else {
        const key = c.key;
        try { c.remove(); } catch (e) { out.failed.push({ name, why: failureDetail(e) }); continue; }
        out.removed.push(name);
        if (key) keys.add(key);
      }
    } catch (e) {
      // One icon that cannot be read never hides what became of the others.
      if (c && gone(c)) out.gone.push(name); else out.kept.push({ name, why: RETIRE_COPY.unread(failureDetail(e)) });
    }
  }
  if (keys.size) unlist(root, keys, out);
};

/** What the run says of it, for the verdict's lines. */
export const retiredLines = (r: IconsRetired): string[] => r.skipped ? [RETIRE_COPY.skipped]
  : [...(r.removed.length ? [RETIRE_COPY.removed(r.removed)] : []), ...byWhy(r.kept).map(RETIRE_COPY.keptLine), ...r.gone.map(RETIRE_COPY.gone), ...(!r.stopped ? [] : r.removed.length || r.kept.length ? [RETIRE_COPY.stopped(r.stopped)] : [RETIRE_COPY.skipped]), ...retireFaults(r)];
/** The lines that make the result a warning: a removal the host refused, and a swap list it would not let go of. */
export const retireFaults = (r: IconsRetired | undefined): string[] => r ? [...r.failed.map(RETIRE_COPY.failed), ...r.listed.map(RETIRE_COPY.listed)] : [];
