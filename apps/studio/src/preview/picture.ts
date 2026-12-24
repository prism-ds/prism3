/**
 * A COMPONENT'S PICTURE ON A STAGE (#5484 round two, PR B). `pictureStage` is a box holding one set's picture, drawn
 * when it comes into view, fitted to the box; `mountPictureValues` keeps the brand's values those pictures read.
 *
 * IT SHOWS THE BRAND, NEVER THE TOOL. The ground is the brand's own page color, and the values are its light mode's,
 * whatever theme the panel wears and whichever of the brand's modes another page previews (owner, 2026-12-24). In a file
 * with several brands it is the brand being worked on.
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

type Stage = { readonly el: HTMLElement; readonly id: string; readonly coord: Readonly<Record<string, string>>; readonly least: number; html: string | null };
const stages = new WeakMap<Element, Stage>();
const queue = new Set<Stage>();
let ticking = false;

/** Lay the picture out at the stage's width, then scale it down if it is still too big. Never up: a size is a size. */
const fit = (s: Stage): void => {
  const pic = s.el.firstElementChild as HTMLElement | null;
  if (!pic) return;
  const css = getComputedStyle(s.el);
  const w = s.el.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
  if (w <= 0) return;
  s.el.style.setProperty('--pv-width', `${Math.max(w, s.least)}px`);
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
  const html = componentPictures(lastGoodInput, theme)?.html(s.id, s.coord) ?? null;
  // Only the brand's colors moved: the picture reads them by name, so it is already right.
  if (html === s.html) return;
  s.html = html;
  // The engine writes this markup and escapes every word in it (`picture-draw.ts`).
  s.el.innerHTML = html ?? '';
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
  sized: new ResizeObserver((all) => { for (const e of all) { const s = stages.get(e.target); if (s?.html) fit(s); } }),
});

/** The modes pictures are shown in now, beside the brand's first: the details' switch asks for one with `showIn`. */
let asked: string | null = null;
let rewrite: (() => void) | null = null;
/** The modes a picture can show for the brand being worked on, light first (`pictureModes`). */
export const shownModes = (): readonly { readonly mode: string; readonly label: string }[] => pictureModes(rp.modes, theme.customModes, currentMode);
/** Show these stages in one of the brand's modes. The markup is the same in every mode, so only the values change. */
export const showIn = (els: Iterable<HTMLElement>, mode: string): void => {
  const first = shownModes()[0]?.mode;
  if (mode !== first && mode !== asked) { asked = mode; rewrite?.(); }
  for (const el of els) { if (mode === first) delete el.dataset.mode; else el.dataset.mode = mode; }
};

/** One set's picture in its box, or null where this host draws none. Hidden from assistive technology: the words beside
 *  it name the component. `now` draws it at once, for a picture a
 *  person just asked for; `least` is the narrowest it is laid out before it is scaled down. */
export const pictureStage = (id: string, o: { coord?: Readonly<Record<string, string>>; now?: boolean; least?: number } = {}): HTMLElement | null => {
  if (!componentPictures(lastGoodInput, theme)) return null;
  const el = hook(h('div', 'p3-pic'), 'component-picture');
  el.dataset.set = id;
  el.setAttribute('aria-hidden', 'true');
  const s: Stage = { el, id, coord: o.coord ?? {}, least: o.least ?? LAID_OUT_AT_LEAST, html: null };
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
  let wrote = '', wroteFor: unknown = null;
  const rule = (at: string, mode: string): string =>
    `.p3-pic${at}{${Object.entries(pictureVars(treeOf(theme), mode)).map(([k, x]) => `${k}:${x}`).join(';')};background:var(--pv-color-background-primary);forced-color-adjust:none}`;
  const write = (): void => {
    frame = 0;
    const modes = shownModes().map((m) => m.mode), first = modes[0] ?? 'light', also = asked && modes.includes(asked) && asked !== first ? asked : null;
    if (wroteFor === theme && wrote === `${first} ${also}`) return;
    wroteFor = theme; wrote = `${first} ${also}`;
    sheet.textContent = rule('', first) + (also ? rule(`[data-mode="${CSS.escape(also)}"]`, also) : '');
  };
  const later = (): void => { frame ||= requestAnimationFrame(write); };
  rewrite = write;
  write();
  document.head.append(sheet);
  cleanups.push(
    subscribe('brand', later), subscribe('mode', later),
    () => { cancelAnimationFrame(frame); sheet.remove(); rewrite = null; asked = null; },
  );
};
