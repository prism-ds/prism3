/**
 * THE EDIT-REVEAL (the owner's QA notes, `decisions-2026-10-01-qa.md` Q4, kept 2026-10-01; extended to every
 * new page by QA-B9, 2026-10-02): when a lever is EDITED, the preview scrolls so what that lever changes is in
 * view. On Color › Palettes that is the palette; on Surfaces & fills and Interactive it is the preview section
 * the lever's section pairs with.
 *
 * ONLY AN EDIT MOVES IT. V1 still holds for everything else: focusing a lever, scrolling either pane and
 * changing the mode never move the preview, and the view itself (its home) never changes: a reveal scrolls the
 * preview body it is handed and nothing else, never a tab, a page or a view. A lever's edit handler notes the
 * edit before it rebuilds (`noteEdit` with the palette on Palettes, `noteSectionEdit` elsewhere); the preview,
 * repainting from the `brand` topic, takes that note and reveals it. Nothing else ever writes a note: the
 * section tracker below only RECORDS where the last interaction in the levers pane happened, and a record
 * moves nothing until an edit handler turns it into a note.
 *
 * WHICH PREVIEW SECTION A LEVER SECTION PAIRS WITH: the Q23 heading pair. A lever section is headed and
 * described as the preview section it drives (owner decision Q23), and `test:chrome` reads those pairs against
 * the rendered preview, so the pairing is already a held contract. The shared-section markers (`sections/kit.ts`) were
 * the other candidate; they were not used because a preview section can be drawn outside `sections/` and carry
 * no marker (Surfaces & fills' Gradients; Interactive's Icons was another until S5.3 removed it), and only
 * `sections/` may write one (`test-shell-imports.ts`). Two lever headings were renamed away from their preview section by the
 * owner (Q26: "Background fills"; Q44: "Foreground fills", the fills the Foreground section draws), and
 * `PREVIEW_HEADING` names their pair, as it does Type's Scale limits (S6.3), whose preview is the Scale section, Type's
 * Typeface library and Font family for each text type (TY1 A), whose preview is Font families, and Shape's
 * Base radius (S7), whose preview is the Radius section. Scrim and Fields (S4f) are headed as their preview sections
 * are, so they need no row. A lever section with no preview section reveals nothing.
 *
 * ANCHORED TO THE TOKEN, MOVED BY A NEW LEVER (#2832). Where a lever is one token's row (Surfaces & fills' rows), the
 * reveal targets that token's own card in the paired section, not the section's top; a card already in view stays
 * where it is; and a further edit on the same lever, the preview left where it was, never moves it, so a value
 * change does not pull the preview back on every step. `revealEdit` holds the rule.
 *
 * ONE SCROLL, THEN THE MOVEMENT IS DRAWN (#4465, option B). The pane jumps to where it is going in one
 * `scrollTo`, and its content is then drawn from where it was to where it is, by a transform animation on the
 * pane's children, on the chrome's default transition: `--p3-scroll-dur` and `--p3-scroll-ease`, which
 * `chrome.css` sets from `--p3-transition-dur` and `--p3-transition-ease` (the default theme's
 * `motion.preset.move.transition`, read from the one composite so the two cannot drift apart). A value this cannot
 * read draws no movement. The jump links scroll the same way (`scrollToStart`).
 *
 * WHY NOT A SCROLL PER FRAME (QA-B9's glide, until #4465): each script scroll needs a commit, and a commit that
 * never completes freezes the page. The glide made 12 to 18 an edit.
 *
 * WHAT DIFFERS FROM A GLIDE. The scrollbar is at its destination at once. A hand scroll during the movement moves
 * from the destination, and the movement still left is drawn on top of it until it ends. A key that may move focus
 * ends the movement at once.
 *
 * REDUCED MOTION JUMPS, with no animation. `instant`, not `auto`: `auto` would defer to the pane's CSS
 * `scroll-behavior`, which would make the answer depend on a stylesheet.
 */

import { afterFrame } from '../ui/next-task';

// ── the notes ─────────────────────────────────────────────────────────────────────────────────────

/** What an edit in the levers noted: the lever section it was in, the lever it edited (a key, when the page names
 *  one) and the token whose preview card the edit changes (when the lever is one token's row). */
export type SectionEdit = { readonly section: string; readonly lever: string | null; readonly role: string | null };

let pending: string | null = null;
let pendingSection: SectionEdit | null = null;
let lastSection: string | null = null;
/** The lever the last edit was on, and where the preview rested once that edit was dealt with, so an edit on the
 *  SAME lever with the preview where it was left (a value change) does not move it (#2832). */
let lastLever: string | null = null;
let lastRest = 0;

/** Note the palette an edit changes. The next preview repaint reveals it. */
export const noteEdit = (palette: string | null): void => { pending = palette; };

/** Take the note, once. */
export const takeEdit = (): string | null => { const p = pending; pending = null; return p; };

/** Note that an edit happened, in the lever section the last interaction in the levers pane was in. An edit
 *  handler calls it before it rebuilds; the next preview repaint reveals that section's preview pair. */
export const noteSectionEdit = (lever?: string, role?: string): void => {
  pendingSection = lastSection ? { section: lastSection, lever: lever ?? null, role: role ?? null } : null;
};

/** Take the section note, once. */
export const takeSectionEdit = (): SectionEdit | null => { const s = pendingSection; pendingSection = null; return s; };

/** Drop every note and record: the page they were made on has gone (the frame calls this when it releases
 *  the panes). */
export const dropEdits = (): void => { pending = null; pendingSection = null; lastSection = null; lastLever = null; };

/** Record, on `pane`, the lever section each interaction happens in (by its heading). Records only: nothing
 *  here scrolls or notes. Capture phase, so the record is made before the control's own handler edits; a
 *  `change` that commits after a click elsewhere (a text field on blur) records the field's own section,
 *  because its event comes after the click's. Returns the release. */
export const trackLeverSections = (pane: HTMLElement): (() => void) => {
  const rec = (e: Event): void => {
    const t = e.target instanceof Element ? e.target : null;
    lastSection = t?.closest('.p3-lsec')?.querySelector('.p3-lsec-title')?.textContent ?? null;
  };
  const types = ['click', 'input', 'change', 'keydown'] as const;
  for (const t of types) pane.addEventListener(t, rec, true);
  return () => { for (const t of types) pane.removeEventListener(t, rec, true); };
};

// ── the eased scroll ──────────────────────────────────────────────────────────────────────────────

/** Whether the viewer asked for reduced motion. Read on each scroll, so a change to the setting applies at
 *  the next one. */
const reducedMotion = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A CSS time (`200ms`, `0.2s`) in ms, or NaN. */
const msOf = (v: string): number => {
  const m = /^\s*(-?[\d.]+)(ms|s)\s*$/.exec(v);
  return m ? Number(m[1]) * (m[2] === 's' ? 1000 : 1) : NaN;
};

/** The movement being drawn on each scrolled element: how far from its destination it started, the animations, and
 *  the release of its key listener. */
const running = new WeakMap<Element, { off: number; anims: Animation[]; release: () => void }>();

/** End the movement drawn on `el`, leaving its content where its scroll already is. Returns how far the drawing
 *  still had to go, so the next move can start from what is on screen. Call it BEFORE reading boxes inside `el`:
 *  while the movement runs they are offset by it. */
export const cancelEasedScroll = (el: Element): number => {
  const m = running.get(el);
  if (!m) return 0;
  running.delete(el);
  m.release();
  const done = m.anims[0]?.effect?.getComputedTiming().progress ?? 1;   // eased; null once it has ended
  for (const a of m.anims) a.cancel();
  return m.off * (1 - done);
};

/** The boxes that move with `el`'s scroll: its children, looking through `display: contents` (the levers' region,
 *  the narrow frame's head), and leaving what is stuck or fixed: in a very short window the frame scrolls, and its
 *  bar stays at the top (#6328). */
const movingIn = (el: Element): Element[] => [...el.children].flatMap((c) => {
  const { display, position } = getComputedStyle(c);
  if (display === 'contents') return movingIn(c);
  return display === 'none' || position === 'sticky' || position === 'fixed' ? [] : [c];
});

/** Scroll `el` to `top` in one scroll, then draw the movement along the chrome's motion tokens (none under reduced
 *  motion). `carried` is what an ended movement had left to go (`cancelEasedScroll`). */
export const easedScrollTo = (el: Element, top: number, carried = cancelEasedScroll(el)): void => {
  const to = Math.max(0, Math.min(Math.round(top), el.scrollHeight - el.clientHeight));
  const from = el.scrollTop;
  if (Math.abs(to - from) >= 1) el.scrollTo({ top: to, behavior: 'instant' });
  const off = carried + el.scrollTop - from;
  if (Math.abs(off) < 1 || reducedMotion()) return;
  const cs = getComputedStyle(el);
  const duration = msOf(cs.getPropertyValue('--p3-scroll-dur'));
  const easing = cs.getPropertyValue('--p3-scroll-ease').trim();
  if (!(duration > 0) || !CSS.supports('animation-timing-function', easing)) return;
  const anims = movingIn(el).map((c) => c.animate([{ transform: `translateY(${off}px)` }, { transform: 'none' }], { duration, easing }));
  // A key that may move focus ends the movement FIRST: the browser scrolls a newly focused control into view from
  // where it is drawn, and mid-movement that is not where it will rest. Tab from anywhere; any key on a control inside
  // (arrows along a radio group). A key on the pane itself only scrolls it, which the movement rides on.
  const onKey = (e: Event): void => {
    const t = e.target as Node;
    if ((e as KeyboardEvent).key === 'Tab' || (t !== el && el.contains(t))) cancelEasedScroll(el);
  };
  const release = (): void => window.removeEventListener('keydown', onKey, true);
  window.addEventListener('keydown', onKey, true);
  anims[0]?.addEventListener('finish', release);
  running.set(el, { off, anims, release });
};

/** What scrolls `el` into view: its nearest ancestor that scrolls vertically, else the page. */
const scroller = (el: Element): Element => {
  for (let n = el.parentElement; n; n = n.parentElement) {
    const oy = getComputedStyle(n).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && n.scrollHeight > n.clientHeight) return n;
  }
  return document.scrollingElement ?? document.documentElement;
};

/** Where `el`'s top sits in `sc`'s scrolled content. */
const topIn = (sc: Element, el: Element): number => {
  const base = sc === document.scrollingElement ? 0 : sc.getBoundingClientRect().top;
  return sc.scrollTop + el.getBoundingClientRect().top - base;
};

/** A jump link's scroll (QA-B17): `el`'s top to the top of what scrolls it, where `scrollIntoView({ block:
 *  'start' })` put it, eased as the reveal is. */
export const scrollToStart = (el: Element): void => {
  const sc = scroller(el);
  const carried = cancelEasedScroll(sc);
  // #6328: under the bar, where the bar stays over what scrolls.
  easedScrollTo(sc, topIn(sc, el) - (parseFloat(getComputedStyle(sc).scrollPaddingTop) || 0), carried);
};

// ── the reveals ───────────────────────────────────────────────────────────────────────────────────

/** The space a reveal leaves above what it reveals: the preview stack's own top padding, so the target lands
 *  where the body's first section sits when the body is at its top. */
const inset = (body: HTMLElement): number => parseFloat(getComputedStyle(body.firstElementChild as Element).paddingTop || '0') || 0;

/** Whether `el` is on screen or scrolled off it, and not on the side of the preview that isn't showing (#5484): an edit made
 *  while the sample shows moves nothing, and never changes the side. */
const drawnIn = (el: Element): boolean => el.getClientRects().length > 0;

/** Scroll `body` so `palette`'s group is in view: its top a little under the body's top when it is not
 *  already wholly visible. Returns whether the palette was found. */
export const revealGroup = (body: HTMLElement, palette: string): boolean => {
  const el = [...body.querySelectorAll<HTMLElement>('[data-p3="palette"]')].find((n) => n.dataset.palette === palette);
  if (!el || !drawnIn(el)) return false;
  const carried = cancelEasedScroll(body);
  const b = body.getBoundingClientRect(), r = el.getBoundingClientRect();
  const inView = r.top >= b.top && r.bottom <= b.bottom;
  easedScrollTo(body, inView ? body.scrollTop : topIn(body, el) - inset(body), carried);
  return true;
};

/** `revealGroup` for an edit's repaint (#4235). Its read of the boxes, made in the callback that just rebuilt the
 *  preview, forced a synchronous layout on every edit, so the eased reveal waits a frame and reads the layout the
 *  browser has drawn by then. Under reduced motion the jump stays in the edit
 *  itself, so no frame paints before it lands. Returns a cancel, for a later edit or a teardown. */
export const revealGroupAfterRepaint = (body: HTMLElement, palette: string): (() => void) => {
  if (reducedMotion()) { revealGroup(body, palette); return () => {}; }
  // #4465: after the frame, on the task after it, so the reveal's measure and any jump it makes are not a frame callback's.
  return afterFrame(() => { if (body.isConnected) revealGroup(body, palette); });
};

/** The preview section a lever section pairs with, where the owner renamed the lever's heading away from the
 *  preview's (see the header). Every other lever heading is its preview section's own (Q23). */
export const PREVIEW_HEADING: Readonly<Record<string, string>> = {
  'Page background fills': 'Background',
  'Foreground fills': 'Foreground',
  // Type (TY1 A, #2190): the levers' Font families section became two, each titled by its lever; both reveal the
  // preview's Font families, which keeps its title.
  Fonts: 'Font families',
  'Typeface library': 'Font families',
  'Font family for each text type': 'Font families',
  // Type (#3079): the cards hold each text type's sizes, so they reveal the preview's Scale section; the weights behind
  // each name (#5484, their own section) and Every text type's links reveal Weights and styles.
  Weights: 'Weights and styles',
  'Text types': 'Scale',
  'Every text type': 'Weights and styles',
  // Shape (S7, owner decision D1 A): the base radius moves every radius size, so it reveals the preview's Radius.
  'Base radius': 'Radius',
  // Color › Contrast (#4804): the floor moves the ground Foreground is drawn on, and the strict switch the inverse labels
  // the Interactive section draws.
  'Contrast background': 'Foreground',
  'Strict interactive contrast': 'Interactive',
  // Shape & depth (#4812): Shadow tint left Elevation's Show advanced for a section of its own, and still reveals the
  // preview's Elevation, which draws the shadow color (QA-B9).
  'Shadow tint': 'Elevation',
};

/** The preview section headed as the lever section `title` pairs with, in `body`, or null. */
export const previewSection = (body: HTMLElement, title: string): HTMLElement | null => {
  const want = PREVIEW_HEADING[title] ?? title;
  const head = [...body.querySelectorAll<HTMLElement>('[data-p3="section-title"]')].find((n) => n.textContent === want);
  return head?.closest<HTMLElement>('.psec') ?? null;
};

/** The preview card for `role` inside `sec`: the painted node that carries the token (`data-sg-role`, the mode the
 *  preview shows), widened to its card wrapper where it has one. Null when the section draws no card for it. */
const roleCard = (sec: HTMLElement, role: string): HTMLElement | null => {
  const n = [...sec.querySelectorAll<HTMLElement>('[data-sg-role]')].find((x) => x.dataset.sgRole === role && !x.dataset.sgMode);
  return n ? n.closest<HTMLElement>('.sg-cw') ?? n : null;
};

/** Reveal an edit's preview (#2832). The target is the edited token's own card where the lever is one token's row,
 *  else the paired section. Nothing moves when the target is already in view, or when the edit is on the same lever
 *  as the last one and the viewer has not scrolled the preview since (a value change; focus moving to another lever
 *  is what moves it). A target below or above
 *  the view comes in a little under the body's top: the section's top when it is wholly out of view and the card
 *  still fits under it, else the card's own top. Returns whether the section was found. */
export const revealEdit = (body: HTMLElement, note: SectionEdit): boolean => {
  const sec = previewSection(body, note.section);
  const sameLever = note.lever !== null && note.lever === lastLever && Math.abs(body.scrollTop - lastRest) < 2;
  if (sec && !drawnIn(sec)) return false;   // nothing was shown, so the next edit of this setting still is
  lastLever = note.lever;
  lastRest = body.scrollTop;
  if (!sec) return false;
  if (sameLever) return true;
  const carried = cancelEasedScroll(body);
  easedScrollTo(body, revealTop(body, sec, note.role) ?? body.scrollTop, carried);
  lastRest = body.scrollTop;
  return true;
};

/** Where `body` scrolls to bring an edit's target into view, or null when it already is. */
const revealTop = (body: HTMLElement, sec: HTMLElement, role: string | null): number | null => {
  const b = body.getBoundingClientRect();
  const card = role ? roleCard(sec, role) : null;
  const r = (card ?? sec).getBoundingClientRect();
  if (r.top >= b.top && r.bottom <= b.bottom) return null;
  if (!card && r.top <= b.top && r.bottom >= b.bottom) return null;
  const s = sec.getBoundingClientRect();
  const sectionOut = s.bottom <= b.top || s.top >= b.bottom;
  const top = !card || (sectionOut && r.bottom - s.top + inset(body) <= b.height) ? topIn(body, sec) : topIn(body, card);
  return top - inset(body);
};
