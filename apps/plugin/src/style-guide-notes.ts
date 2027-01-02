/**
 * WHAT PEOPLE PUT ON A SHEET'S ROWS (#6524, owner decision 2026-12-24, A): a run draws every row again, so each note
 * (annotation) and link on an old one is written onto the new version of the same row before the old one goes.
 *
 * ONE ROW IS THE SAME AS ANOTHER BY WHAT IT SHOWS (`Shown`), never by its place or its layer's name: the token's id, and the
 * mode, brand or step each of its places stands for. A block records it for every row it holds (`SHOWS_KEY`), one write each.
 *
 * COPIED, NOT MOVED: the old rows are only read, so a run Figma refuses, or one that is closed, leaves them as they were.
 *
 * WHAT FIGMA GIVES A PLUGIN (Plugin API typings 1.143): a note's words with their formatting, its category and its pinned
 * properties (`annotations`); a web or layer link on text or on part of it (`setRangeHyperlink`); a prototype link
 * (`setReactionsAsync`); a Dev Mode link's address and name (`addDevResourceAsync`). Each is written back whole. Anything
 * Figma won't take twice running is named in the run's result, with its words.
 *
 * A PART'S OWN ISN'T A PERSON'S: what the component a row comes from has on the same layer is on the new row already.
 *
 * DRAFT: the "what it was on is no longer in its row" lines, which an executor-revision follow-up rewords.
 */
import { canon } from './persist-figma';
import type { SgNode } from './style-guide';

/** What a row, a stage's shape, a head, a stage, a block or its heading stands for. `slots`: what each of its places shows, by id. */
export interface Shown { readonly kind: string; readonly id: string; readonly slots?: readonly string[]; /** For a sentence. */ readonly name: string }
/** Something new to write onto: its layer, and the component it is an instance of (none once detached). */
export interface Drawn { readonly shown: Shown; readonly on: SgNode }
type Note = { readonly label?: string; readonly labelMarkdown?: string };
type Target = { readonly type: string; readonly value: string };
type DevLink = { readonly url: string; readonly name?: string };
type Noted = SgNode & {
  annotations?: readonly Note[]; readonly reactions?: readonly unknown[]; readonly hyperlink?: unknown;
  setReactionsAsync?(r: readonly unknown[]): Promise<void>;
  setRangeHyperlink?(start: number, end: number, to: Target): void;
  getRangeTextDecoration?(start: number, end: number): unknown;
  setRangeTextDecoration?(start: number, end: number, value: unknown): void;
  addDevResourceAsync?(url: string, name?: string): Promise<void>;
};
interface TextLink { to: Target; words: string; /** The whole text is the link. */ whole: boolean; /** Which of the places these words are at. */ nth: number; line: unknown }
/** What one old layer carries, and where in its row it is: the place it is in, its name in the part, and which of that name. */
export interface Carried { shown: Shown; slot?: string; layer: string; nth: number; at: readonly number[]; notes: Note[]; links: TextLink[]; moves: unknown[]; dev: DevLink[] }
/** One note or link that couldn't be kept, as the run's result says it. */
export interface NotKept { what: string; row: string; why: string }

/** On a block: `{ s: string[][], r: [layer id, kind, id, index in s][] }`, what each layer in it stands for. */
export const SHOWS_KEY = 'prism3-style-guide-shows';
export const showsRecord = (drawn: readonly Drawn[]): string => {
  const s: string[][] = [], at = new Map<string, number>();
  const slotsAt = (x?: readonly string[]): number => { if (!x) return -1; const k = x.join(); if (!at.has(k)) { at.set(k, s.length); s.push([...x]); } return at.get(k)!; };
  return JSON.stringify({ r: drawn.map(({ shown: x, on }) => [on.id, x.kind, x.id, slotsAt(x.slots)]), s });
};
/** What each layer of a block stood for when it was drawn, by layer id. `nameOf`: a token's name then. */
export const readShows = (record: string, nameOf: (id: string) => string | undefined): Map<string, Shown> => {
  try {
    const { r, s } = JSON.parse(record) as { r: [string, string, string, number][]; s: string[][] };
    return new Map(r.map(([on, kind, id, at]) => [on, { kind, id, ...(at >= 0 ? { slots: s[at] } : {}), name: nameOf(id) ?? '' }]));
  } catch { return new Map(); }
};

const kids = (n: SgNode): readonly SgNode[] => (n.children ?? []) as readonly SgNode[];
const some = (v: unknown): boolean => Array.isArray(v) && v.length > 0;
const same = (a: unknown, b: unknown): boolean => canon(a) === canon(b);
/** Which place of a row a layer is, by the names the parts give them (`docs-parts.ts`); null for one that holds no place. */
const placeOf = (n: SgNode): number | null => { const s = String(n.name), m = /^(?:Show|Column) (\d+)$/.exec(s); return m ? Number(m[1]) - 1 : /^(First|Latin|Shown|Words)$/.test(s) ? 0 : /^(Second|Arabic)$/.test(s) ? 1 : null; };
/** `Value 2` is the second place's `Value`: which place is told by the layer it sits in. */
const plain = (n: SgNode): string => (placeOf(n) === null ? String(n.name).replace(/ \d+$/, '') : 'a place');
/** The layers of `root`, itself first, each with its place in the row and the way down to it. */
const layersIn = (root: SgNode): { n: SgNode; place: number | null; at: number[] }[] => {
  const out: { n: SgNode; place: number | null; at: number[] }[] = [];
  const walk = (n: SgNode, place: number | null, at: number[]): void => { const here = at.length ? place ?? placeOf(n) : null; out.push({ n, place: here, at }); kids(n).forEach((k, i) => walk(k, here, [...at, i])); };
  walk(root, null, []);
  return out;
};
const down = (root: SgNode, at: readonly number[]): SgNode | undefined => at.reduce<SgNode | undefined>((n, i) => (n ? kids(n)[i] : n), root);
/** A note as it is written back: Figma gives its words both ways, and takes one. */
const asWritten = ({ label, labelMarkdown, ...rest }: Note): Note => ({ ...rest, ...(labelMarkdown ? { labelMarkdown } : label ? { label } : {}) });
const marked = (n: Noted): boolean => some(n.annotations) || some(n.reactions) || (n.type === 'TEXT' && !!n.hyperlink);
type DevLinks = ReadonlyMap<string, readonly DevLink[]>;
/** The layers of `root`, itself with them, that hold a note or link. `alone`: `root` itself and no other. A sheet has thousands
 *  of layers and each read of one is a call into Figma, so an instance is asked once which of its layers have a link of
 *  their own (`overrides`), and each layer only for its notes, which Figma's list doesn't name. */
const holding = (root: Noted, dev: DevLinks, alone = false): Noted[] => {
  const list = alone ? undefined : (root as { overrides?: unknown }).overrides as readonly { id: string; overriddenFields: readonly string[] }[] | undefined;
  const linked = Array.isArray(list) ? new Set(list.filter((o) => o.overriddenFields.some((f: string) => /^(reactions|hyperlink|styledTextSegments)$/.test(f))).map((o) => String(o.id))) : null;
  const on = (n: Noted): boolean => (linked ? some(n.annotations) || (linked.size > 0 && linked.has(String(n.id)) && marked(n)) : marked(n)) || (dev.size > 0 && dev.has(String(n.id)));
  return [...(on(root) ? [root] : []), ...(alone ? [] : (root.findAll?.((k) => on(k as Noted)) ?? []) as Noted[])];
};
/** Whether anybody put a note or link on `root` or a layer in it. */
export const carries = (root: SgNode, dev: DevLinks): boolean => holding(root, dev).length > 0;

/** The places in `text` where `words` are. */
const placesIn = (text: string, words: string): number[] => { const out: number[] = []; for (let i = text.indexOf(words); words && i >= 0; i = text.indexOf(words, i + 1)) out.push(i); return out; };
const linksOn = (n: Noted): TextLink[] => {
  if (n.type !== 'TEXT' || !n.hyperlink) return [];
  const text = String(n.characters ?? '');
  const runs = (n as unknown as { getStyledTextSegments(f: string[]): { start: number; end: number; hyperlink?: Target | null }[] }).getStyledTextSegments(['hyperlink']);
  return runs.flatMap(({ start, end, hyperlink: to }) => {
    if (!to) return [];
    const words = text.slice(start, end);
    return [{ to: { type: to.type, value: to.value }, words, whole: start === 0 && end === text.length, nth: Math.max(0, placesIn(text, words).indexOf(start)), line: n.getRangeTextDecoration?.(start, end) }];
  });
};
/** Everything a person put on `root`, layer by layer. `part`: what it was made from where it isn't an instance any more. */
export const readCarried = async (root: SgNode, shown: Shown, dev: DevLinks, alone: boolean, part?: SgNode): Promise<Carried[]> => {
  const hits = new Set(holding(root, dev, alone).map((n) => String(n.id)));
  if (!hits.size) return [];
  const main = root.type === 'INSTANCE' ? await root.getMainComponentAsync?.() as SgNode | null : null;
  const layers = alone ? [{ n: root, place: null, at: [] }] : layersIn(root);
  /** A layer's name in its part, which stands whatever a person calls it on the row. */
  const nameAt = (l: { n: SgNode; at: readonly number[] }): string => plain((main && down(main, l.at)) || l.n);
  return layers.filter((l) => hits.has(String(l.n.id))).map((l) => {
    const n = l.n as Noted, layer = l.at.length ? nameAt(l) : '';
    const own = (main ? down(main, l.at) : l.at.length ? part?.findOne?.((k) => plain(k as SgNode) === layer) : part) as Noted | null | undefined;
    const theirs = <T>(now: readonly T[] | undefined, its: readonly T[] | undefined): T[] => (Array.isArray(now) ? now : []).filter((x) => !(its ?? []).some((y) => same(x, y)));
    const linked = own ? linksOn(own) : [];
    // Where a row records no places, a layer is told by its name alone.
    const place = (x: { place: number | null }): number | null => (shown.slots ? x.place : null);
    return { shown, ...(l.place !== null && shown.slots ? { slot: shown.slots[l.place] ?? '' } : {}), layer, at: l.at,
      nth: layers.filter((x) => place(x) === place(l) && x.at.length && nameAt(x) === layer).indexOf(l),
      notes: theirs(n.annotations, own?.annotations).map(asWritten), moves: theirs(n.reactions, own?.reactions), links: linksOn(n).filter((x) => !linked.some((y) => same(x.to, y.to))), dev: [...dev.get(String(n.id)) ?? []] };
  }).filter((c) => c.notes.length || c.links.length || c.moves.length || c.dev.length);
};

/** The one of `drawn` that shows what `c` was on; undefined where none does. A strip is the same as one it shares a step with. */
export const sameRow = <T extends { readonly shown: Shown }>(drawn: readonly T[], c: { readonly shown: Shown; readonly slot?: string }): T | undefined => {
  const shares = (x: Shown): number => (x.slots ?? []).filter((s) => c.shown.slots?.includes(s)).length;
  const all = drawn.filter(({ shown: x }) => x.kind === c.shown.kind && x.id === c.shown.id && (c.slot === undefined || !x.slots || x.slots.includes(c.slot)) && (x.kind !== 'strip' || shares(x) > 0));
  return [...all].sort((a, b) => shares(b.shown) - shares(a.shown))[0];
};
/** The new layer that is the old one: by its name in the part, in the same place of the row. A hidden one is passed over. */
const layerFor = ({ shown, on }: Drawn, c: Carried): Noted | undefined => {
  if (!c.at.length) return on;
  const place = c.slot === undefined ? null : shown.slots?.indexOf(c.slot) ?? null;
  const there = layersIn(on).filter((l) => l.at.length && (!shown.slots || l.place === place));
  const shows = (l: { at: number[] }): boolean => l.at.every((_, i) => down(on, l.at.slice(0, i + 1))?.visible !== false);
  const named = there.filter((l) => plain(l.n) === c.layer), hit = named[c.nth];
  return (hit && shows(hit) ? hit : named.length ? named.find(shows) : undefined)?.n;
};

const short = (s: string): string => { const t = s.replace(/\s+/g, ' ').trim(); return t.length > 80 ? `${t.slice(0, 79)}…` : t; };
const words = (n: Note): string => { const t = short(n.labelMarkdown || n.label || ''); return t ? `The note “${t}”` : 'A note with no words'; };
const goesTo = (r: unknown): string => {
  const x = r as { action?: { type?: string; url?: string }; actions?: readonly { type?: string; url?: string }[] }, url = [...(x.actions ?? []), x.action].find((a) => a?.type === 'URL')?.url;
  return url ? `The prototype link to ${short(url)}` : 'A prototype link';
};
/** Each thing `c` holds, in words, where none of it could be kept. */
export const allOf = (c: Carried, why: string): NotKept[] => [...c.notes.map(words), ...c.links.map((l) => `The link to ${short(l.to.value)}`), ...c.moves.map(goesTo), ...c.dev.map((d) => `The Dev Mode link to ${short(d.url)}`)].map((what) => ({ what, row: c.shown.name, why }));
/** Why `c` couldn't go anywhere. `there`: its row is, and what it was on in the row isn't. */
export const goneWith = (c: Carried, there: boolean): string => (there ? 'what it was on is no longer in its row' : c.shown.kind === 'unknown' ? 'Prism3 can’t tell which row it was on' : /^(block|stage|head|heading)$/.test(c.shown.kind) ? 'its group is gone' : 'its row is gone');

/** Write everything `c` holds onto the new version of its row, but what is there already: two old copies of a row, which a run
 *  Figma stopped partway can leave, give their note once. `given`: the Dev Mode links
 *  this run has written, which Figma refuses a second time. Gives back what couldn't be kept. */
export const writeCarried = async (to: Drawn, c: Carried, given: Set<string>): Promise<NotKept[]> => {
  const n = layerFor(to, c), lost: NotKept[] = [];
  if (!n) return allOf(c, 'the part of the row it was on is gone');
  const REFUSED = 'Figma didn’t take it';
  /** Asked twice, so one refusal in passing loses nothing. */
  const put = async (f: () => unknown): Promise<boolean> => { for (let i = 0; i < 2; i++) try { await f(); return true; } catch { /* asked again, then named */ } return false; };
  const none = { ...c, notes: [], links: [], moves: [], dev: [] };
  const fresh = <T>(xs: readonly T[], now: readonly T[]): T[] => xs.filter((x) => !now.some((y) => same(x, y)));
  const noted = (n.annotations ?? []).map(asWritten), notes = fresh(c.notes, noted);
  if (notes.length && !await put(() => { n.annotations = [...noted, ...notes]; })) lost.push(...allOf({ ...none, notes }, REFUSED));
  const had = n.reactions ?? [], moves = fresh(c.moves, had);
  if (moves.length && !await put(() => n.setReactionsAsync!([...had, ...moves]))) lost.push(...allOf({ ...none, moves }, REFUSED));
  for (const d of c.dev) {
    const k = `${String(n.id)} ${d.url}`;
    if (given.has(k)) continue;
    if (await put(() => n.addDevResourceAsync!(d.url, d.name))) given.add(k); else lost.push(...allOf({ ...none, dev: [d] }, REFUSED));
  }
  for (const l of c.links) {
    const text = String(n.characters ?? ''), at = placesIn(text, l.words), start = l.whole ? 0 : at[l.nth] ?? at[0], end = l.whole ? text.length : (start ?? 0) + l.words.length;
    if (start === undefined || end <= start) { lost.push(...allOf({ ...none, links: [l] }, `“${short(l.words)}” is no longer in its row`)); continue; }
    if (!await put(() => n.setRangeHyperlink!(start, end, l.to))) { lost.push(...allOf({ ...none, links: [l] }, REFUSED)); continue; }
    // Its underline, which Figma's own link button adds beside the link.
    if (typeof l.line === 'string' && n.getRangeTextDecoration?.(start, end) !== l.line) await put(() => n.setRangeTextDecoration!(start, end, l.line));
  }
  return lost;
};
