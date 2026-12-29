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
 * which one it shows is the set's. A Docs part's own (`_Doc…`) is read. An example (`specimen`) is the documented set's.
 */
import type { SgNode } from './style-guide';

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
/** THE ONE THING FIGMA IS ASKED AND ANSWERS LATER. So whoever reads a sheet twice, or reads and then writes, asks first and hands the
 *  answer to each read (`mains`): nobody can then change the sheet between the two. */
export const mainsOf = async (...sheets: readonly unknown[]): Promise<Mains> => new Map((await Promise.all((sheets as readonly SgNode[]).flatMap(copiesOn).map(async (i): Promise<[string, SgNode][]> => {
  const id = String(i.id), m = await (i.getMainComponentAsync?.() as Promise<SgNode | null> | undefined)?.catch(() => null);
  return m ? [[id, m]] : [];
}))).flat());

/** `bare` leaves out the text of a Do or Don't row, as the print does. A copy `mains` doesn't have shows all it holds as its own. */
export const shownOn = (sheet: SgNode, mains: Mains, bare = false): Shown[] => {
  const out: Shown[] = [];
  copiesOn(sheet).forEach((inst, at) => {
    const main = mains.get(String(inst.id));
    const parent = get(main, 'parent') as SgNode | undefined, of = parent?.type === 'COMPONENT_SET' ? parent : main, defs = (get(of, 'componentPropertyDefinitions') ?? {}) as Defs, part = String(get(of, 'name')).startsWith('_Doc');
    // A host that lists nothing had the copy read whole, by the forms before too.
    const listed = new Map<string, Set<string>>(), lists = Array.isArray(get(inst, 'overrides'));
    const say = (n: SgNode, field: string, what: string, value: unknown): void => { out.push({ at, what, value: JSON.stringify(value) ?? '', listed: !lists || !!listed.get(String(n.id))?.has(field) }); };
    /** `b`: the component's own layer. `ties`: the properties of the copies around `a`, which say what the layers tied to them show. */
    const walk = (a: SgNode, b: SgNode | undefined, ties: ReadonlySet<string>, top: boolean, item: boolean): void => {
      if (a.type === 'INSTANCE') {
        for (const o of (get(a, 'overrides') ?? []) as { id: string; overriddenFields: readonly string[] }[]) listed.set(String(o.id), new Set([...(listed.get(String(o.id)) ?? []), ...o.overriddenFields]));
        const mine = (get(a, 'componentProperties') ?? {}) as Props;
        const usual = new Map<string, unknown>(top ? Object.entries(defs).map(([k, d]) => [idOf(k), d.defaultValue]) : Object.entries((get(b, 'componentProperties') ?? {}) as Props).map(([k, p]) => [idOf(k), p.value]));
        for (const [k, p] of Object.entries(mine)) if (p.type !== 'INSTANCE_SWAP' && (p.type !== 'VARIANT' || !top || part) && usual.get(idOf(k)) !== p.value) say(a, 'componentProperties', k, p.value);
        ties = new Set([...ties, ...Object.keys(mine)]);
      }
      const ref = refs(a);
      if (!top) {
        if (a.type === 'TEXT' && !(bare && item) && !ties.has(ref.characters ?? '') && get(a, 'characters') !== get(b, 'characters')) say(a, 'characters', 'text', get(a, 'characters'));
        if (!ties.has(ref.visible ?? '') && (get(a, 'visible') === false) !== (get(b, 'visible') === false)) say(a, 'visible', 'visible', get(a, 'visible') !== false);
      }
      const x = kidsOf(a), y = kidsOf(b), pair = x.length === y.length;
      x.forEach((c, i) => { if (!(c.type === 'INSTANCE' && c.name === 'specimen')) walk(c, pair && y[i].type === c.type ? y[i] : undefined, ties, false, item || (c.type === 'INSTANCE' && /^item\d+$/.test(String(c.name)))); });
    };
    walk(inst, main, new Set(), true, false);
  });
  return out;
};
/** What a sheet's copies show, as one text: part of its print. */
export const shownKey = (all: readonly Shown[]): string => JSON.stringify(all.map((s) => [s.at, idOf(s.what), s.value]));
/** Whether two sheets' copies show the same, so taking one for the other loses nothing. */
export const showSame = (a: SgNode, b: SgNode, mains: Mains): boolean => shownKey(shownOn(a, mains)) === shownKey(shownOn(b, mains));
/** What a print that matches says, where it read an instance only through Figma's list: nothing about what that list leaves out. */
export const fromList = (sheet: SgNode, mains: Mains): Reading => (shownOn(sheet, mains).every((s) => s.listed) ? 'same' : 'unsure');
/** How a sheet set aside is named: one somebody changed, or one Prism3 can't tell about. DRAFT wording. */
export const ASIDE = { edited: ' (edited)', unsure: ' (kept)' } as const;
export const asideName = (name: string, was: 'edited' | 'unsure'): string => (name.endsWith(ASIDE.edited) || name.endsWith(ASIDE.unsure) ? name : `${name}${ASIDE[was]}`);
/** Why it was kept, before "so it is kept". DRAFT wording. */
export const whyAside = (name: string): string => (name.endsWith(ASIDE.unsure) ? 'was drawn by an earlier version that didn’t record all its words, and Prism3 can’t tell whether anybody changed them' : 'was edited by hand');
