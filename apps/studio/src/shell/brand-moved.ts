/**
 * The file's brand changed (#6009, choice 1 A), plugin only: the dialog Update file opens when a teammate, an agent or an
 * undo changed the brand in the file after this panel last read it. Nothing was written. "Load the file's brand" puts it
 * on screen, with an Undo; "Replace it" writes the brand on screen over it, after a saved version; Cancel does neither.
 *
 * LAYOUT AND DIALOG: the collision choice's (`collisions.ts`): modal, focus goes in as it opens, Escape and the scrim
 * cancel, Tab stays inside. Every string is DRAFT.
 */
import { subscribe } from '../state/store';
import type { BrandMoved } from '../write-adapter';
import { focusables, glyph, h, hook, trapTab } from './dom';

/** DRAFT copy (#6009). */
export const BRAND_MOVED_COPY = {
  title: "The file's brand changed",
  intro: "Someone, or an undo, changed this file's brand after Prism3 last read it. Nothing was written.",
  loadHint: "Load puts the file's brand on screen in place of yours. Undo reset brings yours back.",
  unreadable: "This version of Prism3 can't read the file's brand, so it can't be loaded here.",
  unsure: 'The file may have changed',
  unsureIntro: "Prism3 can't tell whether this file's variables and styles are still its saved brand's. Nothing was written.",
  variables: "The saved brand here may be an older one, so there's no Load. If someone else is updating this file, cancel and try again when they finish.",
  replaceHint: "Replace writes the brand on screen over the file's. A version is saved first, so the file's can be restored.",
  load: "Load the file's brand",
  replace: 'Replace it',
  cancel: 'Cancel',
  close: 'Close',
} as const;

export type BrandMovedLend = {
  /** The refusal to answer, or null while there is none. */
  readonly read: () => BrandMoved | null;
  readonly load: () => void;
  readonly replace: () => void;
  readonly cancel: () => void;
};

/** Mount the layer. The frame places it last, over everything. */
export const mountBrandMoved = (lend: BrandMovedLend, cleanups: (() => void)[]): { readonly layer: HTMLElement } => {
  const layer = hook(h('div', 'p3-bardlg-layer'), 'brand-moved-layer');
  let shown: BrandMoved | null = null;
  const button = (role: string, cls: string, label: string, run: () => void): HTMLButtonElement => {
    const b = hook(h('button', `p3-btn ${cls}`), role);
    b.type = 'button';
    b.textContent = label;
    b.onclick = run;
    return b;
  };
  const paint = (): void => {
    const now = lend.read();
    if (now === shown) return;
    shown = now;
    if (!now) { layer.replaceChildren(); return; }
    const scrim = h('div', 'p3-bardlg-scrim');
    scrim.dataset.still = 'true';
    const dlg = hook(h('div', 'p3-bardlg p3-upd'), 'brand-moved-dialog');
    dlg.setAttribute('role', 'dialog');
    dlg.setAttribute('aria-modal', 'true');
    const title = now.variables ? BRAND_MOVED_COPY.unsure : BRAND_MOVED_COPY.title;
    dlg.setAttribute('aria-label', title);
    dlg.tabIndex = -1;
    dlg.addEventListener('keydown', (e) => {
      trapTab(dlg, e);
      if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); lend.cancel(); }
    });
    const head = h('div', 'p3-bardlg-head');
    const x = button('brand-moved-x', 'p3-btn-ghost p3-btn-icon', '', lend.cancel);
    x.setAttribute('aria-label', BRAND_MOVED_COPY.close);
    x.append(glyph('x'));
    head.append(h('h2', 'p3-bardlg-title', title), x);
    const body = hook(h('div', 'p3-bardlg-col p3-upd-body'), 'brand-moved-body');
    for (const line of [now.variables ? BRAND_MOVED_COPY.unsureIntro : BRAND_MOVED_COPY.intro, now.loadable ? BRAND_MOVED_COPY.loadHint : now.variables ? BRAND_MOVED_COPY.variables : BRAND_MOVED_COPY.unreadable, BRAND_MOVED_COPY.replaceHint]) body.append(h('p', 'p3-sub', line));
    const foot = h('div', 'p3-bardlg-foot');
    foot.append(button('brand-moved-cancel', 'p3-btn-page', BRAND_MOVED_COPY.cancel, lend.cancel),
      button('brand-moved-replace', 'p3-btn-page', BRAND_MOVED_COPY.replace, lend.replace));
    if (now.loadable) foot.append(button('brand-moved-load', 'p3-btn-primary', BRAND_MOVED_COPY.load, lend.load));
    dlg.append(head, body, foot);
    scrim.onmousedown = (e) => { if (e.target === scrim) { e.preventDefault(); lend.cancel(); } };
    scrim.append(dlg);
    layer.replaceChildren(scrim);
    (focusables(dlg)[0] ?? dlg).focus({ preventScroll: true });
  };
  cleanups.push(subscribe('host', paint));
  cleanups.push(() => layer.replaceChildren());
  paint();
  return { layer };
};
