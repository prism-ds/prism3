/**
 * WHETHER THE FILE'S THEME MOVED UNDER AN OPEN PANEL, READ FROM ITS VARIABLES AND STYLES (#6009).
 *
 * The saved brand (`persist-figma.ts`) was the only thing compared, and in Figma, with two windows on one file, it did not
 * show the other window's change: the old brand went back with no question. Nothing Figma documents says when shared plugin
 * data written in one window reaches another, or that it always does. So what Theme writes is compared as well: what
 * this window held when the panel last read or wrote the file, against what it holds now. Theme bakes shadows, gradients and
 * grids into styles, where no variable shows them, so the styles are read too.
 *
 * WHAT COUNTS, in the collections Prism3 writes and the styles it marked or described: a value that differs, a new mode on a variable
 * already known, a new collection, a new style of its own, and a new variable with the description or the code name Theme gives
 * its own. One a person adds has neither, and no write would touch it. One that is gone doesn't count: Clean up removes
 * them, and Theme puts back what it needs. A style's field bound to a variable is that variable's, compared there.
 *
 * AT OPEN there is nothing earlier to compare with, and an agent's `set-override` starts from the saved brand, so both ask
 * the stamp Theme leaves beside that brand: each value as Figma read it back just after the write, hashed. A saved brand
 * older than the variables disagrees with them there. No stamp for the saved brand (another tool or an older Prism3 wrote
 * it, or a write stopped part-way) means the plugin can't tell, and it asks. The value record (`theme-record.ts`) can't
 * answer: it holds what the engine planned, before a font's own spelling, a Skip or Rename, or Figma's rounding.
 *
 * WHAT NO READ HERE CAN SEE: a setting that changes neither a variable nor a style, such as the brand's name, the button
 * icons, the smallest button width or the border weight. Only the saved brand shows those.
 *
 * COST. A theme is thousands of variables, so every loop offers `tick` after each one, for the caller's hand-back, and what
 * makes a variable Theme's is read only for one `known` doesn't have.
 */
import type { SharedDataPort } from './persist-figma';
import { NS, canon } from './persist-figma';
import { COLOR_NAMES } from './preflight';
import { isMarkedOwned, type Markable } from './provenance';
import { readsAsEngines, type StyleKind } from './prune-figma';
import { fnv } from './theme-emission';
import type { ThemeHost } from './theme-ports';
import { RECORD_PART } from './theme-record';
import { entriesPrint, type AnimationStyleNode } from './write-animation-styles';
import { ownedModeIds, type VariablesApi } from './write-figma';

type Tick = () => Promise<void>;
/** Each variable by id with its value in each mode by id, and each of Theme's styles by id with its one value under `''`; the ones
 *  that are Theme's (`themed`); and the collections. */
export type FileValues = { readonly themed: ReadonlySet<string>; readonly collections: ReadonlySet<string>; readonly vars: ReadonlyMap<string, Readonly<Record<string, string>>> };

/** A style's value without the fields a variable holds, at any depth: a shadow layer's color, a gradient stop's. */
const unbound = (v: unknown): unknown => {
  if (Array.isArray(v)) return v.map(unbound);
  if (!v || typeof v !== 'object') return v;
  const bound = (v as { boundVariables?: object }).boundVariables ?? {};
  return Object.fromEntries(Object.entries(v).filter(([k]) => !(k in bound)).map(([k, x]) => [k, k === 'boundVariables' ? x : unbound(x)]));
};
type AnyStyle = Markable & { readonly id: string; readonly name: string; readonly description: string } & Record<string, unknown>;
const TEXT_FIELDS = ['fontName', 'fontSize', 'lineHeight', 'letterSpacing', 'textCase', 'textDecoration'] as const;
const textValue = (s: AnyStyle): unknown => {
  const bound = (s.boundVariables ?? {}) as Record<string, unknown>;
  const out = Object.fromEntries(TEXT_FIELDS.filter((k) => !(k in bound)).map((k) => [k, s[k]]));
  if (s.textDecoration === 'UNDERLINE') Object.assign(out, { thickness: s.textDecorationThickness, offset: s.textDecorationOffset });
  // The family and the cut are two variables on the one `fontName`, which reads as whatever they resolve to.
  if (out.fontName) out.fontName = { ...(bound.fontFamily ? {} : { family: (s.fontName as { family: string }).family }), ...(bound.fontStyle ? {} : { style: (s.fontName as { style: string }).style }) };
  return { ...out, bound };
};

/** The values the file holds now, or null when the host would not say. A collection is Prism3's by its stamp, or by its name in
 *  a file with a saved brand, as the pre-flight presumes (`preflight.ts`): a stranger's `color` is its collision to report. */
export const readValues = async (host: ThemeHost, branded: boolean, tick?: Tick, known?: FileValues | null): Promise<FileValues | null> => {
  try {
    await tick?.();
    const ours = new Set((await host.variables.getLocalVariableCollectionsAsync())
      .filter((c) => (branded && (c.name === COLOR_NAMES.core || c.name === COLOR_NAMES.color)) || ownedModeIds(c).length)
      .map((c) => c.id));
    const vars = new Map<string, Record<string, string>>();
    const themed = new Set<string>();
    for (const v of await (host.variables as VariablesApi).getLocalVariablesAsync()) {
      if (ours.has(v.variableCollectionId)) {
        if (known?.vars.has(v.id) ? known.themed.has(v.id) : v.description || Object.keys((v as { codeSyntax?: object }).codeSyntax ?? {}).length) themed.add(v.id);
        vars.set(v.id, Object.fromEntries(Object.entries(v.valuesByMode as Record<string, unknown>).map(([m, x]) => [m, typeof x === 'object' ? canon(x) : String(x)])));
      }
      await tick?.();
    }
    const animations = (host as { getLocalCustomAnimationStylesAsync?(): Promise<unknown[]> }).getLocalCustomAnimationStylesAsync;
    const kinds: readonly (readonly [StyleKind | null, () => Promise<unknown>, (s: AnyStyle) => unknown])[] = [
      ['effect', () => host.getLocalEffectStylesAsync(), (s) => unbound(s.effects)],
      ['paint', () => host.getLocalPaintStylesAsync(), (s) => unbound(s.paints)],
      ['grid', () => host.getLocalGridStylesAsync(), (s) => unbound(s.layoutGrids)],
      ['text', () => host.getLocalTextStylesAsync(), textValue],
      ...(typeof animations === 'function' ? [[null, () => animations.call(host), (s: AnyStyle) => entriesPrint(s as unknown as AnimationStyleNode)] as const] : []),
    ];
    for (const [kind, list, valueOf] of kinds) for (const s of (await list()) as AnyStyle[]) {
      if (known?.vars.has(s.id) || isMarkedOwned(s) || (kind && readsAsEngines(kind, s))) { themed.add(s.id); vars.set(s.id, { '': canon(valueOf(s) ?? null) }); }
      await tick?.();
    }
    return { vars, themed, collections: ours };
  } catch { return null; }
};

/** Whether `now` holds a value `was` did not. */
export const valuesMoved = (was: FileValues, now: FileValues): boolean => {
  if ([...now.collections].some((c) => !was.collections.has(c))) return true;
  for (const [id, modes] of now.vars) {
    const old = was.vars.get(id);
    if (!old) { if (now.themed.has(id)) return true; continue; }
    if (Object.keys(modes).some((m) => old[m] !== modes[m])) return true;
  }
  return false;
};

/* ── the stamp ── */

export const HELD_KEY = 'themeHeld';
const partKey = (i: number): string => `${HELD_KEY}.${i}`;
const HASH = 8;
const hash = (s: string): string => fnv(s).slice(0, HASH);
/** The collections, the mode lists, and by variable or style its mode list's index and a hash per mode, in that order. */
type Held = { readonly c: readonly string[]; readonly m: readonly (readonly string[])[]; readonly r: Readonly<Record<string, readonly [number, string]>> };

/** Leave the stamp beside the brand `mark` names (`brandMark`), after a write: in parts, as the value record is, its index last. */
export const stampHeld = async (root: SharedDataPort, mark: string, now: FileValues | null, tick?: Tick): Promise<void> => {
  root.setSharedPluginData(NS, HELD_KEY, '');
  if (!now || !mark) return;
  await tick?.();
  const lists = new Map<string, number>();
  const r: Record<string, [number, string]> = {};
  for (const [id, modes] of now.vars) {
    const ids = Object.keys(modes), list = ids.join('|');
    if (!lists.has(list)) lists.set(list, lists.size);
    r[id] = [lists.get(list)!, ids.map((m) => hash(modes[m]!)).join('')];
    await tick?.();
  }
  const held: Held = { c: [...now.collections], m: [...lists.keys()].map((l) => l.split('|')), r };
  const text = JSON.stringify(held);
  let parts = 0;
  for (let i = 0; i < text.length; i += RECORD_PART) root.setSharedPluginData(NS, partKey(parts++), text.slice(i, i + RECORD_PART));
  root.setSharedPluginData(NS, HELD_KEY, JSON.stringify({ v: 1, parts, brand: hash(mark) }));
};

/** Whether the file's values are the ones Theme left when it saved the brand `mark` names. False when the plugin can't tell:
 *  no values, no stamp, one left with another brand, or one that does not read. */
export const heldAgrees = async (root: SharedDataPort, mark: string, now: FileValues | null, tick?: Tick): Promise<boolean> => {
  if (!now || !mark) return false;
  try {
    const ix = JSON.parse(root.getSharedPluginData(NS, HELD_KEY) || 'null') as { v?: unknown; parts?: unknown; brand?: unknown } | null;
    if (ix?.v !== 1 || typeof ix.parts !== 'number' || ix.brand !== hash(mark)) return false;
    let text = '';
    for (let i = 0; i < ix.parts; i++) text += root.getSharedPluginData(NS, partKey(i));
    const held = JSON.parse(text) as Held;
    if ([...now.collections].some((c) => !held.c.includes(c))) return false;
    for (const [id, modes] of now.vars) {
      const row = held.r[id];
      if (!row) { if (now.themed.has(id)) return false; continue; }
      const list = held.m[row[0]] ?? [];
      for (const m of Object.keys(modes)) {
        const i = list.indexOf(m);
        if (i < 0 || row[1].slice(i * HASH, (i + 1) * HASH) !== hash(modes[m]!)) return false;
      }
      await tick?.();
    }
    return true;
  } catch { return false; }
};
