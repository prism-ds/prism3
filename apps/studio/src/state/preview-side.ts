/**
 * Which side a Color or Type preview shows (#5484; owner decisions Q-CT11 A and Q-CT12 A): the brand in use, Sample, or the
 * full list. A page opens on the sample until the person chooses the list there, and the choice is kept per page, on this
 * computer, never in the brand: the web keeps it in `localStorage` and the plugin in `figma.clientStorage`, through its main
 * thread, as the theme choice is (`shell/theme.ts`). DOM-free, so Node can run it.
 */
import type { LocalStore } from '../persist-local';

/** Storage key: the pages that show the full list, as JSON. */
export const SIDES_KEY = 'prism3:previewLists';
let lists = new Set<string>();
let keep: (pages: readonly string[]) => void = () => {};
const watchers = new Set<() => void>();

/** Whether `page` shows its full list. */
export const showsList = (page: string): boolean => lists.has(page);
/** Take a kept choice. Anything but a list of names reads as none kept. */
export const restoreSides = (v: unknown): void => {
  lists = new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  for (const f of watchers) f();
};
/** Choose a side for `page`, and keep it. */
export const chooseSide = (page: string, list: boolean): void => {
  if (list) lists.add(page); else lists.delete(page);
  keep([...lists]);
  for (const f of watchers) f();
};
export const onSideChange = (f: () => void): (() => void) => { watchers.add(f); return () => watchers.delete(f); };
/** How a host keeps the choice. Until it is called, a choice lasts for the session. */
export const keepSides = (f: (pages: readonly string[]) => void): void => { keep = f; };
/** The web: read the kept choice, then keep each new one. A store that throws or is blocked keeps none. */
export const initSides = (store: LocalStore | null): void => {
  if (!store) return;
  try { restoreSides(JSON.parse(store.getItem(SIDES_KEY) ?? '[]')); } catch { /* nothing kept */ }
  keepSides((pages) => { try { store.setItem(SIDES_KEY, JSON.stringify(pages)); } catch { /* this session only */ } });
};
