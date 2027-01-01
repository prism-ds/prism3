/**
 * THE PLACES ON THE USAGE SHEETS FOR A BRAND'S OWN WORDS (#7135, Q7135.5 A): About, When to use and When not to use on Overview,
 * and a section for the brand's own examples on Guidance. An agent or a person writes in one, and its words stand in for the
 * definition's from then on, one place at a time. How to find and fill them: `docs/50-brand-words-on-docs-sheets.md`.
 *
 * A PLACE IS A MARKED FRAME, like the ones people write in on a specs sheet (`component-sheet.ts`). It keeps which place it is, how it
 * was drawn, and the definition's words it was drawn with. The sheet's own print reads a place as a frame with a name and nothing in
 * it (`apart`), so writing in one is no edit of the sheet, and taking one away, or adding one, is.
 *
 * A DRAW MOVES each place somebody wrote in to the new sheet as it is (`usage-draw.ts`), and only then removes the old sheet.
 */
import type { PNode } from './doc-panel';

const NS = 'prism3';
/** On a place: which one it is. */
export const WORDS_KEY = 'brandWords';
/** On a place: it as drawn, so a later draw can tell whether anybody wrote in it. */
export const WORDS_PRINT = 'brandWordsPrint';
/** On a place: the definition's words for it, for whoever writes over them, and to tell when they change. */
export const WORDS_OURS = 'brandWordsOurs';
/** On a place: its heading as drawn, so words typed over it are somebody's. */
const WORDS_HEAD = 'brandWordsHeading';
/** Never change one: a file holds them. */
export type PlaceId = 'about' | 'use' | 'avoid' | 'examples';

const data = (n: PNode, k: string): string => n.getSharedPluginData?.(NS, k) ?? '';
export const placeOf = (n: PNode): string => data(n, WORDS_KEY);
export const oursIn = (n: PNode): string => data(n, WORDS_OURS);
export const setOurs = (n: PNode, words: string): void => n.setSharedPluginData?.(NS, WORDS_OURS, words);
export const markPlace = (n: PNode, id: PlaceId, ours: string, heading: string): void => { n.setSharedPluginData?.(NS, WORDS_KEY, id); n.setSharedPluginData?.(NS, WORDS_HEAD, heading); setOurs(n, ours); };

/** A place is this far down at most: the sheets, a sheet, its body, a column, the place. Nothing deeper is asked. */
const DEPTH = 4;
const frames = (n: PNode, depth: number): readonly PNode[] => (depth > DEPTH ? [] : (n.children ?? []).filter((c) => c.type === 'FRAME'));
/** The places on a component's usage sheets, in order. */
export const placesOn = (n: PNode, depth = 1): PNode[] => frames(n, depth).flatMap((c) => (placeOf(c) ? [c] : placesOn(c, depth + 1)));
/** The sheets with each place read as empty: what the sheets' own print is taken from. */
export const apart = (n: PNode, depth = 1): PNode => {
  if (depth > DEPTH) return n;
  // The proxy's target is a plain object, as `printView`'s is.
  return new Proxy({}, { get: (_, k) => {
    if (k === 'children') return n.children?.map((c) => {
      const id = c.type === 'FRAME' ? placeOf(c) : '';
      return id ? { id: c.id, type: 'FRAME', name: `place ${id}`, children: [], getSharedPluginData: () => '' } as PNode : c.type === 'FRAME' ? apart(c, depth + 1) : c;
    });
    const v = Reflect.get(n, k, n) as unknown;
    return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(n) : v;
  } }) as PNode;
};
/** A picture or a video laid on a layer. */
const pictured = (n: PNode): boolean => { const f = (n as { fills?: unknown }).fills; return Array.isArray(f) && f.some((x: { type?: string }) => x.type === 'IMAGE' || x.type === 'VIDEO'); };
/** What a person can attach to a layer, as the sheets' own check reads it (`MARKS` in `doc-panel.ts`). One the part itself has counts too:
 *  the safe direction. */
const MARKS = ['annotations', 'exportSettings', 'devStatus', 'locked', 'isMask', 'reactions'] as const;
const marked = (n: PNode): boolean => MARKS.some((k) => { const v = (n as unknown as Record<string, unknown>)[k]; return Array.isArray(v) ? v.length > 0 : !!v; });
/**
 * Whether a place holds nothing to keep, so that the next draw may put the definition's words back. Only two things are: a place with no
 * layers, and our own text part with nothing under its heading and nobody's words in it. Neither may have a note, a ready-for-dev mark or an export setting on it. Whatever else is there is somebody's, known or not:
 * a draw takes an empty place away with its sheet, so a wrong yes here loses what they made.
 */
export const isBlank = (place: PNode): boolean => {
  const kids = place.children ?? [];
  if (pictured(place) || marked(place)) return false;
  if (!kids.length) return true;
  if (placeOf(place) === 'examples' || kids.length !== 1) return false;
  const under = (n: PNode): PNode[] => [n, ...(n.children ?? []).flatMap(under)], all = under(kids[0]), texts = all.filter((n) => n.type === 'TEXT');
  const bare = (name: string, or = ''): boolean => texts.some((n) => n.name === name && [or, ''].includes(String(n.characters).trim()));
  return texts.length === 2 && bare('Title', data(place, WORDS_HEAD)) && bare('Description')
    && all.every((n) => !pictured(n) && !marked(n) && (n.type === 'TEXT' || n.type === 'FRAME' || n === kids[0] && n.type === 'INSTANCE'));
};
