/**
 * ONE SHEET FOR THE COMPONENT SELECTED IN FIGMA (#4365 PR 3; #4882, build brief PR 11), in Docs: the strip that names the
 * component and draws its specs, the switch for the sections nobody has written, and the last draw's result. The strip and the
 * result stand at the top of Docs' own page (Q-DX5 A), and in a file that only uses the library (`library-docs.ts`).
 *
 * THE STRIP HOLDS STILL WHILE A SHEET IS DRAWN. The draw ends by selecting the new sheet, which is no component, so the strip goes
 * with it. A button that leaves while it has focus hands it to the result.
 *
 * New strings are DRAFT until the owner has read them on the built page.
 */
import type { SheetPick } from '../../../plugin/src/component-sheet-model';
import type { ActionState } from '../state/host-session';
import { h, hook, marked, pendingLabel, setBusy, switchEl } from './dom';

export type SheetLend = {
  /** `busy`: a write holds the file, this one's or another's. */
  readonly read: () => { readonly state: ActionState; readonly busy: boolean };
  readonly draw: () => void;
  /** What is selected, and whether anything on screen shows it, which asks for it. */
  readonly pick: () => SheetPick | null;
  readonly watch: (on: boolean) => void;
};
type Part = { readonly el: HTMLElement; readonly paint: () => void };

export const SHEET_COPY = {
  busy: 'Drawing the sheet',
  /** #4365, Q4365.4 A: on by default. #4882 (Q-DX10 A): the design's name. DRAFT wording. */
  unwritten: 'Sections that need an author',
  unwrittenDesc: 'Turned off, the sheet says how many it leaves out. Anything somebody wrote stays.',
  /** #4882 (PR 11), DRAFT for the owner, after the design's own words. */
  strip: 'Selected in Figma',
  selected: (name: string): string => `Selected: ${name}`,
  draw: (name: string): string => `Draw specs for ${name}`,
  /** Where it is from, and how its docs stand (`status`), or else whether this page has its sheet. */
  about: (p: NonNullable<SheetPick['picked']>, leaveOut: boolean, status: string | null): string => [
    p.ours ? (p.library ? 'From a Prism3 library.' : 'Built by Prism3.') : `Not a Prism3 component. Its specs are drawn from its layers${leaveOut ? '.' : '; sections nobody has written read “Needs an author”.'}`,
    status ?? (p.drawn ? 'Specs drawn on this page. Drawing again replaces them, and keeps what somebody changed.' : 'Specs not drawn on this page.'),
  ].join(' '),
} as const;

/** The last draw's result, said once. */
export const sheetResult = (lend: SheetLend): Part => {
  const el = hook(h('p', 'p3-upd-summary', ''), 'docs-sheet-result');
  el.setAttribute('aria-live', 'polite');
  return { el, paint: () => {
    const { state } = lend.read(), v = state && state !== 'pending' ? state : null, said = v ? `${v.headline}. ${v.summary}` : '';
    if (el.dataset.said !== said) { el.dataset.said = said; el.replaceChildren(...marked(said)); }   // unchanged words are not announced again
    el.hidden = !v;
  } };
};

/** Q4365.4 A: whether a sheet shows the sections nobody has written. Kept in the file, as every choice in Docs is. `off`: why it can't
 *  be saved now, '' where the file's settings aren't read yet. */
export const unwrittenSwitch = (leaveOut: () => boolean, off: () => string | null, save: (leaveOut: boolean) => void): Part & { readonly desc: HTMLElement } => {
  const el = h('div', 'p3-docs-cardrow'), gaps = switchEl('docs-sheet-unwritten', SHEET_COPY.unwritten, (on) => save(!on));
  el.append(h('p', 'p3-sub', SHEET_COPY.unwritten), gaps.el);
  return { el, desc: h('p', 'p3-sub', SHEET_COPY.unwrittenDesc), paint: () => {
    const held = off();
    gaps.set(!leaveOut());
    gaps.el.disabled = held !== null;
    if (held) gaps.el.title = held; else gaps.el.removeAttribute('title');
  } };
};

/** The strip. `after`: what takes the focus of a button that goes; it is painted first. `status`: how the docs of a component this
 *  file builds stand, by the id Docs lists it under. */
export const selectionStrip = (lend: SheetLend, leaveOut: () => boolean, after: () => HTMLElement, level: 'h2' | 'h3' = 'h3', status?: (lead: string) => string): Part => {
  const el = hook(h('section', 'p3-docs-card p3-docs-strip'), 'docs-strip');
  el.setAttribute('aria-label', SHEET_COPY.strip);
  const name = hook(h(level, 'p3-lsec-title', ''), 'docs-strip-name'), about = hook(h('p', 'p3-sub', ''), 'docs-strip-about');
  const go = hook(h('button', 'p3-btn p3-btn-page'), 'docs-strip-draw');
  go.type = 'button';
  go.onclick = () => { if (go.getAttribute('aria-disabled') !== 'true') lend.draw(); };
  el.append(name, about, go);
  let shown: SheetPick['picked'] = null, drawn: string | null = null;
  return { el, paint: () => {
    const { state, busy } = lend.read(), pending = state === 'pending';
    if (!pending) shown = lend.pick()?.picked ?? null;
    if (!shown && el.contains(document.activeElement)) { const to = after(); to.tabIndex = -1; to.focus({ preventScroll: true }); }
    el.hidden = !shown;
    if (!shown) return;
    const said = [SHEET_COPY.selected(shown.name), SHEET_COPY.about(shown, leaveOut(), shown.lead && status ? status(shown.lead) : null)];
    [name, about].forEach((n, i) => { if (n.textContent !== said[i]) n.textContent = said[i]; });
    if (drawn !== shown.name) { drawn = shown.name; go.replaceChildren(pendingLabel(SHEET_COPY.draw(shown.name), SHEET_COPY.busy)); }
    setBusy(go, pending);
    if (!pending && busy) go.setAttribute('aria-disabled', 'true');   // another write is out: unavailable, not busy
  } };
};
