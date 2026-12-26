/**
 * A COMPONENT'S PICTURE ON A STAGE (#5484 round two, PR B). `pictureStage` is a box holding one set's picture, drawn
 * when it comes into view, fitted to the box; `mountPictureValues` keeps the brand's values those pictures read.
 *
 * IT SHOWS THE BRAND, NEVER THE TOOL. The ground is the brand's own page color, and the values are its light mode's,
 * whatever theme the panel wears and whichever of the brand's modes another page previews (owner, 2026-12-24). In a file
 * with several brands it is the brand being worked on.
 *
 * NEVER BLANK, AND NEVER SILENT. A drawn picture is one image to assistive technology, named for its set. One that can't
 * be drawn is a line of words saying so, in its place.
 *
 * NOTHING WAITS FOR IT. A stage is an empty box until it nears the window; then it queues, and the queue draws for a few
 * milliseconds a frame, so a page of cards scrolls and types as it did without them.
 */
import { pictureVars } from '@prism3/engine';
import { currentMode, lastGoodInput, rp, subscribe, theme } from '../state/store';
import { componentPictures, pictureModes } from '../state/component-pictures';
import { h, hook } from '../shell/dom';
import { treeOf } from './tree-of';

/** A wide component is laid out no narrower than this before it is scaled down, so its words still wrap as words. */
const LAID_OUT_AT_LEAST = 280;
/** The tallest a picture is drawn, in px. */
const TALLEST = 320;
/** How long the queue draws in one frame, in ms. */
const FRAME_BUDGET = 6;

/** DRAFT words (#5484): the picture's name for a screen reader, and the line in its place when it can't be drawn. */
export const PICTURE_COPY = {
  name: (set: string): string => `Picture of ${set}`,
  none: (set: string): string => `${set} has no picture here.`,
};

/** `html` is what the box holds: undefined before the first drawing, null where there is nothing to draw. */
type Stage = { readonly el: HTMLElement; readonly id: string; readonly name: string; readonly coord: Readonly<Record<string, string>>; html: string | null | undefined };
const stages = new WeakMap<Element, Stage>();
const queue = new Set<Stage>();
let ticking = false;

/** Lay the picture out at the stage's width, then scale it down if it is still too big. Never up: a size is a size. */
const fit = (s: Stage): void => {
  if (!s.html) return;
  const pic = s.el.firstElementChild as HTMLElement | null;
  if (!pic) return;
  const css = getComputedStyle(s.el);
  const w = s.el.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
  // Not `w <= 0`: a box not yet on the page has no computed padding, so its width is not a number.
  if (!(w > 0)) return;
  s.el.style.setProperty('--pv-width', `${Math.max(w, LAID_OUT_AT_LEAST)}px`);
  s.el.style.setProperty('--pv-height', `${TALLEST}px`);
  pic.style.removeProperty('--pv-border-width-hairline');
  pic.style.setProperty('zoom', '1');
  const k = Math.min(1, w / pic.offsetWidth, TALLEST / pic.offsetHeight);
  if (k < 1) {
    pic.style.setProperty('zoom', String(Math.floor(k * 1000) / 1000));
    // A shrunk hairline falls under a pixel and vanishes (#6412's review), so it is drawn back up to the one it is.
    const line = parseFloat(css.getPropertyValue('--pv-border-width-hairline')) || 1;
    pic.style.setProperty('--pv-border-width-hairline', `${Math.ceil((line / k) * 100) / 100}px`);
  }
};

const drawNow = (s: Stage): void => {
  let html: string | null = null;
  // One set that can't be drawn says so in its own box; the rest of the page is drawn as usual.
  try { html = componentPictures(lastGoodInput, theme)?.html(s.id, s.coord) ?? null; } catch (e) { console.warn(`picture: ${s.id}`, e); }
  // Only the brand's colors moved: the picture reads them by name, so it is already right.
  if (html === s.html) return;
  s.html = html;
  if (html === null) {
    s.el.removeAttribute('role');
    s.el.removeAttribute('aria-label');
    s.el.replaceChildren(hook(h('p', 'p3-pic-none', PICTURE_COPY.none(s.name)), 'component-picture-none'));
    return;
  }
  s.el.setAttribute('role', 'img');
  s.el.setAttribute('aria-label', PICTURE_COPY.name(s.name));
  // The engine writes this markup and escapes every word in it (`picture-draw.ts`).
  s.el.innerHTML = html;
  fit(s);
};

const tick = (): void => {
  ticking = false;
  const until = performance.now() + FRAME_BUDGET;
  for (const s of queue) {
    queue.delete(s);
    if (s.el.isConnected) drawNow(s);
    if (performance.now() > until) break;
  }
  if (queue.size) start();
};
const start = (): void => { if (!ticking) { ticking = true; requestAnimationFrame(tick); } };

/** The two watchers, made with the first stage: nothing here runs while the module loads (#5013). */
let watch: { readonly near: IntersectionObserver; readonly sized: ResizeObserver } | null = null;
const watchers = (): NonNullable<typeof watch> => (watch ??= {
  near: new IntersectionObserver((seen, near) => {
    for (const e of seen) {
      const s = stages.get(e.target);
      if (!s || !e.isIntersecting) continue;
      near.unobserve(e.target);
      queue.add(s);
    }
    start();
  }, { rootMargin: '240px' }),
  sized: new ResizeObserver((all) => { for (const e of all) { const s = stages.get(e.target); if (s) fit(s); } }),
});

/** One set's picture in its box, or null where this host draws none. `name` is the set's, for the picture's own name.
 *  `now` draws it at once, for the one picture a person just asked for. */
export const pictureStage = (id: string, name: string, o: { coord?: Readonly<Record<string, string>>; now?: boolean } = {}): HTMLElement | null => {
  if (!componentPictures(lastGoodInput, theme)) return null;
  const el = hook(h('div', 'p3-pic'), 'component-picture');
  el.dataset.set = id;
  const s: Stage = { el, id, name, coord: o.coord ?? {}, html: undefined };
  stages.set(el, s);
  watchers().sized.observe(el);
  if (o.now) drawNow(s); else watchers().near.observe(el);
  return el;
};

/** Keep the brand's values for as long as a page shows pictures. One style sheet, rewritten a frame after an edit, so
 *  typing in a field never waits for it. */
export const mountPictureValues = (cleanups: (() => void)[]): void => {
  const sheet = document.createElement('style');
  let frame = 0;
  let wrote: unknown = null, wroteMode = '';
  const write = (): void => {
    frame = 0;
    const mode = pictureModes(rp.modes, theme.customModes, currentMode)[0]?.mode ?? 'light';
    if (wrote === theme && wroteMode === mode) return;
    wrote = theme; wroteMode = mode;
    const vars = pictureVars(treeOf(theme), mode);
    sheet.textContent = `.p3-pic{${Object.entries(vars).map(([k, x]) => `${k}:${x}`).join(';')};background:var(--pv-color-background-primary);color:var(--pv-color-text-primary)}`;
  };
  const later = (): void => { frame ||= requestAnimationFrame(write); };
  write();
  document.head.append(sheet);
  cleanups.push(
    subscribe('brand', later), subscribe('mode', later),
    () => { cancelAnimationFrame(frame); sheet.remove(); },
  );
};
