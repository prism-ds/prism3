/**
 * WHAT A SCAN COULD READ RIGHT NOW (#5563): the facts the panel's scope control shows. The page's name and its frames,
 * what is selected, and how many pages the file has. While the control is on screen it is told again as the selection
 * moves; nothing listens otherwise.
 *
 * NOT A SCAN. It reads names, types and sizes of the page's own top-level layers and of the selected ones, and goes
 * inside none of them, so opening the control never costs what a scan does and says nothing about a frame's contents.
 * It loads no page: the current one always is. It writes nothing.
 *
 * `selectionchange` alone is enough: Figma sends one with every page change too (plugin typings, `currentpagechange`).
 * Moves are taken together, `SETTLE_MS` after the first, and the same facts are not posted twice.
 */
export type ScopeFrame = { id: string; name: string; width: number; height: number };
export type ScanScope = {
  /** How many pages the file has. */
  pages: number;
  /** The current page's name. */
  page: string;
  /** Its top-level frames, the first `FRAMES_MAX` of them, and how many there are in all. */
  frames: ScopeFrame[];
  frameCount: number;
  /** How many layers are selected, whether every one is a frame, the first one's name, and the ids that are in `frames`. */
  selection: { count: number; frames: boolean; first: string | null; ids: string[] };
};
/** The most frames listed. A longer page says how many more it holds; any of them can be selected on the canvas. */
export const FRAMES_MAX = 200;
export const SETTLE_MS = 80;

type Layer = { readonly id: string; readonly type: string; readonly name: string; readonly width?: number; readonly height?: number };
export type ScopeHost = {
  root: { children: readonly unknown[] };
  currentPage: { readonly name: string; readonly children: readonly Layer[]; readonly selection: readonly Layer[] };
  on(type: 'selectionchange', fn: () => void): void;
  off(type: 'selectionchange', fn: () => void): void;
};

const FRAMES: ReadonlySet<string> = new Set(['FRAME', 'SECTION', 'COMPONENT', 'COMPONENT_SET', 'INSTANCE']);

export const readScope = (host: ScopeHost): ScanScope => {
  const page = host.currentPage;
  const frames = page.children.filter((n) => FRAMES.has(n.type));
  const listed = frames.slice(0, FRAMES_MAX);
  const inList = new Set(listed.map((n) => n.id));
  const sel = page.selection;
  return {
    pages: host.root.children.length, page: page.name, frameCount: frames.length,
    frames: listed.map((n) => ({ id: n.id, name: n.name, width: Math.round(n.width ?? 0), height: Math.round(n.height ?? 0) })),
    selection: { count: sel.length, frames: sel.length > 0 && sel.every((n) => FRAMES.has(n.type)), first: sel[0]?.name ?? null, ids: sel.map((n) => n.id).filter((id) => inList.has(id)) },
  };
};

export type SelectionWatch = { set: (on: boolean) => void; again: () => void };
/** The watch: `set(true)` posts what `read` gives and follows the selection, `set(false)` stops. `again` posts it afresh. A read
 *  that waits is passed over once a later one has started, so the last selection is always the one posted. */
export const selectionWatch = <T>(host: () => Pick<ScopeHost, 'on' | 'off'>, read: () => T | Promise<T>, post: (facts: T) => void): SelectionWatch => {
  let on = false;
  let due: ReturnType<typeof setTimeout> | null = null;
  let last = '', reads = 0;
  const send = (): void => {
    due = null;
    if (!on) return;
    const at = ++reads;
    const put = (facts: T): void => {
      const text = JSON.stringify(facts);
      if (on && at === reads && text !== last) { last = text; post(facts); }
    };
    // A layer gone mid-read: the next move reads again.
    try { const facts = read(); if (facts instanceof Promise) facts.then(put).catch(() => undefined); else put(facts); } catch { /* as above */ }
  };
  const moved = (): void => { due ??= setTimeout(send, SETTLE_MS); };
  const again = (): void => { last = ''; send(); };
  return {
    again,
    set: (want) => {
      if (want !== on) { on = want; if (want) host().on('selectionchange', moved); else host().off('selectionchange', moved); }
      if (want) again();
      else if (due !== null) { clearTimeout(due); due = null; }
    },
  };
};
/** The scope control's. */
export const scopeWatch = (host: () => ScopeHost, post: (scope: ScanScope) => void): SelectionWatch => selectionWatch(host, () => readScope(host()), post);
