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
import { themePlans, type ThemePlans } from './apply-theme';
import { movedFrom, readValues } from './file-moved';
import type { ListedEdit } from './messages';
import { movedFromRecord } from './older-file';
import { brandMark, restoreInput } from './persist-figma';
import { COLOR_NAMES } from './preflight';
import { unrenamed } from './prune-figma';
import type { ThemeHost } from './theme-ports';
import { hexOf, valueOf } from './theme-record';
import { pastedSince } from './variable-details';
import type { StyleKind } from './theme-detail';
import type { VarCollection, Variable, VariablesApi } from './write-figma';
import { asWritten } from './written-modes';

/** A place whose value isn't Prism3's: a variable's in some of its modes, or a style's. */
export type Moved = { readonly id: string; readonly modes: readonly string[] };
type Shown = { readonly text: string; readonly color?: string };
/** One edited place as the file holds it, before it is set beside a brand. */
export type EditedHere = { readonly name: string; readonly collection: string; readonly modes: readonly { readonly name: string; /** The name Prism3 wrote it under, where somebody renamed it (#7104). */ readonly was: string; readonly yours: Shown }[] } | { readonly name: string; readonly style: StyleKind };

/** What Prism3 writes at a place: the variable it links to, where it does, and the color it comes to. */
export type Written = ReadonlyMap<string, { readonly modes: readonly string[]; readonly values: readonly Shown[] }>;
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
  const out = new Map<string, { modes: readonly string[]; values: readonly Shown[] }>();
  const put = (collection: string, modes: readonly string[], name: string, values: readonly unknown[], to: readonly (string | null)[] = [], opacity: readonly ({ name: string } | null)[] = []): void => {
    out.set(at(collection, name), { modes, values: values.map((x, i) => (to[i] ? linked(to[i]!, opacity[i]?.name, x) : literal(x))) });
  };
  for (const r of p.colorPlan.palette) put(COLOR_NAMES.core!, [], r.name, [r.value]);
  const links = <T extends { name: string }>(rows: readonly T[]): Map<string, T> => new Map(rows.map((r) => [r.name, r]));
  const color = links(p.colorPlan.color.aliases);
  for (const r of p.colorPlan.color.create) put(COLOR_NAMES.color!, p.colorPlan.color.modes, r.name, r.valuesByMode, color.get(r.name)?.targetsByMode, color.get(r.name)?.opacityByMode);
  for (const c of p.floatPlan) { const by = links(c.aliases); for (const r of c.create) put(c.name, c.modes, r.name, r.valuesByMode, by.get(r.name)?.targetsByMode); }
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
  const out: EditedHere[] = [], styles = new Set<string>();
  for (const m of moved) {
    const v: Variable | undefined = byId.get(m.id), c = v && cols.get(v.variableCollectionId);
    if (!v || !c) { styles.add(m.id); continue; }
    out.push({ name: v.name, collection: unrenamed(c.name), modes: asWritten(c).modes.flatMap((x, i) => (m.modes.includes(x.modeId) ? [{ name: c.modes[i]!.name, was: x.name, yours: shown(v.valuesByMode[x.modeId], x.name) }] : [])) });
  }
  if (styles.size) for (const [style, list] of KINDS) for (const s of await host[list]() as unknown as readonly { id: string; name: string }[]) if (styles.has(s.id)) out.push({ name: s.name, style });
  return out;
};

/** What somebody changed in the theme this file holds: none in a file with no theme, and null where nothing says what Prism3 left there. */
export const themeEditsHere = async (host: ThemeHost, tick?: () => Promise<void>): Promise<EditedHere[] | null> => {
  const { mark } = brandMark(host.root);
  // A theme whose saved brand is gone has nothing to be set against.
  if (!mark) return (await readValues(host, tick))?.bare ? [] : null;
  const values = pastedSince(host.root) ? null : await readValues(host, tick);
  const moved = (values && await movedFrom(host.root, mark, values, tick)) ?? await movedFromRecord(host, () => { const held = restoreInput(host.root); return held && themePlans(held); }, tick);
  return moved && editedHere(host, moved);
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
    // A primitive is one value in every mode `core` has (#1729).
    const i = w.modes.indexOf(was), prism3 = w.values[i < 0 && w.values.length === 1 ? 0 : i];
    if (!prism3 || (prism3.text === yours.text && prism3.color === yours.color)) continue;
    const key = JSON.stringify([yours, prism3]), same = fields.get(key);
    if (same) same.modes.push(mode); else fields.set(key, { modes: [mode], yours, prism3 });
  }
  // Modes that say the same are one line.
  return fields.size ? [{ id: '', member: '', variant: plain(e.name), fields: [...fields.values()].map((f) => ({ what: f.modes.join(', '), yours: f.yours.text, prism3: f.prism3.text, ...(f.yours.color ? { yoursColor: f.yours.color } : {}), ...(f.prism3.color ? { prism3Color: f.prism3.color } : {}) })) }] : [];
});
/** The styles Theme writes from these plans, for `editsBeside`. */
export const stylesBy = (p: ThemePlans): ReadonlySet<string> => new Set(([['text', p.textPlan], ['paint', p.stylesPlan.paints], ['effect', p.stylesPlan.effects], ['grid', p.gridPlan]] as const).flatMap(([k, rows]) => (rows as readonly { name: string }[]).map((r) => at(k, r.name))));
