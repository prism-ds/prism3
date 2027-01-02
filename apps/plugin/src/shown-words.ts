/**
 * WHAT A COPY SHOWS THAT ITS COMPONENT DOESN'T (#6881): the words, switches and hidden layers on each instance in a sheet, read
 * off the instance itself and laid beside its component.
 *
 * WHY NOT FIGMA'S OWN LIST. A sheet's print read an instance only through `InstanceNode.overrides`. A `_Docs-row`'s words are a
 * component property, and Figma lists only `height, width` for one whose words are set, before and after somebody types in it. So
 * a sheet somebody had reworded read as untouched, and the next draw removed it.
 *
 * WHAT THE COMPONENT BRINGS IS NOT IN IT, so a restyled or rebuilt part is still no edit: a property at the component's default, a
 * text that says what the component's own layer says. A layer is laid beside the one in the same place in the component; where they
 * don't line up, what the copy shows is taken as its own, the safe direction. A property goes by its id, which a rename keeps, and
 * an instance swap is left out: its value is a member's id, which is the set's. So is the variant of a documented component's copy:
 * which one it shows is the set's. A Docs part's own (`_Doc…`) is read.
 *
 * AN EXAMPLE (`specimen`) is the documented set's, but not the words somebody types on it (#6886, owner decision 2026-12-29). No build
 * writes a word on one, so words its component doesn't have are a person's, on a sheet of any age (`examplesRead`). What it shows
 * otherwise, its variant and what is switched on, stays the set's. The one exception is a right-to-left set's example, which says the sample
 * Arabic in place of its component's words (#7135): there the sample is Prism3's, and the component's own word is a person's.
 * So it is on an example that shows how much text fits, whose one text says the sample sentence (`setSays`).
 * In Optional parts and Right to left, so is a part somebody switches on or off (`recordSwitches`; #7246, Q5 A).
 * And where Prism3 set the part inside an example, Checkbox's box in a state (`setPart`), that part in any other is a person's.
 */
import { RTL_SAMPLES } from './rtl-samples';
import { fnv, type SgNode } from './style-guide';
import { coordPairs, currentDefId, renameCoordinate, sourceIdOf } from '@prism3/engine';

/** One thing a copy shows: the `at`th instance on the sheet, what of it, and its value. `listed`: Figma lists that field there. */
export interface Shown { readonly at: number; readonly what: string; readonly value: string; readonly listed: boolean }
/** Something a sheet's print can tell: as drawn, changed by somebody, or not known (a print from before #6881 that matches, over words it never read). */
export type Reading = 'same' | 'edited' | 'unsure';

type Props = Record<string, { type?: string; value?: unknown }>;
type Defs = Record<string, { type?: string; defaultValue?: unknown }>;
const get = (n: SgNode | undefined, k: string): unknown => { try { return (n as Record<string, unknown> | undefined)?.[k]; } catch { return undefined; } };
const kidsOf = (n: SgNode | undefined): SgNode[] => (get(n, 'children') ?? []) as SgNode[];
const idOf = (k: string): string => k.split('#')[1] ?? k;
const refs = (n: SgNode): { characters?: string; visible?: string } => (get(n, 'componentPropertyReferences') ?? {}) as { characters?: string; visible?: string };

/** Each copy on a sheet, but an example, in order. */
const copiesOn = (n: SgNode): SgNode[] => (n.type === 'INSTANCE' ? (n.name === 'specimen' ? [] : [n]) : kidsOf(n).flatMap(copiesOn));
/** The component of each copy, by the copy's id. */
export type Mains = Map<string, SgNode>;
/** Each example on a sheet, one in a block of the look before included. */
const examplesOn = (n: SgNode): SgNode[] => (n.type === 'INSTANCE' && n.name === 'specimen' ? [n] : kidsOf(n).flatMap(examplesOn));
/** THE ONE THING FIGMA IS ASKED AND ANSWERS LATER. So whoever reads a sheet twice, or reads and then writes, asks first and hands the
 *  answer to each read (`mains`): nobody can then change the sheet between the two. */
export const mainsOf = async (...sheets: readonly unknown[]): Promise<Mains> => new Map((await Promise.all((sheets as readonly SgNode[]).flatMap((s) => [...copiesOn(s), ...examplesOn(s)]).map(async (i): Promise<[string, SgNode][]> => {
  const id = String(i.id), m = await (i.getMainComponentAsync?.() as Promise<SgNode | null> | undefined)?.catch(() => null);
  return m ? [[id, m]] : [];
}))).flat());

/** Every word in an example, shown or not. */
const wordsIn = (n: SgNode): string => JSON.stringify(((n.findAll?.((x) => (x as SgNode).type === 'TEXT') ?? []) as SgNode[]).map((t) => get(t, 'characters')));
/** A short mark of an example's words. */
export const exampleMark = (n: unknown): string => { const w = wordsIn(n as SgNode); return `${fnv(w, false)}${fnv(w, true)}`; };
const exampleMarks = (sheet: SgNode): string[] => examplesOn(sheet).map(exampleMark);
/** On a sheet: a short mark of each example's words as drawn, for one whose component can't be read, or lined up, any more. */
const EXAMPLES_KEY = 'docExamples';
type Data = { getSharedPluginData?(ns: string, k: string): string; setSharedPluginData?(ns: string, k: string, v: string): void };
export const recordExamples = (sheet: unknown): void => (sheet as Data).setSharedPluginData?.('prism3', EXAMPLES_KEY, [...new Set(exampleMarks(sheet as SgNode))].join());
/** The same for one example, as soon as its words are written: what is typed on it after that is then somebody's. */
export const recordExample = (sheet: unknown, example: unknown): void => {
  const had = ((sheet as Data).getSharedPluginData?.('prism3', EXAMPLES_KEY) ?? '').split(',').filter(Boolean);
  (sheet as Data).setSharedPluginData?.('prism3', EXAMPLES_KEY, [...new Set([...had, ...exampleMarks(example as SgNode)])].join());
};
/** The part in a copy or a variant that has these properties as its own, the first. */
export const partWith = (n: unknown, props: readonly string[]): SgNode | undefined =>
  ((n as SgNode | undefined)?.findAll?.((x) => { const own = (x as SgNode).type === 'INSTANCE' ? get(x as SgNode, 'componentProperties') as Props | undefined : undefined; return !!own && props.every((p) => own[p]?.type === 'VARIANT'); }) as SgNode[] | undefined)?.[0];
const pairsOf = (v: Readonly<Record<string, string>>): string => Object.entries(v).map((x) => x.join('=')).join(', ');
/** On an example: what Prism3 set on the part inside it, and which component that part is. */
const PART_KEY = 'docExamplePart';
/** Set the part inside an example, and record it with nothing between the two. Throws where there is none or Figma won't. */
export const setPart = (example: unknown, of: string, to: Readonly<Record<string, string>>): void => {
  const part = partWith(example, Object.keys(to)) as unknown as { setProperties(p: Readonly<Record<string, string>>): void };
  part.setProperties(to);
  (example as Data).setSharedPluginData?.('prism3', PART_KEY, JSON.stringify([of, pairsOf(to)]));
};
/** What was set and what is there are both read by the names used now, since an update that renames a value renames it on the copies too, and the file may
 *  not have had that update yet. `waysOf`: the properties of `was`, by the names it had and the ones used now. */
const nowOf = (of: string) => (v: string): string => renameCoordinate(currentDefId(of), v).key;
const waysOf = (of: string, was: string): string[][] => [was, nowOf(of)(was)].map((v) => coordPairs(v).map(([k]) => k));
/** Whether somebody changed that part. One its component no longer has went with the component. */
const partChanged = (example: SgNode, main: SgNode | undefined): boolean => {
  const raw = (example as Data).getSharedPluginData?.('prism3', PART_KEY);
  if (!raw) return false;
  const [of, was] = JSON.parse(raw) as [string, string], now = nowOf(of), ways = waysOf(of, was), keys = ways.find((w) => partWith(example, w));
  if (!keys) return ways.some((w) => !!partWith(main, w));
  const has = get(partWith(example, keys), 'componentProperties') as Props;
  return now(pairsOf(Object.fromEntries(keys.map((k) => [k, String(has[k].value)])))) !== now(was);
};
/** On an example that shows which parts are on: its variant's on and off values, and the parts Prism3 switched beside it, by the id of their property. */
const SWITCHES_KEY = 'docExampleSwitches';
const isSwitch = (v: string): boolean => /^(true|false|on|off)$/i.test(v);
/** Record them, as soon as they are set. `name`: the variant's. */
export const recordSwitches = (example: unknown, of: string, name: string, on: Readonly<Record<string, boolean>>): void => {
  const own = Object.entries((get(example as SgNode, 'componentProperties') ?? {}) as Props), pairs = Object.fromEntries(coordPairs(name).filter(([, v]) => isSwitch(v)));
  (example as Data).setSharedPluginData?.('prism3', SWITCHES_KEY, JSON.stringify([of, pairsOf(pairs), Object.fromEntries(own.filter(([k, p]) => p.type === 'BOOLEAN' && k.replace(/#[^#]*$/, '') in on).map(([k, p]) => [idOf(k), p.value]))]));
};
/** Whether somebody switched a part on or off there. One Prism3 set is compared with that. Any other follows its component's default, which an update
 *  can change, so it is compared with the default as it is. A property its component no longer has went with the component. */
const switchesChanged = (example: SgNode, main: SgNode | undefined): boolean => {
  const raw = (example as Data).getSharedPluginData?.('prism3', SWITCHES_KEY);
  if (!raw || !main) return false;
  const [of, was, set] = JSON.parse(raw) as [string, string, Record<string, unknown>], now = nowOf(of), has = new Map(coordPairs(String(get(main, 'name')))), keys = waysOf(of, was).find((w) => w.every((k) => has.has(k)));
  if (keys?.length && now(pairsOf(Object.fromEntries(keys.map((k) => [k, has.get(k)!])))) !== now(was)) return true;
  const parent = get(main, 'parent') as SgNode | undefined, defs = new Map(Object.entries((get(parent?.type === 'COMPONENT_SET' ? parent : main, 'componentPropertyDefinitions') ?? {}) as Defs).map(([k, d]) => [idOf(k), d]));
  return Object.entries((get(example, 'componentProperties') ?? {}) as Props).some(([k, p]) => { const d = defs.get(idOf(k)); return !!d && p.type === 'BOOLEAN' && p.value !== (idOf(k) in set ? set[idOf(k)] : d.defaultValue); });
};
/** On an example: the one text Prism3 wrote in it, by the id of its property, and what it says (#7135): as much of the sample sentence as fits. */
const SAYS_KEY = 'docExampleSays';
/** What the items of a row are called, but for which one it is. */
const itemOf = (n: SgNode): string => String(get(n, 'name')).replace(/\d+$/, '');
/** Write that text in `on`, the example itself or the items it holds, and record it with nothing between the two. Throws where one has no such text or Figma won't. */
export const setSays = (example: unknown, on: readonly unknown[], prop: string, words: string): void => {
  let id = '';
  const item = on[0] === example ? '' : itemOf(on[0] as SgNode);
  for (const o of on) {
    const n = o as { componentProperties?: Props; setProperties(p: Record<string, string>): void }, key = Object.entries(n.componentProperties ?? {}).find(([k, p]) => p.type === 'TEXT' && k.replace(/#[^#]*$/, '') === prop)?.[0];
    if (!key) throw new Error(prop);
    n.setProperties({ [key]: words });
    id = idOf(key);
  }
  (example as Data).setSharedPluginData?.('prism3', SAYS_KEY, JSON.stringify([id, words, item]));
};
const saysIn = (example: SgNode): readonly [string, string, string] | undefined => { const raw = (example as Data).getSharedPluginData?.('prism3', SAYS_KEY); return raw ? JSON.parse(raw) as [string, string, string] : undefined; };
/** Whether that text says something else now. One its component no longer has went with the component. */
const saysChanged = (example: SgNode): boolean => {
  const was = saysIn(example);
  if (!was) return false;
  const on = was[2] ? (example.findAll?.((x) => (x as SgNode).type === 'INSTANCE' && itemOf(x as SgNode) === was[2]) ?? []) as SgNode[] : [example];
  const all = on.flatMap((n) => Object.entries((get(n, 'componentProperties') ?? {}) as Props).filter(([k]) => idOf(k) === was[0]));
  return all.some(([, p]) => p.value !== was[1]);
};
/** Whether somebody typed on an example, or changed the part Prism3 set in it: `edited`, its words aren't its component's; `unsure`, it can't be laid beside its component,
 *  and nothing says its words are the ones drawn. `noted`: the marks of the ones a draw has just made. */
export const examplesRead = (sheet: SgNode, mains: Mains, noted: Iterable<string> = []): Reading => {
  const all = examplesOn(sheet), marks = all.length ? exampleMarks(sheet) : [];
  const drawn = new Set([...((sheet as Data).getSharedPluginData?.('prism3', EXAMPLES_KEY) ?? '').split(','), ...noted]);
  let out: Reading = 'same';
  for (const [i, n] of all.entries()) {
    if (partChanged(n, mains.get(String(n.id))) || saysChanged(n) || switchesChanged(n, mains.get(String(n.id)))) return 'edited';
    if (drawn.has(marks[i])) continue;
    const own = readCopy(n, i, mains.get(String(n.id)), false, true);
    if (own.some((s) => s.beside)) return 'edited';
    if (own.length) out = 'unsure';
  }
  return out;
};
/** `bare` leaves out the text of a Do or Don't row, as the print does. A copy `mains` doesn't have shows all it holds as its own. */
export const shownOn = (sheet: SgNode, mains: Mains, bare = false): Shown[] => copiesOn(sheet).flatMap((inst, at) => readCopy(inst, at, mains.get(String(inst.id)), bare));
/** One copy, read beside its component. `typed`: only its words, for an example. */
const readCopy = (inst: SgNode, at: number, main: SgNode | undefined, bare: boolean, typed = false): (Shown & { readonly beside: boolean })[] => {
  const out: (Shown & { beside: boolean })[] = [];
  const parent = get(main, 'parent') as SgNode | undefined, of = parent?.type === 'COMPONENT_SET' ? parent : main, defs = (get(of, 'componentPropertyDefinitions') ?? {}) as Defs, name = String(get(of, 'name')), part = name.startsWith('_Doc'), turned = sourceIdOf(name) !== name;
  /** What an example should say where its component says `v`. */
  const due = (v: unknown): unknown => (typed && turned && Object.prototype.hasOwnProperty.call(RTL_SAMPLES, String(v)) ? RTL_SAMPLES[String(v)] : v);
  /** A text the copy's variant has no layer for, an empty field's value say: no sample was written in it, so its component's own word is nobody's. */
  const unseen = (n: SgNode, k: string): boolean => !(n.findAll?.((x) => refs(x as SgNode).characters === k) ?? []).length;
  // A host that lists nothing had the copy read whole, by the forms before too.
  const listed = new Map<string, Set<string>>(), lists = Array.isArray(get(inst, 'overrides'));
  const say = (n: SgNode, field: string, what: string, value: unknown, b: SgNode | undefined): void => { out.push({ at, beside: !!b, what, value: JSON.stringify(value) ?? '', listed: !lists || !!listed.get(String(n.id))?.has(field) }); };
  /** `b`: the component's own layer. `ties`: the properties of the copies around `a`, which say what the layers tied to them show. */
  const walk = (a: SgNode, b: SgNode | undefined, ties: ReadonlySet<string>, top: boolean, item: boolean): void => {
    if (a.type === 'INSTANCE') {
      for (const o of (get(a, 'overrides') ?? []) as { id: string; overriddenFields: readonly string[] }[]) listed.set(String(o.id), new Set([...(listed.get(String(o.id)) ?? []), ...o.overriddenFields]));
      const mine = (get(a, 'componentProperties') ?? {}) as Props;
      const usual = new Map<string, unknown>(top ? Object.entries(defs).map(([k, d]) => [idOf(k), d.defaultValue]) : Object.entries((get(b, 'componentProperties') ?? {}) as Props).map(([k, p]) => [idOf(k), p.value]));
      const ours = typed ? saysIn(inst) : undefined;
      if (ours && (top ? !ours[2] : ours[2] === itemOf(a)) && usual.has(ours[0])) usual.set(ours[0], ours[1]);
      for (const [k, p] of Object.entries(mine)) if ((typed ? p.type === 'TEXT' : p.type !== 'INSTANCE_SWAP') && (p.type !== 'VARIANT' || !top || part) && due(usual.get(idOf(k))) !== p.value && !(typed && usual.get(idOf(k)) === p.value && unseen(a, k))) say(a, 'componentProperties', k, p.value, b);
      ties = new Set([...ties, ...Object.keys(mine)]);
    }
    const ref = refs(a);
    if (!top) {
      if (a.type === 'TEXT' && !(bare && item) && !ties.has(ref.characters ?? '') && get(a, 'characters') !== due(get(b, 'characters'))) say(a, 'characters', 'text', get(a, 'characters'), b);
      if (!typed && !ties.has(ref.visible ?? '') && (get(a, 'visible') === false) !== (get(b, 'visible') === false)) say(a, 'visible', 'visible', get(a, 'visible') !== false, b);
    }
    const x = kidsOf(a), y = kidsOf(b), pair = x.length === y.length;
    x.forEach((c, i) => { if (!(c.type === 'INSTANCE' && c.name === 'specimen')) walk(c, pair && y[i].type === c.type ? y[i] : undefined, ties, false, item || (c.type === 'INSTANCE' && /^item\d+$/.test(String(c.name)))); });
  };
  walk(inst, main, new Set(), true, false);
  return out;
};
/** What a sheet's copies show, as one text: part of its print. */
export const shownKey = (all: readonly Shown[]): string => JSON.stringify(all.map((s) => [s.at, idOf(s.what), s.value]));
/** Whether two sheets' copies show the same, so taking one for the other loses nothing. */
export const showSame = (a: SgNode, b: SgNode, mains: Mains): boolean => shownKey(shownOn(a, mains)) === shownKey(shownOn(b, mains))
  && (examplesRead(a, mains) === 'same' || exampleMarks(a).join() === exampleMarks(b).join());
/** What a print that matches says, where it read an instance only through Figma's list: nothing about what that list leaves out. */
export const fromList = (sheet: SgNode, mains: Mains): Reading => (shownOn(sheet, mains).every((s) => s.listed) ? 'same' : 'unsure');
/** Two readings of one sheet, as one: what is known to be edited first, then what can't be told. */
export const both = (a: Reading, b: Reading): Reading => (a === 'edited' || b === 'edited' ? 'edited' : a === 'unsure' ? a : b);
/** How a sheet set aside is named: one somebody changed, or one Prism3 can't tell about. DRAFT wording. */
export const ASIDE = { edited: ' (edited)', unsure: ' (kept)' } as const;
export const asideName = (name: string, was: 'edited' | 'unsure'): string => (name.endsWith(ASIDE.edited) || name.endsWith(ASIDE.unsure) ? name : `${name}${ASIDE[was]}`);
/** Why it was kept, before "so it is kept". DRAFT wording. */
export const whyAside = (name: string): string => (name.endsWith(ASIDE.unsure) ? 'was drawn by an earlier version that didn’t record all its words, and Prism3 can’t tell whether anybody changed them' : 'was edited by hand');
