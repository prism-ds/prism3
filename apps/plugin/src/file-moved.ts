/**
 * WHOSE VALUES THE FILE'S THEME HOLDS, READ FROM ITS VARIABLES AND STYLES (#6009).
 *
 * THE RULE.
 *   1. A window knows a value in one of three ways: it set it, the file showed that the value goes with the saved brand (as the
 *      panel opened, as it loaded the brand, or since, as after a version is restored: #6832), or the person said to replace it.
 *      Undo reset takes back what a load showed.
 *   2. What it set is noted in the same step it is set (`writeNotes`), before the thread is handed back. It is never learned
 *      by reading the file after a write, since another window's values can have arrived by then.
 *   3. What it knows after a write is what it knew just before, with what it set on top. The stamp it leaves beside the saved
 *      brand holds that, so a panel that opens later knows the same.
 *   4. Just before a write, the file is read again. If it holds anything the window doesn't know, or the window can't tell,
 *      nothing is written and the person is asked.
 *
 * WHICH BRAND IS ON ITS WAY. Theme writes the saved brand last, 5 to 7 seconds after its first variable in Figma, and what each step
 * writes reaches another window within about a second. So its first write is a word for the brand it is writing (`sayComing`),
 * left in the file. A word for another brand than the saved one is a write not finished, or not all here yet: unless this
 * window knows it, it asks. A brand removed from a file with several shows nowhere else until the saved brand lands.
 *
 * The saved brand (`persist-figma.ts`) alone was not enough: in Figma, with two windows on one file, it did not show the other
 * window's change. Nothing Figma documents says when shared plugin data written in one window reaches another, or that it
 * always does. Theme bakes shadows, gradients and grids into styles, where no variable shows them, so styles are read too.
 *
 * WHAT COUNTS, in the collections Prism3 writes and the styles it marked or described: a value that differs, a new mode on a
 * variable already known, a new collection, a new style of its own, and a new variable with the description or the code name
 * Theme gives its own. One a person adds has neither, and no write would touch it. One that is gone doesn't count: Clean up
 * removes them, and Theme puts back what it needs. A style's field bound to a variable is that variable's, compared there.
 *
 * The value record (`theme-record.ts`) can't stand in for the stamp: it holds what the engine planned, before a font's own
 * spelling, a Skip or Rename, or Figma's rounding. A file from before there was a stamp has nothing else, so there it is
 * compared with those allowed for (`older-file.ts`, #6804).
 *
 * WHICH ONES MOVED (#678, `movedFrom`). The stamp also says which values aren't Prism3's any more, for the list in Updates. For that, a run puts each value
 * that moves down as it writes it (`put-down.ts`), so one cut off part-way leaves none of its own unnamed.
 *
 * IN A DUPLICATE of the file Figma gives each style a new id (#7173) and, so far as anyone has seen, each variable the one it had. So a style is known by its kind and name
 * where its id isn't, and a file none of whose variables the stamp knows is one it says nothing of.
 *
 * WHAT NO READ HERE CAN SEE: a setting that changes neither a variable nor a style, such as the brand's name, the button
 * icons, the smallest button width or the border weight. Only the saved brand shows those, and the word for it.
 *
 * COST. A theme is thousands of variables, so every loop offers `tick` after each one, for the caller's hand-back, and what
 * makes a variable Theme's is read only for one `known` doesn't have.
 */
import type { SharedDataPort } from './persist-figma';
import { NS, brandMark, canon } from './persist-figma';
import { COLOR_NAMES } from './preflight';
import { isMarkedOwned, type Markable } from './provenance';
import { readsAsEngines, type StyleKind } from './prune-figma';
import { fnv } from './theme-emission';
import type { ThemeHost } from './theme-ports';
import { KEPT, type HandValues } from './hand-values';
import { realStyle } from './styles-kept';
import { clearPutDown, putDown, readPutDown } from './put-down';
import type { Moved } from './theme-edits';
import { RECORD_PART } from './theme-record';
import { HELD_KEY, heldPart as partKey } from './held-ids';
import { entriesPrint, type AnimationStyleNode } from './write-animation-styles';
import { ownedModeIds, type Tick, type VariablesApi } from './write-figma';
import type { EffectStyleNode, PaintStyleNode, StylesApi } from './write-styles';

/** Each variable by id with its value in each mode by id, and each of Theme's styles by id with its one value under `''`; the
 *  ones that are Theme's (`themed`); and the collections. `bare`: nothing here carries Prism3's mark, so in a file with no
 *  saved brand there is no theme. */
export type FileValues = { readonly themed: ReadonlySet<string>; readonly collections: ReadonlySet<string>; readonly vars: ReadonlyMap<string, Readonly<Record<string, string>>>; readonly bare: boolean;
  /** Each style's kind and name, by id. */ readonly styles: ReadonlyMap<string, string> };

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

/** A style's kind and name, which a duplicate keeps. */
export const styleKey = (s: AnyStyle): string => `${'paints' in s ? 'paint' : 'effects' in s ? 'effect' : 'layoutGrids' in s ? 'grid' : 'animationEntries' in s ? 'animation' : 'text'}/${s.name}`;
/** A style's one value, whichever kind it is, and a variable's in one mode. */
export const styleValue = (s: AnyStyle): string => canon(('paints' in s ? unbound(s.paints) : 'effects' in s ? unbound(s.effects) : 'layoutGrids' in s ? unbound(s.layoutGrids)
  : 'animationEntries' in s ? entriesPrint(s as unknown as AnimationStyleNode) : textValue(s)) ?? null);
const varValue = (x: unknown): string => (typeof x === 'object' ? canon(x) : String(x));

/** The values the file holds now, or null when the host would not say. A collection is Prism3's by its stamp or by its name, as
 *  the pre-flight presumes in a file with a saved brand (`preflight.ts`). */
export const readValues = async (host: ThemeHost, tick?: () => Promise<void>, known?: FileValues | null): Promise<FileValues | null> => {
  try {
    await tick?.();
    let bare = true;
    const ours = new Set((await host.variables.getLocalVariableCollectionsAsync())
      .filter((c) => { const own = ownedModeIds(c).length > 0; if (own) bare = false; return own || c.name === COLOR_NAMES.core || c.name === COLOR_NAMES.color; })
      .map((c) => c.id));
    const vars = new Map<string, Record<string, string>>();
    const themed = new Set<string>(), styles = new Map<string, string>();
    for (const v of await (host.variables as VariablesApi).getLocalVariablesAsync()) {
      if (ours.has(v.variableCollectionId)) {
        if (known?.vars.has(v.id) ? known.themed.has(v.id) : v.description || Object.keys((v as { codeSyntax?: object }).codeSyntax ?? {}).length) themed.add(v.id);
        vars.set(v.id, Object.fromEntries(Object.entries(v.valuesByMode as Record<string, unknown>).map(([m, x]) => [m, varValue(x)])));
      }
      await tick?.();
    }
    const animations = (host as { getLocalCustomAnimationStylesAsync?(): Promise<unknown[]> }).getLocalCustomAnimationStylesAsync;
    const kinds: readonly (readonly [StyleKind | null, () => Promise<unknown>])[] = [
      ['effect', () => host.getLocalEffectStylesAsync()],
      ['paint', () => host.getLocalPaintStylesAsync()],
      ['grid', () => host.getLocalGridStylesAsync()],
      ['text', () => host.getLocalTextStylesAsync()],
      ...(typeof animations === 'function' ? [[null, () => animations.call(host)] as const] : []),
    ];
    for (const [kind, list] of kinds) for (const s of (await list()) as AnyStyle[]) {
      if (known?.themed.has(s.id) || isMarkedOwned(s) || (kind && readsAsEngines(kind, s))) { bare = false; themed.add(s.id); vars.set(s.id, { '': styleValue(s) }); styles.set(s.id, styleKey(s)); }
      await tick?.();
    }
    return { vars, themed, collections: ours, bare, styles };
  } catch { return null; }
};

const HASH = 8;
const hash = (s: string): string => fnv(s).slice(0, HASH);
const same = (s: string): string => s;
/** #678: the hash of a variable's value as Figma holds it, or, `read`, of one `readValues` read. */
export const valueHash = (x: unknown, read = false): string => hash(read ? x as string : varValue(x));
/** #678: the places a person changed, which a comparison passes over: by variable or style, its modes. */
export type Apart = ReadonlyMap<string, ReadonlySet<string>>;
/** The id `was` knows one of `now`'s by: its own, or, for a style `was` has under another id, that one. */
const idIn = (was: Pick<FileValues, 'vars' | 'styles'>, now: Pick<FileValues, 'styles'>): ((id: string) => string) => {
  const byKey = new Map([...was.styles].map(([id, key]) => [key, id]));
  return (id) => (was.vars.has(id) ? id : byKey.get(now.styles.get(id) ?? '') ?? id);
};
/** Whether `now` holds a value `was` did not, in anything that is Theme's in either: a person's own variable changing stops nothing, since no write would touch it (#7105). `as` spells `now`'s values as `was` has them: hashed, for a stamp. */
const moved = async (was: Pick<FileValues, 'vars' | 'collections' | 'themed' | 'styles'>, now: FileValues, as: (s: string) => string, tick?: () => Promise<void>, apart?: Apart): Promise<boolean> => {
  if ([...now.collections].some((c) => !was.collections.has(c))) return true;
  const at = idIn(was, now);
  for (const [id, modes] of now.vars) {
    const old = was.vars.get(at(id));
    if (!old) { if (now.themed.has(id)) return true; continue; }
    if (!was.themed.has(at(id)) && !now.themed.has(id)) { await tick?.(); continue; }
    if (Object.keys(modes).some((m) => old[m] !== as(modes[m]!) && !apart?.get(id)?.has(m))) return true;
    await tick?.();
  }
  return false;
};
export const valuesMoved = (was: FileValues, now: FileValues, tick?: () => Promise<void>): Promise<boolean> => moved(was, now, same, tick);

/* ── what one write sets ── */

/** The notes of one Theme write: `start` with the file as it was read just before, and whether this window knew it; `wrote` for each
 *  value as it is set; then `values`, all this window knows. */
export type WriteNotes = { start(read: FileValues | null, known: boolean): void; readonly started: boolean; readonly wrote: NonNullable<Tick['wrote']>; values(): FileValues | null;
  /** #678: what this write leaves as a person's. None until it is told. */ hands: HandValues | null };
export const writeNotes = (/** #678: where each value that moves is put down as it is set. */ root?: SharedDataPort): WriteNotes => {
  let read: FileValues | null = null, known = false, started = false;
  const set = new Map<string, Record<string, string>>(), themed = new Set<string>(), collections = new Set<string>(), styles = new Map<string, string>();
  const going = root && putDown(root, HELD_KEY), late = new Map<string, Record<string, string>>();
  let last: HeldValues | null = null;
  /** Put down `id`'s values where one isn't what the stamp has. With no stamp nothing here could be read (`movedFrom`), and a first Theme would put down every value it writes. */
  const put = (id: string, modes: Readonly<Record<string, string>>): void => {
    if (!going || !read || !last) return;
    try {   // the record is no reason to fail the theme
    const was = last.vars.get(id), moves = Object.entries(modes).map(([m, x]) => [m, hash(x)] as const).filter(([m, h]) => was?.[m] !== h);
    if (!moves.length) return;
    const all = { ...late.get(id), ...Object.fromEntries(moves) };
    late.set(id, all);
    going.put(id, Object.entries(all).map((x) => x.join('=')).join('|'));
    } catch { /* as above */ }
  };
  return {
    hands: null,
    start: (r, k) => {
      read = r; known = k; started = true;
      if (root && r) try { last = heldOf(root, brandMark(root).mark); going!.from(readPutDown(root, HELD_KEY).parts); } catch { /* a root that can't be read holds no stamp */ }
    },
    get started() { return started; },
    wrote(given, modeId) {
      const node = realStyle(given as object);   // what the style holds, kept or not (#678)
      const { id } = node as { id: string };
      themed.add(id);
      if (!this.hands?.left(id, modeId ?? '')) this.hands?.settled(id, modeId ?? '');
      if (modeId === undefined) { const x = { '': styleValue(node as AnyStyle) }; set.set(id, x); styles.set(id, styleKey(node as AnyStyle)); if (!this.hands?.left(id, '')) put(id, x); return; }
      const v = node as { variableCollectionId: string; valuesByMode: Record<string, unknown> };
      collections.add(v.variableCollectionId);
      const had = set.get(id);
      // One this write made: Figma fills its other modes as it makes it, in this same step.
      const x = !had && !read?.vars.has(id) ? Object.fromEntries(Object.entries(v.valuesByMode).map(([m, y]) => [m, varValue(y)])) : { [modeId]: varValue(v.valuesByMode[modeId]) };
      set.set(id, { ...had, ...x });
      if (!this.hands?.still(id, modeId)) put(id, x);
    },
    values: () => {
      if (!read) return null;
      const base = known ? read : { vars: new Map<string, Record<string, string>>(), themed: [], collections: [], bare: false, styles: [] };
      const vars = new Map(base.vars);
      for (const [id, modes] of set) vars.set(id, { ...base.vars.get(id), ...modes });
      // A mode this write added: Figma gives every other variable in the collection its first mode's value there.
      const added = new Map<string, Set<string>>();
      for (const modes of vars.values()) { const [first, ...rest] = Object.keys(modes); if (first) for (const m of rest) added.set(first, (added.get(first) ?? new Set()).add(m)); }
      for (const [id, modes] of base.vars) {
        const [first] = Object.keys(modes);
        if (!set.has(id) && first) vars.set(id, { ...Object.fromEntries([...added.get(first) ?? []].map((m) => [m, modes[first]!])), ...modes });
      }
      return { vars, themed: new Set([...base.themed, ...themed]), collections: new Set([...base.collections, ...collections]), bare: false, styles: new Map([...base.styles, ...styles]) };
    },
  };
};
/**
 * The port and the tick `applyStylesPlan` runs on, so its styles are noted too. That executor is one the component build shares,
 * and a change to it asks every built component to update (`lint-executor-revision.ts`), so it doesn't say which style it
 * wrote. It offers its tick right after each row, effects then paints, so the row says.
 */
export const notedStyles = (plan: { effects: readonly { name: string }[]; paints: readonly { name: string }[] }, host: ThemeHost, tick: Tick): { port: StylesApi; tick: Tick } => {
  const effects: EffectStyleNode[] = [], paints: PaintStyleNode[] = [];
  const rows = [...plan.effects.map((r) => [effects, r.name] as const), ...plan.paints.map((r) => [paints, r.name] as const)];
  let row = 0;
  const kept = <T>(into: T[], s: T): T => { into.push(s); return s; };
  return {
    port: {
      variables: host.variables,
      getLocalEffectStylesAsync: async () => { const l = await host.getLocalEffectStylesAsync(); effects.push(...l); return l; },
      getLocalPaintStylesAsync: async () => { const l = await host.getLocalPaintStylesAsync(); paints.push(...l); return l; },
      createEffectStyle: () => kept(effects, host.createEffectStyle()),
      createPaintStyle: () => kept(paints, host.createPaintStyle()),
    },
    tick: () => {
      const [nodes, name] = rows[row++] ?? [[], ''];
      // The last of a name held twice, as the executor's own index keeps.
      const s = [...nodes].reverse().find((x) => x.name === name);
      if (s) tick.wrote?.(s);
      return tick();
    },
  };
};

/* ── the word for the brand being written ── */

export const COMING_KEY = 'themeComing';
export const wordFor = (mark: string): string => hash(mark);
export const sayComing = (root: SharedDataPort, mark: string): void => { root.setSharedPluginData(NS, COMING_KEY, wordFor(mark)); };
/** The word in the file when it is for another brand than the saved one, `mark`; '' when they agree, or for a file with none. */
export const onItsWay = (root: SharedDataPort, mark: string): string => { const word = root.getSharedPluginData(NS, COMING_KEY); return word === wordFor(mark) ? '' : word; };

/* ── the stamp ── */

export { HELD_KEY };
/** The collections, the mode lists, by variable or style its mode list's index and a hash per mode, in that order, and the ones that aren't Theme's (`heldIds`, #7105). */
type Held = { readonly c: readonly string[]; readonly m: readonly (readonly string[])[]; readonly r: Readonly<Record<string, readonly [number, string]>>; readonly o?: readonly string[]; /** Each style's kind and name, by id (#678). */ readonly s?: Readonly<Record<string, string>> };

/** The stamp for `known`, made with the thread handed back, and then left beside the brand `mark` names in one step: a run cut off while it was being made has the one before, never none (#678). In
 *  parts, as the value record is, its index last. `known` is `WriteNotes.values`, never a read of the file. What was put down as it ran goes after (`clearPutDown`). */
export const heldStamp = async (known: FileValues | null, tick?: () => Promise<void>, /** #678 */ kept?: Apart): Promise<(root: SharedDataPort, mark: string) => void> => {
  if (!known) return (root) => root.setSharedPluginData(NS, HELD_KEY, '');
  await tick?.();
  const lists = new Map<string, number>();
  const r: Record<string, [number, string]> = {};
  for (const [id, modes] of known.vars) {
    const ids = Object.keys(modes), list = ids.join('|');
    if (!lists.has(list)) lists.set(list, lists.size);
    r[id] = [lists.get(list)!, ids.map((m) => (kept?.get(id)?.has(m) ? KEPT : hash(modes[m]!))).join('')];
    await tick?.();
  }
  const held: Held = { c: [...known.collections], m: [...lists.keys()].map((l) => l.split('|')), r, o: Object.keys(r).filter((id) => !known.themed.has(id)), s: Object.fromEntries(known.styles) };
  const text = JSON.stringify(held);
  return (root, mark) => {
    root.setSharedPluginData(NS, HELD_KEY, '');
    if (!mark) return;
    let parts = 0;
    for (let i = 0; i < text.length; i += RECORD_PART) root.setSharedPluginData(NS, partKey(parts++), text.slice(i, i + RECORD_PART));
    root.setSharedPluginData(NS, HELD_KEY, JSON.stringify({ v: 1, parts, brand: hash(mark) }));
  };
};
/** The stamp and its end, where no brand is saved with it. */
export const stampHeld = async (root: SharedDataPort, mark: string, known: FileValues | null, tick?: () => Promise<void>): Promise<void> => { (await heldStamp(known, tick))(root, mark); await clearPutDown(root, HELD_KEY, tick); };

type HeldValues = Pick<FileValues, 'vars' | 'collections' | 'themed' | 'styles'>;
/** The stamp left with the saved brand `mark` names, or null: none, one left with another brand, or one that does not read. */
const heldOf = (root: SharedDataPort, mark: string): HeldValues | null => {
  try {
    const ix = JSON.parse(root.getSharedPluginData(NS, HELD_KEY) || 'null') as { v?: unknown; parts?: unknown; brand?: unknown } | null;
    if (!mark || ix?.v !== 1 || typeof ix.parts !== 'number' || ix.brand !== hash(mark)) return null;
    let text = '';
    for (let i = 0; i < ix.parts; i++) text += root.getSharedPluginData(NS, partKey(i));
    const { c, m, r, o = [], s = {} } = JSON.parse(text) as Held, theirs = new Set(o);
    const vars = new Map(Object.entries(r).map(([id, [list, hashes]]) => [id, Object.fromEntries((m[list] ?? []).map((mode, i) => [mode, hashes.slice(i * HASH, (i + 1) * HASH)]))]));
    return { vars, collections: new Set(c), themed: new Set(Object.keys(r).filter((id) => !theirs.has(id))), styles: new Map(Object.entries(s)) };
  } catch { return null; }
};
/** Whether the file's values are the ones the stamp holds for the saved brand `mark` names. False when the plugin can't tell:
 *  no values, no stamp, one left with another brand, one that does not read, or another brand on its way. */
export const heldAgrees = async (root: SharedDataPort, mark: string, now: FileValues | null, tick?: () => Promise<void>, apart?: Apart): Promise<boolean> => {
  if (!now || !mark) return false;
  try { if (onItsWay(root, mark)) return false; } catch { return false; }
  const was = heldOf(root, mark);
  return !!was && !(await moved(was, now, hash, tick, apart));
};
/** #678: the places in the file whose value is neither the stamp's nor one put down since, by variable and mode, or by style. Null when the stamp can't say: there is none, or
 *  it knows none of this file's variables. `knows`: whether either has the place at all. A place it doesn't name is a person's own, or nobody's, and isn't here. */
export const movedFrom = async (root: SharedDataPort, mark: string, now: FileValues, tick?: () => Promise<void>): Promise<{ moved: Moved[]; knows(id: string, modeId: string): boolean } | null> => {
  const was = heldOf(root, mark);
  if (!was || ![...now.vars.keys()].some((id) => !now.styles.has(id) && was.vars.has(id))) return null;
  const since = new Map(readPutDown(root, HELD_KEY).entries.map(([id, text]) => [id, new Map(text.split('|').map((x) => x.split('=') as [string, string]))]));
  const at = idIn(was, now), out: Moved[] = [];
  for (const [id, modes] of now.vars) {
    const old = was.vars.get(at(id)), late = since.get(id);
    if (!late && !was.themed.has(at(id))) { await tick?.(); continue; }   // a person's own, which the stamp holds too (#7105)
    const off = Object.keys(modes).filter((m) => { const is = hash(modes[m]!), a = old?.[m], b = late?.get(m); return (a !== undefined || b !== undefined) && is !== a && is !== b; });
    if (off.length) out.push({ id, modes: off, ...(off.every((m) => old?.[m] === KEPT && !late?.has(m)) ? { kept: true as const } : {}) });
    await tick?.();
  }
  return { moved: out, knows: (id, m) => was.vars.get(at(id))?.[m] !== undefined || !!since.get(id)?.has(m) };
};
