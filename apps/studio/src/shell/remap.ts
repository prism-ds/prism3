/**
 * REMAP (#5563, owner decisions 2026-12-23): the rail's seventh area, plugin only, after Docs. It finds the values on a
 * page that aren't from this brand. This is its first part: the scope control, the scan with Stop, and the found list. The
 * match, the preview and Apply follow, and until they do the area is in development builds only (`REMAP_AREA`, `pages.ts`).
 *
 *   · Before a scan (R3 A): the scope control, with the page's frames beside it, or under it in a narrow window. Nothing is
 *     read until Scan is pressed.
 *   · A file that holds none of the brand's variables is told so, with the way to Updates. An empty file holds the area on
 *     the rail, as it holds every area but Start (`rail.ts`).
 *   · Found: what was read, what isn't on this brand by category, each with a tick, and what was left out. Its counts are
 *     `state/remap.ts`'s, and so is every word (DRAFT).
 *
 * THE PAGE KEEPS ITS PLACE for the session (R5 A): leaving mid-scan lets the scan go on, and coming back shows it, or what it
 * found. It writes nothing to the file.
 */
import { REMAP_COPY as C, foundIn, leftOutLine, readingLine, unreadLine, type FoundKey, type Include, type LayerScan } from '../state/remap';
import { SCOPE_COPY, SCOPE_READS, type Scope, type ScopeRead } from '../state/scan-scope';
import { checkRow, infoTip } from '../ui/lever-kit';
import { glyph, h, hook, type P3Class } from './dom';
import { scopeControl, type ScopeLend } from './scan-scope';

export type RemapLend = {
  /** Whether the open file holds this brand's variables: `null` until the host has said. */
  readonly themed: () => boolean | null;
  readonly scan: (scope: ScopeRead) => void;
  readonly stopScan: () => void;
  readonly scope: ScopeLend;
  readonly openUpdates: () => void;
};

type At = { pages: number; page: number; layers: number };
/** What was asked: the choice, and the name to call it by. */
type Asked = { readonly scope: Scope; readonly name: string };
type State =
  | { readonly phase: 'choose' }
  | { readonly phase: 'scanning'; readonly asked: Asked; readonly at: At | null }
  | { readonly phase: 'found'; readonly asked: Asked; readonly scan: LayerScan; readonly own: ReadonlySet<string>; readonly include: Include; readonly off: ReadonlySet<FoundKey> }
  | { readonly phase: 'error'; readonly asked: Asked; readonly message: string };
let state: State = { phase: 'choose' };
let draw: (() => void) | null = null;
/** The scope line of the page on screen, told of a reading in place, so Stop is never replaced under the pointer. */
let say: ((line: string) => void) | null = null;
const set = (next: State): void => { state = next; draw?.(); };

/** `main.ts` hands over each message of the scan. */
export const remapHostMessage = (m: ({ kind: 'layer-scan-progress' } & At) | { kind: 'layer-scan-result'; scan: LayerScan; own: readonly string[] } | { kind: 'layer-scan-error'; message: string }): void => {
  if (state.phase !== 'scanning') return;
  const { asked } = state;
  if (m.kind === 'layer-scan-progress') { state = { phase: 'scanning', asked, at: m }; say?.(readingLine(asked.scope, m)); }
  else if (m.kind === 'layer-scan-error') set({ phase: 'error', asked, message: m.message });
  // Stopped before it had read a layer: there is nothing to list, so the page is where it was.
  else if (m.scan.partial && !m.scan.coverage.layers) set({ phase: 'choose' });
  else set({ phase: 'found', asked, scan: m.scan, own: new Set(m.own), include: { hidden: false, locked: false }, off: new Set() });
};
/** Under this height, in px, the line that says what Remap does gives its room to the page (S3 A). */
const SHORT = 520;
let themedNow: boolean | null = null;
let readThemed: (() => boolean | null) | null = null;
/** Whether the file holds the brand may have changed: the page is drawn again only when it did. */
export const remapThemed = (): void => { if (readThemed && readThemed() !== themedNow) draw?.(); };

const btn = (role: string, label: string, cls: P3Class = 'p3-btn'): HTMLButtonElement => { const b = hook(h('button', cls, label), role); b.type = 'button'; return b; };
const box = (cls: P3Class, kids: (Node | null)[]): HTMLElement => { const d = h('div', cls); d.append(...kids.filter((k): k is Node => !!k)); return d; };

export const mountRemap = (into: HTMLElement, lend: RemapLend, cl: (() => void)[]): void => {
  const page = hook(h('div', 'p3-docs p3-remap'), 'remap-page');
  into.append(page);
  const start = (asked: Asked): void => { set({ phase: 'scanning', asked, at: null }); lend.scan(SCOPE_READS[asked.scope]); };
  const control = scopeControl(lend.scope, 'remap-scan', (_, scope, name) => start({ scope, name }));
  readThemed = lend.themed;
  const short = matchMedia(`(max-height: ${SHORT - 0.02}px)`);
  const says = (): void => { page.dataset.says = state.phase === 'choose' && !short.matches ? 'line' : 'tip'; };
  short.addEventListener('change', says);

  const head = (asked: Asked | null, change: boolean): HTMLElement => {
    const name = asked ? hook(h('span', 'p3-remap-what'), 'remap-what') : null;
    name?.append(glyph(asked!.scope === 'file' ? 'layers' : 'frame'), h('span', 'p3-scope-fname', asked!.name));
    const to = change ? btn('remap-change', C.change, 'p3-btn p3-btn-ghost') : null;
    if (to) to.onclick = () => set({ phase: 'choose' });
    const title = hook(h('h1', 'p3-docs-cardtitle', C.title), 'remap-title');
    title.tabIndex = -1;
    const tip = infoTip('p3-remap-tip', C.title, C.about);
    tip.button.classList.add('p3-remap-info');
    return box('p3-remap-head', [box('p3-remap-title', [title, tip.button, tip.tip]), name || to ? box('p3-remap-at', [name, to]) : null]);
  };
  /** What Remap does (S3 A): a line under the title until a scan. After one, and in a window under 520px tall, an ⓘ beside
   *  the title instead; `chrome.css` draws the one `data-says` names. */
  const about = (): HTMLElement => hook(h('p', 'p3-review-hint p3-remap-about', C.about), 'remap-about');

  const choose = (): Node[] => {
    if (themedNow === null) return [h('p', 'p3-review-line', C.reading)];
    if (!themedNow) {
      const open = btn('remap-open-updates', C.openUpdates, 'p3-btn p3-btn-primary');
      open.onclick = () => lend.openUpdates();
      const card = hook(h('section', 'p3-docs-card'), 'remap-no-theme');
      card.append(h('h2', 'p3-review-sectitle', C.noTheme), h('p', 'p3-review-hint', C.noThemeWhy), open);
      return [card];
    }
    const what = h('section', 'p3-docs-card');
    what.append(h('h2', 'p3-review-sectitle', C.choose), control.choices);
    const list = h('section', 'p3-docs-card');
    const title = h('h2', 'p3-review-sectitle', `${SCOPE_COPY.frames} `);
    title.append(control.count);
    list.append(title, h('p', 'p3-review-hint', SCOPE_COPY.framesHint), control.frames);
    return [box('p3-remap-choose', [what, list])];
  };

  const scanning = (s: Extract<State, { phase: 'scanning' }>): Node[] => {
    const line = hook(h('p', 'p3-review-sectitle', readingLine(s.asked.scope, s.at)), 'remap-reading');
    line.setAttribute('role', 'status');
    say = (t) => { line.textContent = t; };
    const stop = btn('remap-stop', SCOPE_COPY.stop);
    stop.onclick = () => { if (stop.getAttribute('aria-disabled') === 'true') return; stop.setAttribute('aria-disabled', 'true'); stop.textContent = SCOPE_COPY.stopping; lend.stopScan(); };
    return [box('p3-docs-card', [line, box('p3-docs-cardrow', [h('p', 'p3-review-hint', SCOPE_COPY.unchanged), stop])])];
  };

  const found = (s: Extract<State, { phase: 'found' }>): Node[] => {
    const f = foundIn(s.scan, s.own, s.include, s.off);
    const line = (role: string, text: string | null, cls: P3Class = 'p3-review-hint'): HTMLElement | null => (text ? hook(h('p', cls, text), role) : null);
    const card = hook(h('section', 'p3-docs-card p3-remap-found'), 'remap-found');
    card.append(h('h2', 'p3-review-sectitle', C.found));
    const tiles = h('div', 'p3-review-tiles');
    const picked = f.groups.filter((g) => !s.off.has(g.key));
    for (const [role, label, n] of [['other', C.other, picked.reduce((t, g) => t + g.values, 0)], ['own', C.own, f.own], ['libraries', C.libraries, f.libraries]] as const) {
      const t = hook(h('div', 'p3-review-tile'), `remap-tile-${role}`);
      t.append(h('span', 'p3-review-tilen', n.toLocaleString('en-US')), h('span', 'p3-review-hint', label));
      tiles.append(t);
    }
    const bar = hook(h('div', 'p3-review-bar'), 'remap-bar');
    bar.setAttribute('role', 'img');
    bar.setAttribute('aria-label', C.bar);
    const rows = h('div', 'p3-remap-rows');
    f.groups.forEach((g, i) => {
      const seg = h('span', 'p3-review-seg');
      seg.style.flexGrow = String(g.uses);
      seg.dataset.tone = String(i);
      bar.append(seg);
      const row = checkRow(`p3-remap-${g.key}`, `remap-group-${g.key}`, C.group[g.key], (on) => {
        const off = new Set(s.off);
        if (on) off.delete(g.key); else off.add(g.key);
        set({ ...s, off });
      });
      row.set(!s.off.has(g.key), C.meta(g));
      rows.append(row.el);
    });
    const ticks = h('div', 'p3-remap-rows');
    for (const mark of ['hidden', 'locked'] as const) {
      if (!f.left[mark]) continue;
      const row = checkRow(`p3-remap-${mark}`, `remap-include-${mark}`, C[mark], (on) => set({ ...s, include: { ...s.include, [mark]: on } }));
      row.set(s.include[mark], C.layers(f.left[mark]));
      ticks.append(row.el);
    }
    const nothing = !f.groups.length;
    card.append(...[
      s.scan.partial ? line('remap-partial', C.partial, 'p3-review-line') : null, line('remap-read', C.read(f)),
      nothing ? line('remap-none', f.own ? C.none : C.empty, 'p3-review-line') : null,
      nothing ? null : tiles, nothing ? null : bar, nothing ? null : line('remap-layers', C.toMatch(f)), nothing ? null : rows, nothing ? null : line('remap-use', C.use),
      line('remap-left', leftOutLine(f)), ticks.childElementCount ? ticks : null, line('remap-unread', unreadLine(s.scan)),
    ].filter((k): k is HTMLElement => !!k));
    const again = btn('remap-again', C.again);
    again.onclick = () => start(s.asked);
    return [card, box('p3-review-actions', [again])];
  };

  const failed = (s: Extract<State, { phase: 'error' }>): Node[] => {
    const line = hook(h('p', 'p3-review-line', C.failed(s.message)), 'remap-error');
    line.setAttribute('role', 'alert');
    const again = btn('remap-again', C.again);
    again.onclick = () => start(s.asked);
    return [box('p3-docs-card', [line, box('p3-review-actions', [again])])];
  };

  draw = () => {
    themedNow = lend.themed();
    say = null;
    const s = state;
    // A tick redraws the list it is in, and focus stays on it. A new step takes focus from the control that led to it: Scan
    // hands it to Stop, and what the scan ends in takes it at the title.
    const held = page.contains(document.activeElement);
    const role = held ? document.activeElement?.getAttribute('data-p3') : null;
    page.dataset.phase = s.phase;
    says();
    page.replaceChildren(head(s.phase === 'choose' ? null : s.asked, s.phase === 'found' || s.phase === 'error'), about(),
      ...(s.phase === 'choose' ? choose() : s.phase === 'scanning' ? scanning(s) : s.phase === 'found' ? found(s) : failed(s)));
    if (role) page.querySelector<HTMLElement>(`[data-p3="${role}"]`)?.focus({ preventScroll: true });
    if (held && !page.contains(document.activeElement)) page.querySelector<HTMLElement>(`[data-p3="${s.phase === 'scanning' ? 'remap-stop' : 'remap-title'}"]`)?.focus();
  };
  cl.push(() => { draw = null; say = null; readThemed = null; short.removeEventListener('change', says); control.destroy(); });
  draw();
};
