/**
 * DOM helpers for the new shell (UI redesign S1.2). The legacy `el()` and `hook()` live in `main.ts`,
 * which the shell must not import: `main.ts` imports the shell, and the shell talks to the rest of the
 * app through the store's setters and topics only (plan §3.10).
 *
 * The class-scope law (#770) still holds here, more strictly: every class the shell mints is in the
 * `p3-` scope, and `h()` refuses anything else at runtime, so a shell element can never pick up a rule
 * written for a legacy surface. State is carried by ARIA attributes (`aria-selected`, `aria-checked`,
 * `aria-expanded`, `aria-pressed`), never by a shared state class.
 */

import { TABLER, type TablerIcon } from './icons/tabler';
import { TILE_DASH, TILE_FAINT, type TileGlyph } from '@prism3/engine';

/** A class list in the shell's scope. The type catches a literal that does not start `p3-`; `h()`
 *  checks every token at runtime. */
export type P3Class = `p3-${string}`;

const checkP3 = (cls: string): string => {
  const off = cls.split(/\s+/).filter((t) => t && !t.startsWith('p3-'));
  if (off.length) throw new Error(`apps/studio shell: class list "${cls}" has ${off.map((t) => `'${t}'`).join(', ')} outside the p3- scope`);
  return cls;
};

/** An element, with optional `p3-` classes and text. */
export const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: P3Class, text?: string): HTMLElementTagNameMap[K] => {
  const n = document.createElement(tag);
  if (cls) n.className = checkP3(cls);
  if (text !== undefined) n.textContent = text;
  return n;
};

/** A stable test hook, `data-p3="<role>"`, the same contract as `main.ts`'s `hook()`: the browser suites
 *  locate elements by it, no style rule keys on it, and it does not change across a redesign. */
export const hook = <E extends Element>(n: E, role: string): E => { n.setAttribute('data-p3', role); return n; };

/**
 * #3150, the chrome's motion: a mark that lasts until the next frame. A toggle that opens its content (a fold-out, Expand)
 * or a host answer that lands rows in a dialog calls `armEnter(key)`; every redraw before the next frame passes what it
 * draws for that key through `enterMark`, which marks it `data-enter="true"`, and `chrome.css` fades it in once. A redraw
 * after that frame (an edit, a run's progress, a page change) draws it unmarked, so nothing replays. A frame, not one
 * redraw, because a change often repaints twice in one task.
 */
const armed = new Set<string>();
export const armEnter = (key: string): void => { armed.add(key); requestAnimationFrame(() => { armed.delete(key); }); };
export const enterMark = <E extends HTMLElement>(el: E, key: string): E => {
  if (armed.has(key)) el.dataset.enter = 'true'; else delete el.dataset.enter;
  return el;
};
/** Whether `key` was armed this frame. */
export const entering = (key: string): boolean => armed.has(key);

/** #3207, THE EXIT OF A SURFACE THE SHELL REMOVES (a menu, a dialog's scrim, the bar row's unread dot). CSS cannot animate
 *  a node once it is out of the DOM, so the removal is deferred: the node is marked `data-leaving`, which the stylesheet
 *  gives its exit (`motion-fast`, the exit curve; under reduced motion a 100ms fade, Q3150.3 A), and it is removed once
 *  the exit's own animations finish. While it leaves it is `inert`, so nothing in it holds or takes focus or a click, and
 *  every reader of "is it open" reads it as closed (`isLeaving`). With no exit running (the motion durations at 0s, or a
 *  node that is not drawn) it is removed at once, as before. Called again on a leaving node, it does nothing; `unleave`
 *  takes the mark back, and an exit already under way then removes nothing. */
const leaves = new WeakMap<HTMLElement, number>();
let leaveSeq = 0;
export const isLeaving = (n: Element | null | undefined): boolean => !!n && !!n.closest('[data-leaving="true"]');
export const leave = (node: HTMLElement): void => {
  if (!node.isConnected || node.dataset.leaving === 'true') return;
  node.dataset.leaving = 'true';
  node.inert = true;
  const id = ++leaveSeq;
  leaves.set(node, id);
  const moving = typeof node.getAnimations === 'function'
    ? node.getAnimations({ subtree: true }).filter((a) => a.playState === 'running' && Number.isFinite(a.effect?.getComputedTiming().endTime ?? Infinity))
    : [];
  const gone = (): void => { if (leaves.get(node) === id && node.dataset.leaving === 'true') node.remove(); };
  if (!moving.length) { gone(); return; }
  void Promise.all(moving.map((a) => a.finished.catch(() => undefined))).then(gone);
};
export const unleave = (node: HTMLElement): void => {
  if (node.dataset.leaving !== 'true') return;
  leaves.delete(node);
  delete node.dataset.leaving;
  node.inert = false;
};

/** THE CHROME'S ONE SWITCH (SG5 A, #2183; concept v6's track and knob): a button with `role="switch"` holding a track
 *  and a knob, named by `label`. Its state is `aria-checked` alone, with no state words (the owner, 2026-10-08), and its
 *  focus ring is its own outline (FR1 A). Disabled, it draws Prism3's own disabled switch roles (#2237, `chrome.css`).
 *  Every chrome switch is made here: the levers' (`switchButton`) and Build style guides'. */
export const switchEl = (role: string, label: string, onToggle: (on: boolean) => void): { el: HTMLButtonElement; set: (on: boolean) => void } => {
  const el = hook(h('button', 'p3-switch'), role);
  el.type = 'button';
  el.setAttribute('role', 'switch');
  el.setAttribute('aria-label', label);
  const track = h('span', 'p3-switch-track');
  track.setAttribute('aria-hidden', 'true');
  track.append(h('span', 'p3-switch-knob'));
  el.append(track);
  el.onclick = () => onToggle(el.getAttribute('aria-checked') !== 'true');
  return { el, set: (on) => el.setAttribute('aria-checked', String(on)) };
};

/**
 * Chrome glyphs (#3083, Q813 A): each chrome name draws one Tabler outline icon, vendored as path data in
 * `icons/tabler.ts`, never a hand-drawn path. The names are the chrome's own, so a control and its tests say what
 * it means (`chev`, `warn`) and the icon behind it can change in one place. Each maps to the nearest Tabler icon;
 * Minimize's `collapse` and the strip's `restore` are one diagonal's arrows turned inward and outward, an exact
 * mirror (#2909 rail polish, the owner, 2026-10-26).
 */
const GLYPHS = {
  chev: 'chevron-down',
  chevl: 'chevron-left',
  chevr: 'chevron-right',
  check: 'check',
  dash: 'minus',
  x: 'x',
  plus: 'plus',
  // #5447 (owner decision, 2026-12-15): the rail's Start tile, a plus in a dashed square.
  newSection: 'new-section',
  // #4808 (owner decision, 2026-12-03): the bar's Reset to last save draws Tabler's Restore.
  reset: 'restore',
  // #5866 (owner decision, 2026-12-22): Undo reset, in Reset's place, in a small window.
  undo: 'arrow-back-up',
  // #3553 Q-UI8 A: the actions that drew "↑" and "↓" as text (Import, Upload, Brand brief, Download) draw Tabler's.
  upload: 'upload',
  download: 'download',
  search: 'search',
  info: 'info-circle',
  warn: 'alert-triangle',
  error: 'alert-circle',
  help: 'help',
  // Appearance draws the current choice's glyph (Q2995.3 B): Match Figma, light, dark.
  system: 'device-desktop',
  sun: 'sun',
  moon: 'moon',
  layers: 'stack-2',
  pulse: 'activity',
  agent: 'robot-face',
  // Surfaces & fills' icon pairing button (S4f, QA-B12): locked while icons follow their text, unlocked while set on their own.
  // Q5484.7 A: the Settings and Preview switch, where its words don't fit.
  sliders: 'adjustments-horizontal',
  eye: 'eye',
  lock: 'lock',
  unlock: 'lock-open',
  restore: 'arrows-diagonal',
  collapse: 'arrows-diagonal-minimize-2',
  // The plugin rail (Q2909.14 A, Q2909.19 A): Theme, Components, Documentation, Export; the Agent link. Theme draws
  // Tabler's color swatch since #3164 (the owner, 2026-10-30), three circles before.
  swatches: 'color-swatch',
  diamonds: 'components',
  page: 'file-text',
  send: 'upload',
  link: 'link',
  // #3524 (DRAFT, the owner's call): Report a problem, on the web rail beside Help and, since 2026-11-17, at the end of
  // the plugin's Activity drawer.
  report: 'message-report',
  // #4992 S1 (DRAFT, the owner's call): the top bar's Updates button, and its drawer's collapse control.
  updates: 'refresh',
  sidebar: 'layout-sidebar-right-collapse',
  // #4992 S3 (owner-approved 2026-12-07): the run's right rail, its Expand (the collapse control's mirror) and its Stop.
  expand: 'layout-sidebar-right-expand',
  stop: 'player-stop',
  // #5095 S2 (the word "More" and this glyph approved by the owner, 2026-12-08): the rail's More tile, which holds
  // the foot's Help, Report a problem and Appearance when the rail is folded.
  more: 'dots',
  // #5198 slice 2 (the q4-theme-slide board, approved as drawn 2026-12-09): the Theme slide-over's row tiles, a color
  // collection or value, a number collection or value, and text styles.
  palette: 'palette',
  hash: 'hash',
  letter: 'letter-t',
  // #5563 (owner decisions, 2026-12-23): a frame in the scope control's list.
  frame: 'frame',
  // Q-FR2 A (the owner, 2026-12-24): Start's quiet list, a design.md to upload and a brand with nothing in it yet. DRAFT.
  fileUp: 'file-upload',
  empty: 'circle',
  // #5563 R2 A: the rail's Remap tile, two squares trading places.
  remap: 'replace',
} as const satisfies Record<string, TablerIcon>;
export type Glyph = keyof typeof GLYPHS;
/** Whether `name` is a glyph the chrome draws (#5198 slice 5: a kept receipt row names its stand-in by a string the file
 *  holds, and `glyph` draws only a name it knows). */
export const isGlyph = (name: string): name is Glyph => Object.prototype.hasOwnProperty.call(GLYPHS, name);

const SVG_NS = 'http://www.w3.org/2000/svg';
/** A decorative glyph, hidden from assistive technology: the control it sits in carries the name. Drawn on
 *  Tabler's 24-unit grid with a 1.5 stroke in `currentColor`, round caps and joins, at the size `chrome.css`
 *  gives `.p3-ico`. */
export const glyph = (name: Glyph): SVGSVGElement => {
  const svg = drawn(TABLER[GLYPHS[name]]);
  // Its name, so a test can say which glyph a control draws (#2995: the rail's icons, read against Q2909.19 A),
  // and the Tabler icon it draws (#3083).
  svg.dataset.glyph = name;
  svg.dataset.icon = GLYPHS[name];
  return svg;
};
/** The mark on the one choice picked among several (#5484, Q-CT13 and Q-CT14 A): a filled check in the rail's blue, beside a
 *  blue edge. A checkbox, a switch and a slider keep theirs in ink. */
export const pickedMark = (): SVGSVGElement => { const g = glyph('check'); g.classList.add('p3-picked'); return g; };
/** A select with Studio's caret. Without it, `.p3-select` reads as a text field. */
export const caret = (sel: HTMLSelectElement): HTMLElement => { const w = document.createElement('span'); w.className = 'p3-selwrap'; w.append(sel, glyph('chev')); return w; };
/** A solid icon, one filled path: a message's level (`message-cards.ts`). Named for assistive technology by `name`, or
 *  decorative on null. */
export const solidGlyph = (d: string, name: string | null): SVGSVGElement => {
  const svg = drawn([d]);
  svg.setAttribute('fill', 'currentColor');
  svg.setAttribute('stroke', 'none');
  if (name !== null) { svg.removeAttribute('aria-hidden'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', name); }
  return svg;
};
/**
 * A STATE'S MARK IN A MESSAGE (#5827, owner decision 2026-12-22): in the panel a warning, a success or a failure shows the
 * drawn icon, never the text character. The plugin writes `⚠`, `✓` and `✗` into its messages, and they stay in the data:
 * `kindOf` reads a leading `⚠`, and Figma's notices, the console, an agent's reply, copied text and the canvas can draw no
 * icon. So every surface that shows a host message draws it through `marked`, or `unmarked` where only a string fits.
 *
 * `said` is the state the heading above already draws: a mark of that state is dropped, so nothing shows or is announced
 * twice. An icon is named for assistive technology only where the words beside it don't say the state (`nameMark`).
 */
export type MarkKind = 'ok' | 'warn' | 'bad';
const MARKS: Readonly<Record<string, MarkKind>> = { '✓': 'ok', '⚠': 'warn', '✗': 'bad' };
const MARK_GLYPH = { ok: 'check', warn: 'warn', bad: 'error' } as const satisfies Record<MarkKind, Glyph>;
/** Names `mark` for assistive technology when it is a warning or a failure that `words` don't say; else it stays hidden. */
export const nameMark = (mark: Element, kind: MarkKind, words: string): void => {
  if (kind === 'ok' || /fail|problem|warning/i.test(words)) return;
  mark.removeAttribute('aria-hidden');
  mark.setAttribute('role', 'img');
  mark.setAttribute('aria-label', kind === 'warn' ? 'Warning' : 'Failed');
};
export const marked = (text: string, said?: MarkKind): (Node | string)[] =>
  text.split(/([✓⚠✗])/u).flatMap((part, i, all): (Node | string)[] => {
    const kind = MARKS[part];
    if (!kind) return [i && MARKS[all[i - 1]] === said ? part.trimStart() : part].filter(Boolean);
    if (kind === said) return [];
    const svg = glyph(MARK_GLYPH[kind]);
    svg.classList.add('p3-mark');
    svg.dataset.kind = kind;
    nameMark(svg, kind, text);
    return [svg];
  });
export const unmarked = (text: string): string => text.replace(/[✓⚠✗]\s*/gu, '').trim();
/**
 * The plugin window's resize grip (#4879, the owner's Q2, 2026-12-03: "the conventional diagonal-lines resize grip"): two
 * diagonal lines in the corner, the long one and a short one nearer the corner. Tabler has no such icon (its `resize` is a
 * cropped square, its `grip-*` are dots), so this is the one chrome glyph that is not a vendored Tabler icon. It is drawn as
 * `glyph()` draws every other one: the 24 grid, the 1.5 stroke in `currentColor`, round caps and joins, decorative.
 */
const GRIP_LINES = ['M20 9l-11 11', 'M20 15l-5 5'] as const;
export const gripGlyph = (): SVGSVGElement => {
  const svg = drawn(GRIP_LINES);
  svg.dataset.glyph = 'resize';
  return svg;
};
/**
 * A Queue tile's glyph (#5198 slice 3; the drawings approved by the owner, 2026-12-14): one hand-drawn glyph per
 * component (`ComponentDef.tileGlyph`, through the catalog) or per row that is no component (`ROW_TILES`). Drawn as
 * `glyph()` draws (the 24 grid, the 1.5 stroke in `currentColor`, round caps and joins, decorative), with the four inks
 * the drawings add, each as the review page drew it (`build.mjs` on `claude/5198-glyph-drawings`):
 *   · `fill`: a solid shape in `currentColor` and no stroke; `faint-fill` the same at 40%;
 *   · `faint`: the outline at 40% (the context the component sits in); `faint-dashed` dashed, at 50%;
 *   · `cut` and `cut-fill`: a mask over the whole glyph, white everywhere but the cut, so what shows through is the
 *     tile behind it, in either theme. A cut outline is the stroke's own width. A cut fill is the shape and its own
 *     1.5 outline in black (owner, 2026-12-14, cut decision B), so the cut is a clean one 0.75 units wider than the shape
 *     drawn, and the same in light and dark: the outline never takes the tile's ink, which would leave a half-tone.
 * `name` is the drawing's, so a test can say which tile a row draws (`data-tile`).
 */
let tileMasks = 0;
export const tileGlyph = (layers: TileGlyph, name: string): SVGSVGElement => {
  const svg = drawn([]);
  svg.dataset.tile = name;
  const node = (tag: string, attrs: Record<string, string>): SVGElement => {
    const e = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    return e;
  };
  const cuts = layers.filter(([ink]) => ink === 'cut' || ink === 'cut-fill');
  const g = node('g', {});
  if (cuts.length) {
    const id = `p3-tile-cut-${(tileMasks += 1)}`;
    const mask = node('mask', { id, maskUnits: 'userSpaceOnUse', x: '0', y: '0', width: '24', height: '24' });
    mask.append(node('rect', { width: '24', height: '24', fill: '#fff' }));
    for (const [ink, d] of cuts) mask.append(node('path', ink === 'cut' ? { d, fill: 'none', stroke: '#000', 'stroke-width': '1.5' } : { d, fill: '#000', stroke: '#000', 'stroke-width': '1.5' }));
    const defs = node('defs', {});
    defs.append(mask);
    svg.append(defs);
    g.setAttribute('mask', `url(#${id})`);
  }
  for (const [ink, d] of layers) {
    if (ink === 'cut' || ink === 'cut-fill') continue;
    const solid = ink === 'fill' || ink === 'faint-fill';
    g.append(node('path', {
      d, ...(solid ? { fill: 'currentColor', stroke: 'none' } : {}),
      ...(ink === 'faint' || ink === 'faint-dashed' || ink === 'faint-fill' ? { opacity: String(TILE_FAINT[ink]) } : {}),
      ...(ink === 'faint-dashed' ? { 'stroke-dasharray': TILE_DASH } : {}),
    }));
  }
  svg.append(g);
  return svg;
};
const drawn = (paths: readonly string[]): SVGSVGElement => {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'p3-ico');
  svg.setAttribute('viewBox', '0 0 24 24');
  for (const [k, v] of [['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', '1.5'], ['stroke-linecap', 'round'], ['stroke-linejoin', 'round']]) svg.setAttribute(k, v);
  svg.setAttribute('aria-hidden', 'true');
  for (const d of paths) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
};

/**
 * A write's control while that write runs, panel or agent (owner decision #4 on #1956, which also fixes
 * #1957): the engine Button's `isPending` (`packages/engine/components/button.ts`, the prop and its `aria`
 * note). The control stays focusable and says it is busy (`aria-disabled` and `aria-busy`, never native
 * `disabled`), its click does nothing until the write ends, and it keeps its width: both labels sit in one
 * cell, the one not showing held invisible, so the wider sets the width in either state. The busy label
 * opens on "…" in a cell of its own, which the stylesheet turns into a spinner after a short delay, so a
 * quick write never flashes one. That cell is `aria-hidden`: the label names the control, and the
 * Activity drawer's status line announces the run. `busy` is the busy label without its "…"; which of the
 * two shows is read from the control's `aria-busy`.
 */
export const pendingLabel = (idle: string, busy: string): HTMLElement => {
  const cell = h('span', 'p3-pend');
  const spin = h('span', 'p3-spin', '…');
  spin.setAttribute('aria-hidden', 'true');
  const on = hook(h('span', 'p3-pend-busy'), 'label-busy');
  on.append(spin, ` ${busy}`);
  cell.append(hook(h('span', 'p3-pend-idle', idle), 'label-idle'), on);
  return cell;
};
/** Marks `b` busy or not, as `pendingLabel` describes. The click is refused by the write the control runs,
 *  which knows whether its own write is out; this only says so. */
export const setBusy = (b: HTMLElement, busy: boolean): void => {
  if (busy) { b.setAttribute('aria-disabled', 'true'); b.setAttribute('aria-busy', 'true'); }
  else { b.removeAttribute('aria-disabled'); b.removeAttribute('aria-busy'); }
};

/** #6313: run `draw`, which rebuilds or moves what is in `root`, and leave its spinners turning. An element put into the
 *  page starts its animations over, so a spinner redrawn at each progress message stuttered. One drawn again under the
 *  same `data-spin` is the element that was there, and each spinner still there goes on from where its turn was. */
export const keepSpins = (root: HTMLElement, draw: () => void): void => {
  const spins = (): HTMLElement[] => [...root.querySelectorAll<HTMLElement>('.p3-spin')];
  const turning = (el: HTMLElement): CSSAnimation[] => el.getAnimations({ subtree: true }) as CSSAnimation[];
  // Read before the draw: an animation whose element leaves the page loses its start.
  const was = spins().map((el) => ({ el, from: new Map(turning(el).map((a) => [a.animationName, a.startTime])) }));
  draw();
  if (!was.length) return;
  for (const el of spins()) {
    const w = was.find((x) => x.el === el) ?? was.find((x) => x.el.dataset.spin !== undefined && x.el.dataset.spin === el.dataset.spin);
    if (!w) continue;
    if (w.el !== el) el.replaceWith(w.el);
    for (const a of turning(w.el)) {
      const at = w.from.get(a.animationName) ?? null;
      if (at !== null && a.startTime !== at) a.startTime = at;
    }
  }
};

/** #6712: `was`, brought to what `now` draws without leaving the page: its attributes, its `onclick` and its children, each
 *  child kept while it is the same kind of thing in the same place. A control drawn again at each progress message was a new
 *  one each time, so a press on it that outlasted the hold below, or came through the accessibility tree by the control it
 *  had found, was lost. For a view whose other listeners read live state, since those stay `was`'s. */
export const drawInto = (was: Element, now: Element): void => {
  for (const { name } of [...was.attributes]) if (!now.hasAttribute(name)) was.removeAttribute(name);
  for (const { name, value } of now.attributes) if (was.getAttribute(name) !== value) was.setAttribute(name, value);
  (was as HTMLElement).onclick = (now as HTMLElement).onclick;
  const old = [...was.childNodes];
  [...now.childNodes].forEach((n, i) => {
    const o = old[i];
    if (!o) was.append(n);
    else if (o.nodeName !== n.nodeName || (o as HTMLElement).dataset?.p3 !== (n as HTMLElement).dataset?.p3) o.replaceWith(n);
    else if (n instanceof Element) drawInto(o as Element, n);
    else if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue;
  });
  for (const o of old.slice(now.childNodes.length)) o.remove();
};

/** How long a press can hold a draw back: past it the press is let go, so a release nobody hears can't stop the drawing. */
const PRESS_HOLD_MS = 1000;
/** #6502: `draw`, held back while a control in `root` is pressed. A click counts only when the element pressed is still
 *  there on release, and a draw replaces it: a progress message that landed mid-press lost the press on Stop. The draw
 *  owed is made once the press ends, after its click. Space presses as the pointer does; Enter clicks at once. */
export const holdPressed = (root: HTMLElement, draw: () => void, cleanups: (() => void)[]): (() => void) => {
  let held: ReturnType<typeof setTimeout> | null = null, owed = false;
  const free = (): void => { if (held !== null) clearTimeout(held); held = null; };
  const release = (): void => { free(); if (owed) now(); };
  const now = (): void => { owed = false; draw(); };
  const press = (e: Event): void => {
    if (e.defaultPrevented || !(e.target instanceof Element) || !e.target.isConnected || !e.target.closest('button, a[href], input, select, summary')) return;
    free();
    held = setTimeout(release, PRESS_HOLD_MS);
  };
  // The click comes after the release, in the same turn, and its own draw is made at once.
  const up = (): void => { if (held !== null) setTimeout(release); };
  const onKey = (e: KeyboardEvent): void => { if (e.key === ' ' && !e.repeat) press(e); };
  root.addEventListener('pointerdown', press);
  root.addEventListener('keydown', onKey);
  root.addEventListener('click', free, true);
  for (const t of ['pointerup', 'pointercancel', 'keyup'] as const) window.addEventListener(t, up, true);
  cleanups.push(() => { free(); for (const t of ['pointerup', 'pointercancel', 'keyup'] as const) window.removeEventListener(t, up, true); });
  return () => { if (held !== null) owed = true; else now(); };
};

/**
 * A bar tile (the owner's top-bar decision, 2026-10-05, "A · Menu bar"): a borderless control, its mark (a glyph, or
 * a glyph and a count) over a small label, with a tooltip under it on hover and on keyboard focus. The label shows
 * above the narrow tier and drops at it (`NARROW_MAX`), and above it while the bar's brand name is cut
 * (`frame.ts`'s `fitBar`, #2214), leaving the mark and the tooltip. The accessible name is the
 * control's `aria-label` in every tier, so it never depends on the label or the tooltip, and both are `aria-hidden`
 * (they repeat what the name says). The tooltip is drawn by the stylesheet alone, so it carries no inline value.
 * `start`: the tooltip hangs from the tile's left edge rather than its right (a tile on the bar's left side).
 * A `null` label draws the mark alone at every tier, with no label node (`p3-tile-bare`): the rail foot's Minimize, Help
 * and Appearance (#3083, the owner, 2026-10-28). The name and the tooltip are the caller's, as for every tile.
 */
export type Tile = { readonly btn: HTMLButtonElement; readonly mark: HTMLElement; readonly tip: HTMLElement };
export const tile = (role: string, label: string | null, start = false): Tile => {
  const btn = hook(h('button', start ? 'p3-btn p3-tile p3-tile-start' : 'p3-btn p3-tile'), role);
  btn.type = 'button';
  return tileParts(btn, role, label);
};
/** Escape closes a hover or focus tooltip and moves neither the pointer nor focus (WCAG 1.4.13, #4872). The press goes on,
 *  so an open menu, picker or search field closes with it (owner decision B, 2026-12-22): a tip can show only because the
 *  pointer was left there. The ⓘ's tip, opened on purpose, takes the press itself (#4225). The tip stays closed until the
 *  pointer or keyboard focus next arrives. `drawn` reads whether it shows; `set` puts it in or out. */
export const escapeTip = (host: HTMLElement, drawn: () => boolean, set: (on: boolean) => void): void => {
  let off = false;
  const key = (e: KeyboardEvent): void => {
    if (!host.isConnected) { removeEventListener('keydown', key, true); return; }
    if (e.key !== 'Escape' || off || !drawn()) return;
    set(false);
    off = true;
  };
  const arrive = (): void => {
    if (off) { set(true); off = false; }
    addEventListener('keydown', key, true);
  };
  host.addEventListener('pointerenter', arrive);
  // A press focuses a tile too; only keyboard focus draws the tip, so only it brings the tip back.
  host.addEventListener('focus', () => { if (host.matches(':focus-visible')) arrive(); });
};
/** Q5484.4 A: a full-width page's one row at the top, where Theme and Components have theirs: its title, then its tabs. */
export const pageHead = (title: HTMLElement, ...rest: HTMLElement[]): HTMLElement => {
  title.classList.add('p3-preview-title');
  const row = hook(h('div', 'p3-pagehead'), 'page-head');
  row.append(title, ...rest);
  return row;
};
/** A page's tabs as a menu, for the narrow tier, where the row can't hold them beside the title (as Theme's do, Q7). */
export const tabMenu = (role: string, name: string, items: readonly { readonly id: string; readonly label: string }[], pick: (id: string) => void): { readonly el: HTMLElement; readonly set: (id: string) => void } => {
  const el = h('div', 'p3-selwrap p3-tabmenu');
  const sel = hook(h('select', 'p3-select'), role);
  sel.setAttribute('aria-label', name);
  for (const t of items) { const o = h('option', undefined, t.label); o.value = t.id; sel.append(o); }
  sel.onchange = () => pick(sel.value);
  el.append(sel, glyph('chev'));
  return { el, set: (id) => { sel.value = id; } };
};
const tileParts = <B extends HTMLElement>(btn: B, role: string, label: string | null): { readonly btn: B; readonly mark: HTMLElement; readonly tip: HTMLElement } => {
  const mark = h('span', 'p3-tile-mark');
  const tip = hook(h('span', 'p3-tile-tip'), `${role}-tip`);
  tip.setAttribute('aria-hidden', 'true');
  escapeTip(btn, () => tip.getClientRects().length > 0, (on) => { if (on) btn.append(tip); else tip.remove(); });
  if (label === null) { btn.classList.add('p3-tile-bare'); btn.append(mark, tip); return { btn, mark, tip }; }
  const lab = h('span', 'p3-tile-label', label);
  lab.setAttribute('aria-hidden', 'true');
  btn.append(mark, lab, tip);
  return { btn, mark, tip };
};
/** A bar tile that is a link (#2637 Q384: the web's Docs): the same parts and tiers as `tile`, on an anchor, so it
 *  opens in a new tab and the brand being edited stays put. */
export const linkTile = (role: string, label: string | null, href: string): { readonly btn: HTMLAnchorElement; readonly mark: HTMLElement; readonly tip: HTMLElement } => {
  const btn = hook(h('a', 'p3-btn p3-tile'), role);
  btn.setAttribute('href', href);
  btn.setAttribute('target', '_blank');
  btn.setAttribute('rel', 'noopener');
  return tileParts(btn, role, label);
};

/** #5210, ONE HOLD PER WINDOW ON WHAT LIES BEHIND IT. A modal window makes what it covers `inert`. Two can be open at
 *  once (the first run's start window when the host opens the Updates drawer), and either may close first, so neither
 *  may simply put back the `inert` it read as it opened: the one that closes first would wake what the other still
 *  covers, or leave behind it inert for good. Each window takes a hold on each node instead; a node is inert while any
 *  hold is on it, and its own state comes back with the last hold's release. The release is idempotent. */
const inertHolds = new WeakMap<HTMLElement, { readonly own: boolean; readonly by: Set<object> }>();
export const holdInert = (nodes: readonly HTMLElement[]): (() => void) => {
  const by = {};
  for (const n of nodes) {
    let held = inertHolds.get(n);
    if (!held) { held = { own: n.inert, by: new Set() }; inertHolds.set(n, held); }
    held.by.add(by);
    n.inert = true;
  }
  return () => {
    for (const n of nodes) {
      const held = inertHolds.get(n);
      if (!held || !held.by.delete(by) || held.by.size) continue;
      inertHolds.delete(n);
      n.inert = held.own;
    }
  };
};

/** The controls Tab can reach inside `root`, in order: drawn, not inert, and a Tab stop (`tabIndex >= 0`). Shared by
 *  every modal window (S12's start window and its guard, S13.1's export and prune dialogs, the Updates drawer). A
 *  roving-tabindex item off its stop (tabindex -1) is left out (#5248): counted, it became the list's end, which Tab
 *  never lands on, so `trapTab` missed the real last stop and Tab left the window. */
const FOCUSABLE = 'button:not([disabled]), input:not([type="hidden"]):not([disabled]), textarea, select, [tabindex]:not([tabindex="-1"])';
export const focusables = (root: HTMLElement): HTMLElement[] =>
  [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((n) => n.tabIndex >= 0 && n.getClientRects().length > 0 && !n.closest('[inert]'));

/** Keep Tab inside `dlg`, wrapping at both ends: a modal (`aria-modal`) window's keyboard trap. It takes over Tab only at
 *  the two ends of the list (and from the window itself, its fallback focus); anywhere else the browser moves focus in
 *  document order. So a focusable node the list does not name (a scroll region Chromium makes focusable, #2124 review)
 *  is passed through, never mistaken for an end. */
export const trapTab = (dlg: HTMLElement, e: KeyboardEvent): void => {
  if (e.key !== 'Tab') return;
  const f = focusables(dlg);
  if (!f.length) { e.preventDefault(); return; }
  const at = document.activeElement as HTMLElement;
  const i = f.indexOf(at);
  if (i < 0) {
    if (at === dlg || !dlg.contains(at)) { e.preventDefault(); (e.shiftKey ? f[f.length - 1] : f[0]).focus(); }
    return;
  }
  if (e.shiftKey && i === 0) { e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
};

/**
 * A menu button's open, close and keys, in one place (#2487 B5). The bar's Theme, Figma and the preview's Inspect menus
 * each carried their own copy, and the copies drifted: only Figma opened on ArrowDown, and Theme's Escape did not stop
 * propagation, so it also closed whatever sat under it. Each now hands its parts here:
 *   · the button toggles the menu, and ArrowDown on it opens the menu;
 *   · in the menu, Escape closes it onto the button and goes no further, Tab closes it and moves on, and ArrowDown,
 *     ArrowUp, Home and End move along `list()` (wrapping), which a menu may narrow (Figma's enabled items);
 *   · a press outside closes it; `open` focuses `first()` (the current choice, or the first item), or the button;
 *   · `before` runs as it opens (a menu that fills or paints itself then).
 * The menu's own items, labels and `onclick`s stay the caller's.
 */
export const menuButton = (o: {
  readonly wrap: HTMLElement; readonly btn: HTMLElement; readonly menu: HTMLElement;
  readonly list: () => HTMLElement[]; readonly first: () => HTMLElement | undefined;
  readonly before?: () => void; readonly cleanups: (() => void)[];
}): { readonly isOpen: () => boolean; readonly open: () => void; readonly close: (refocus: boolean) => void } => {
  const { wrap, btn, menu, list, first } = o;
  // #3207: a closing menu stays in the DOM through its exit (`leave`), and reads as closed from the moment it closes.
  const isOpen = (): boolean => menu.isConnected && menu.dataset.leaving !== 'true';
  const onDown = (e: MouseEvent): void => { if (!wrap.contains(e.target as Node)) close(false); };
  const open = (): void => {
    o.before?.();
    // Opened again mid-exit: the leaving menu goes at once and enters afresh.
    if (menu.dataset.leaving === 'true') { unleave(menu); menu.remove(); }
    wrap.append(menu);
    btn.setAttribute('aria-expanded', 'true');
    document.addEventListener('mousedown', onDown);
    (first() ?? btn).focus();
  };
  function close(refocus: boolean): void {
    if (!isOpen()) return;
    leave(menu);
    btn.setAttribute('aria-expanded', 'false');
    document.removeEventListener('mousedown', onDown);
    if (refocus) btn.focus();
  }
  btn.onclick = () => (isOpen() ? close(true) : open());
  btn.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' && !isOpen()) { e.preventDefault(); open(); }
  });
  menu.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); return; }
    if (e.key === 'Tab') { close(false); return; }
    const l = list();
    if (!l.length) return;
    const i = l.indexOf(document.activeElement as HTMLElement);
    const to = e.key === 'ArrowDown' ? l[(i + 1) % l.length]
      : e.key === 'ArrowUp' ? l[(i - 1 + l.length) % l.length]
        : e.key === 'Home' ? l[0] : e.key === 'End' ? l[l.length - 1] : null;
    if (to) { e.preventDefault(); to.focus(); }
  });
  btn.setAttribute('aria-expanded', 'false');
  o.cleanups.push(() => document.removeEventListener('mousedown', onDown));
  return { isOpen, open, close };
};
