/**
 * WHICH OF THE THEME'S VALUES SOMEBODY CHANGED (#678, owner decision Q-HE4 A): the list the Theme row in Updates opens, each variable and style with the
 * file's value beside Prism3's, as an edited component's row does.
 *
 * WHAT AN EDIT IS. A value of Prism3's own that isn't the one Prism3 left there. What it left is the stamp each Theme run puts beside the saved brand
 * (`file-moved.ts`, #6009), a hash of every value read back from Figma as it was written, and what a run that never finished put down as it went. In a file with no
 * stamp, or one an agent's paste wrote since, it is the value record (`older-file.ts`, #6804). With neither, nobody can say, and the answer is `null`: the row then says so and lists nothing.
 *
 * WHAT IS LEFT OUT. A value Theme wouldn't write (a token or a mode the brand no longer has), since no update reaches it. One that already holds what this
 * update would write. And an animation style, which Theme keeps and names by a record of its own (`write-animation-styles.ts`).
 *
 * "PRISM3'S" IS WHAT THE NEXT UPDATE WRITES, for the brand on screen, not what the last one wrote. It only reads.
 */
import { dryWrite, themePlans, type ThemePlans, type ThemeWrite } from './apply-theme';
import { dryRun, readOnce } from './dry-run';
import { movedFrom, readValues, type FileValues } from './file-moved';
import type { ListedEdit } from './messages';
import { NOT_COMPARED, holdsAlready, movedFromRecord, unvouched } from './older-file';
import { brandMark, restoreInput } from './persist-figma';
import { COLOR_NAMES } from './preflight';
import { unrenamed } from './prune-figma';
import { fnv } from './theme-emission';
import type { ThemeHost } from './theme-ports';
import { hexOf, valueOf } from './theme-record';
import { pastedSince } from './variable-details';
import type { StyleKind } from './theme-detail';
import { ownedModeIds, type VarCollection, type Variable, type VariablesApi } from './write-figma';
import { asWritten } from './written-modes';

/** A place whose value isn't Prism3's: a variable's in some of its modes, or a style's. */
export type Moved = { readonly id: string; readonly modes: readonly string[]; /** An update before this kept it, in each of them, and said so. */ readonly kept?: true };
type Shown = { readonly text: string; readonly color?: string };
/** One edited place as the file holds it, before it is set beside a brand. */
export type EditedHere = { readonly id: string; readonly name: string; readonly collection: string; readonly modes: readonly { readonly name: string; /** The name Prism3 wrote it under, where somebody renamed it (#7104). */ readonly was: string; /** The variable it links to. */ readonly to?: string; readonly yours: Shown }[] } | { readonly id: string; readonly name: string; readonly style: StyleKind };

/** What Prism3 writes at a place: the variable it links to, where it does, and the color it comes to. */
export type Written = ReadonlyMap<string, { readonly modes: readonly string[]; readonly values: readonly Shown[]; /** One value, in every mode `core` has (#1729). */ readonly every: boolean }>;
const at = (collection: string, name: string): string => `${collection}\n${name}`;
/** A name without the brand it is filed under, as the components' list says it. */
const plain = (name: string): string => name.slice(name.indexOf('/') + 1);

type Rgba = { r: number; g: number; b: number; a?: number };
const isColor = (x: unknown): x is Rgba => !!x && typeof x === 'object' && typeof (x as Rgba).r === 'number';
const literal = (x: unknown): Shown => {
  if (!isColor(x)) return { text: valueOf(x)[1] };
  const color = hexOf({ ...x, a: 1 }).toUpperCase(), a = Math.round((x.a ?? 1) * 100);
  return { text: a === 100 ? color : `${color} ${a}%`, color };
};
const linked = (to: string, opacity: string | undefined, value: unknown): Shown => ({ text: opacity ? `${plain(to)} at ${plain(opacity)}` : plain(to), ...(isColor(value) ? { color: literal(value).color! } : {}) });

/** What Theme writes from these plans, by collection and name, each collection named as `recordOf` names it. */
export const writtenBy = (p: ThemePlans): Written => {
  const out = new Map<string, { modes: readonly string[]; values: readonly Shown[]; every: boolean }>();
  const put = (collection: string, modes: readonly string[], name: string, values: readonly unknown[], to: readonly (string | null)[] = [], opacity: readonly ({ name: string } | null)[] = [], every = false): void => {
    out.set(at(collection, name), { modes, every, values: values.map((x, i) => (to[i] ? linked(to[i]!, opacity[i]?.name, x) : literal(x))) });
  };
  for (const r of p.colorPlan.palette) put(COLOR_NAMES.core!, [], r.name, [r.value], [], [], true);
  const links = <T extends { name: string }>(rows: readonly T[]): Map<string, T> => new Map(rows.map((r) => [r.name, r]));
  const color = links(p.colorPlan.color.aliases);
  for (const r of p.colorPlan.color.create) put(COLOR_NAMES.color!, p.colorPlan.color.modes, r.name, r.valuesByMode, color.get(r.name)?.targetsByMode, color.get(r.name)?.opacityByMode);
  for (const c of p.floatPlan) { const by = links(c.aliases); for (const r of c.create) put(c.name, c.modes, r.name, r.valuesByMode, by.get(r.name)?.targetsByMode, [], c.name === COLOR_NAMES.core && c.modes.length === 1); }
  for (const c of [...p.fontPlan, ...p.motionPlan, ...p.brandPlan]) for (const r of c.rows) put(c.name, c.modes, r.name, r.valuesByMode, r.aliasByMode);
  return out;
};

const KINDS: readonly (readonly [StyleKind, 'getLocalEffectStylesAsync' | 'getLocalPaintStylesAsync' | 'getLocalGridStylesAsync' | 'getLocalTextStylesAsync'])[] =
  [['text', 'getLocalTextStylesAsync'], ['paint', 'getLocalPaintStylesAsync'], ['effect', 'getLocalEffectStylesAsync'], ['grid', 'getLocalGridStylesAsync']];

/** Each moved place as the file has it now. Only these are read again, so a long theme costs no more than its list. */
const editedHere = async (host: ThemeHost, moved: readonly Moved[]): Promise<EditedHere[]> => {
  if (!moved.length) return [];
  const all = await (host.variables as VariablesApi).getLocalVariablesAsync(), byId = new Map(all.map((v) => [v.id, v]));
  const cols = new Map((await host.variables.getLocalVariableCollectionsAsync()).map((c) => [c.id, c as VarCollection]));
  /** What a value comes to, each link read in the mode of the same name, else in the first. */
  const comesTo = (x: unknown, mode: string, depth = 0): unknown => {
    const v = (x as { type?: string } | null)?.type === 'VARIABLE_ALIAS' ? byId.get((x as { id: string }).id) : undefined, c = v && cols.get(v.variableCollectionId);
    if (!v || !c) return x;
    return depth < 10 ? comesTo(v.valuesByMode[(asWritten(c).modes.find((m) => m.name === mode) ?? c.modes[0]!).modeId], mode, depth + 1) : undefined;
  };
  const shown = (x: unknown, mode: string): Shown => {
    const wash = x as { color?: { id?: string }; opacity?: { id?: string } | number } | null, link = (x as { type?: string } | null)?.type === 'VARIABLE_ALIAS' ? x as { id: string } : wash?.color?.id ? wash.color as { id: string } : null;
    if (!link) return literal(x);
    // A link to a variable of a library, which the file doesn't list.
    const to = byId.get(link.id)?.name, over = typeof wash?.opacity === 'object' ? byId.get(wash.opacity.id!)?.name : undefined;
    return to ? linked(to, over, comesTo(link, mode)) : { text: 'A library variable' };
  };
  const nameOfLink = (x: unknown): string | undefined => byId.get((x as { type?: string; id?: string; color?: { id?: string } } | null)?.type === 'VARIABLE_ALIAS' ? (x as { id: string }).id : '')?.name;
  const out: EditedHere[] = [], styles = new Set<string>();
  for (const m of moved) {
    const v: Variable | undefined = byId.get(m.id), c = v && cols.get(v.variableCollectionId);
    if (!v || !c) { styles.add(m.id); continue; }
    out.push({ id: v.id, name: v.name, collection: unrenamed(c.name), modes: asWritten(c).modes.flatMap((x, i) => (m.modes.includes(x.modeId) ? [{ name: c.modes[i]!.name, was: x.name, to: nameOfLink(v.valuesByMode[x.modeId]), yours: shown(v.valuesByMode[x.modeId], x.name) }] : [])) });
  }
  if (styles.size) for (const [style, list] of KINDS) for (const s of await host[list]() as unknown as readonly { id: string; name: string }[]) if (styles.has(s.id)) out.push({ id: s.id, name: s.name, style });
  return out;
};

/** What the file says of its own theme. `moved`: the places in it that aren't Prism3's. `doubt`: the ones in Prism3's own modes that nothing says anything of, such as what an older version left in a mode
 *  the record never named. `stamped`: the stamp said so, which covers every place; the record covers the last Theme's. */
type Known = { readonly moved: Moved[]; readonly doubt: Moved[]; readonly stamped: boolean };
/** Every place of Prism3's own, in `values`, that `knows` has nothing on. */
const doubtIn = async (host: ThemeHost, values: FileValues, knows: (id: string, modeId: string) => boolean): Promise<Moved[]> => {
  const own = new Set((await host.variables.getLocalVariableCollectionsAsync()).flatMap((c) => { const l = ownedModeIds(c); return l.length ? l : c.modes.map((m) => m.modeId); }));
  return [...values.vars].flatMap(([id, modes]) => { const off = !values.themed.has(id) ? [] : values.styles.has(id) ? (values.styles.get(id)!.startsWith('animation/') || knows(id, '') ? [] : ['']) : Object.keys(modes).filter((m) => own.has(m) && !knows(id, m)); return off.length ? [{ id, modes: off }] : []; });
};
/** What somebody changed in the theme this file holds, in `values` as it was just read: nothing in a file with no theme, and null where nothing says what Prism3 left there. */
export const movedHere = async (host: ThemeHost, values: FileValues | null, tick?: () => Promise<void>): Promise<Known | null> => {
  const { mark } = brandMark(host.root);
  // A theme whose saved brand is gone has nothing to be set against.
  if (!mark) return values?.bare ? { moved: [], doubt: [], stamped: true } : null;
  const stamp = values && !pastedSince(host.root) ? await movedFrom(host.root, mark, values, tick) : null;
  const by = stamp ?? await movedFromRecord(host, () => { const held = restoreInput(host.root); return held && themePlans(held); }, tick);
  return by && { moved: by.moved, doubt: values ? await doubtIn(host, values, by.knows) : [], stamped: !!stamp };
};
/** One look at the file: the places a person's value may be lost at, in the order they were read. `sure`: the file says each isn't what Prism3 left there. Where it can't say, they are every place the
 *  next write would change, whoever's it is (`dry-run.ts`, the real writers over a stand-in), and nothing may be written there until somebody has chosen. `print`: these places with these values, so a
 *  choice made over one list is never taken for another. `doubt`: what the write is to mark as nobody's word for, where it doesn't write it. */
export type ThemeLook = { readonly moved: readonly Moved[]; readonly sure: boolean; readonly print: string; readonly doubt: readonly Moved[] };
export const lookAtTheme = async (host: ThemeHost, values: FileValues | null, next: () => ThemeWrite | null, tick?: () => Promise<void>): Promise<ThemeLook | null> => {
  // A saved brand this build can't read throws, and so says nothing.
  const known = await movedHere(host, values, tick).catch(() => null);
  let moved = known?.moved ?? null, sure = !!known;
  if (known && !known.stamped) {
    // The record names each value the last Theme wrote, and not one an older version left in a mode of its own. The next write can reach those too, so each it would change is one more nobody can vouch for.
    const write = next(), has = new Set(known.moved.flatMap((m) => m.modes.map((x) => `${m.id}|${x}`)));
    const odd = write ? (await unvouched(host, () => { const held = restoreInput(host.root); return held && themePlans(held); }, (stand) => dryWrite(write, stand, tick), tick, undefined, true)).flatMap((x) => {
      // A variable under a name Theme writes now, which the record never had, is one in every mode, so the list names it.
      const all = x.includes('|') || values?.styles.has(x) ? undefined : values?.vars.get(x);
      return all ? Object.keys(all).map((m) => `${x}|${m}`) : [x.includes('|') ? x : `${x}|`];
    }).filter((x) => !has.has(x)) : [];
    if (odd.length) { sure = false; moved = [...known.moved, ...odd.map((x) => ({ id: x.slice(0, x.lastIndexOf('|')), modes: [x.slice(x.lastIndexOf('|') + 1)] }))]; }
  }
  if (!moved) {
    const write = next();
    if (!write || !values) return null;
    const would = await dryRun(readOnce(host), (stand) => dryWrite(write, stand, tick)), by = new Map<string, Set<string>>();
    const add = (id: string, mode: string): void => { by.set(id, (by.get(id) ?? new Set()).add(mode)); };
    for (const { v, modeId } of would.values) add(v.id, modeId);
    for (const v of would.removed) for (const m of Object.keys(v.valuesByMode)) add(v.id, m);
    for (const { on, field, style, to } of would.fields) if (style && !NOT_COMPARED.has(field) && !holdsAlready(on, field, to)) add(on.id, '');
    moved = [...by].map(([id, modes]) => ({ id, modes: [...modes] }));
  }
  const places = moved.flatMap(({ id, modes }) => modes.map((m) => `${id}|${m}|${values?.vars.get(id)?.[m] ?? ''}`)).sort();
  return { moved, sure, print: places.length ? fnv(places.join('\n')) : '', doubt: known?.doubt ?? (values ? await doubtIn(host, values, () => false) : []) };
};
/** A look as the list shows it. */
export const editsIn = (host: ThemeHost, look: Pick<ThemeLook, 'moved'>): Promise<EditedHere[]> => editedHere(host, look.moved);
/** What somebody changed, for a reader with no brand of its own to write. */
export const themeEditsHere = async (host: ThemeHost, tick?: () => Promise<void>): Promise<EditedHere[] | null> => {
  const here = await movedHere(host, await readValues(host, tick), tick);
  return here && editedHere(host, here.moved);
};

/** DRAFT: a style's kind, where a mode's name stands for a variable. */
const STYLE_WORD: Record<StyleKind, string> = { text: 'Text style', paint: 'Color style', effect: 'Effect style', grid: 'Grid style', animation: 'Animation style' };
/** The list for one brand: each edited place Theme writes, beside what it would write there. */
export const editsBeside = (edits: readonly EditedHere[], written: Written, styles: ReadonlySet<string>): ListedEdit[] => edits.flatMap((e): ListedEdit[] => {
  const name = unrenamed(e.name);
  if ('style' in e) return styles.has(at(e.style, name)) ? [{ id: '', member: '', variant: e.name, fields: [{ what: STYLE_WORD[e.style] }] }] : [];
  const w = written.get(at(e.collection, name));
  if (!w) return [];
  const fields = new Map<string, { modes: string[]; yours: Shown; prism3: Shown }>();
  for (const { name: mode, was, yours } of e.modes) {
    // A mode Theme doesn't write, such as one a density left behind, has nothing of Prism3's to offer.
    const i = w.modes.indexOf(was), prism3 = w.values[i < 0 && w.every ? 0 : i];
    // The same words are the same value, or the same link: one whose color moved under it has nothing to write here.
    if (!prism3 || prism3.text === yours.text) continue;
    const key = JSON.stringify([yours, prism3]), same = fields.get(key);
    if (same) same.modes.push(mode); else fields.set(key, { modes: [mode], yours, prism3 });
  }
  // Modes that say the same are one line.
  return fields.size ? [{ id: '', member: '', variant: plain(e.name), fields: [...fields.values()].map((f) => ({ what: f.modes.join(', '), yours: f.yours.text, prism3: f.prism3.text, ...(f.yours.color ? { yoursColor: f.yours.color } : {}), ...(f.prism3.color ? { prism3Color: f.prism3.color } : {}) })) }] : [];
});
/** The styles Theme writes from these plans, for `editsBeside`. */
export const stylesBy = (p: ThemePlans): ReadonlySet<string> => new Set(([['text', p.textPlan], ['paint', p.stylesPlan.paints], ['effect', p.stylesPlan.effects], ['grid', p.gridPlan]] as const).flatMap(([k, rows]) => (rows as readonly { name: string }[]).map((r) => at(k, r.name))));
/** The changed variables that list has no line for, as one Theme would take out has none: choosing Prism3's for what it shows is no word about these. */
export const unseenIn = async (host: ThemeHost, look: ThemeLook, p: ThemePlans): Promise<Moved[]> => {
  const written = writtenBy(p), styles = stylesBy(p), shown = new Set((await editsIn(host, look)).filter((e) => editsBeside([e], written, styles).length).map((e) => e.id));
  return look.moved.filter((m) => !shown.has(m.id));
};
