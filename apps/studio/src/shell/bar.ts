/**
 * The top bar's controls (UI redesign S13.1, owner decisions G18 A and N-2 A; reduced by #2909 IA v2): the brand
 * switcher and its menu, then, in the plugin, Update file, the one global action (Q668 A). The Agent toggle left it for the
 * rail (#5866). On both hosts since Q2909.9 A the bar sits beside the rail (`rail.ts`): the mark, Contrast,
 * Theme, Activity, Docs and Export left it for the rail, the Theme area and the drawer, and Export's content is the Export area's page. The web's
 * bar holds the brand switcher alone. Until S13.1 `main.ts`'s `renderBar` drew these into the frame's bar slot in the
 * legacy stylesheet, pinned light; they are the chrome's now, in both themes.
 *
 * WHAT `main.ts` STILL OWNS, AND LENDS (`BarLend`). The brand-load rules (the overwrite confirm, `loadBrand` and its
 * origin, the design.md validation by engine acceptance) and the export model (`export-settings.ts` and the downloads)
 * stay where they are, with their state. The bar reads a view of that state (`read`, and `exportView` while the Export
 * area is open) and calls the lent actions, each of which is the body the old control ran. Each action ends by telling
 * the store's `bar` topic, which this subscribes to and repaints from, as the shell repaints from every topic (plan
 * §3.10). So nothing here names a legacy repaint tier, and `test-shell-imports.ts` holds that. It cannot see inside a
 * lent body (its header says so): "Add a brand…" is `main.ts`'s, and it opens Start in its add mode (#5345 step 2), leaving
 * the brand and its origin in place until a path is chosen.
 *
 * NOTHING IS LENT AS A NODE. The plugin's Pages menu, the last one, went with the old Style guide page in H12 (#2289,
 * owner PG1 A); the Figma menu, the bar's Apply Theme and its prune review went with #2998, after #2909 moved them into
 * Update file (its Clean up tab holds the prune's preview).
 *
 * KEYBOARD (the brand menu): the switcher opens it on a click, Enter, Space or Arrow Down, with focus on the current
 * brand (or the first item); Arrow keys, Home and End move between its items; Escape closes it back to the switcher;
 * Tab moves through it in order, and past its last control closes it (#6326). The menu holds a form (the import box), so it is
 * a group of controls, not a `menu` role.
 *
 * A REPAINT KEEPS FOCUS. Every repaint redraws the menu and the Export page whole, as `renderBar` did; the control that
 * had focus is found again by its hook and its place among the controls with that hook, and focused again.
 */
import { subscribe } from '../state/store';
import { SAVE_FIRST } from '../state/leave-guard';
import { RESET_COPY } from '../state/reset-brand';
import { glyph, h, hook, isLeaving, leave, pageHead, setBusy, tabMenu, tile, unleave } from './dom';
import { must } from '../must';
import { afterFrame } from '../ui/next-task';

/** The brand menu's state, read from `main.ts` on every repaint. */
export type BarView = {
  readonly brand: { readonly name: string; readonly hex: string };
  readonly menuOpen: boolean;
  /** #5345 step 2: the brands in this file (the main brand, then each added brand), `current` the one the previewed mode
   *  belongs to. Empty on an empty file (no brand has been chosen yet), which lists none and offers no "Add a brand…". */
  readonly brands: readonly { readonly key: string; readonly label: string; readonly hex: string; readonly current: boolean; readonly desc: string }[];
  /** A "New project…" waiting on the overwrite confirm (#160, #722, #1033), beneath that item. `text` is `main.ts`'s sentence,
   *  which names both origins. `failed` (#6258): the last of its two downloads pressed made no file. */
  readonly confirm: { readonly text: string; readonly failed: boolean } | null;
  /** Whether the Export area's content is drawn: while the area is open (`main.ts`). */
  readonly exportOpen: boolean;
  /** #2879: a home shows in place of the studio (`shell/home.ts`). The bar then names it, the library's name with its
   *  "Library file" badge or "No brand", and carries no brand control: no brand switcher and no Update file, since there
   *  is no brand in the file to switch or write. Null for the studio. */
  readonly home: { readonly name: string; readonly badge: string | null } | null;
  /** #1037: Undo load, offered after a load replaced unsaved edits, until the next edit or load. `hint` names the
   *  brand it puts back. Null when there is nothing to undo. #4808: Reset offers the same one step back, `by` saying
   *  which put the brand there: a load's Undo stands by the brand, a reset's takes Reset's place (#5866). */
  readonly undo: { readonly hint: string; readonly by: 'load' | 'reset' } | null;
  /** #4808: Reset to the last save, offered while the brand differs from it (`state/reset-brand.ts` `canReset`). */
  readonly canReset: boolean;
};

/** One block of the export dialog's right column, in order. */
export type ExportBlock =
  | { readonly kind: 'cap'; readonly text: string }
  | { readonly kind: 'files'; readonly text: string; readonly title?: string }
  | { readonly kind: 'note'; readonly text: string; readonly hook?: string }
  | { readonly kind: 'previews'; readonly files: readonly { readonly name: string | null; readonly text: string }[] };

/** The Export area's content (#723, the export dialog's until #2909), derived by `main.ts` from `export-settings.ts`
 *  while the area is open. */
export type ExportView = {
  readonly artifacts: readonly { readonly id: string; readonly label: string; readonly on: boolean }[];
  readonly desc: string;
  readonly settings: readonly {
    readonly key: string; readonly label: string; readonly desc: string;
    readonly options: readonly { readonly value: string; readonly label: string; readonly on: boolean }[];
  }[];
  /** Said when the artifact has no settings. */
  readonly none: string | null;
  readonly right: readonly ExportBlock[];
  /** The page's one action. `busy` while its file is being made, `failed` when it could not be (#5913 Q1). */
  readonly go: { readonly text: string; readonly off: string | null; readonly busy: boolean; readonly failed: boolean };
};

/** What the old controls ran, each ending in the store's `bar` topic. */
export type BarActions = {
  readonly toggleMenu: () => void;
  readonly closeMenu: () => void;
  /** #5345 step 2: preview a brand of this file, at its first appearance (`key` is that mode). */
  readonly brand: (key: string) => void;
  /** "Add a brand…": opens Start in its add mode. */
  readonly addBrand: () => void;
  /** "New project…": replaces what is open, through the overwrite confirm. */
  readonly newProject: () => void;
  readonly replace: () => void;
  readonly cancelReplace: () => void;
  /** #3982: the confirm's downloads, the Export area's design.md and token set. Neither closes the confirm. */
  readonly saveBrief: () => void;
  readonly saveTokens: () => void;
  /** #1037: put back the brand the last load replaced; #4808: or the edits the last reset dropped. */
  readonly undoLoad: () => void;
  /** #4808: the levers back to the last save (the plugin's last Apply, the web's last load or import), at once. */
  readonly reset: () => void;
  readonly toggleExport: () => void;
  readonly closeExport: () => void;
  readonly artifact: (id: string) => void;
  readonly setting: (key: string, value: string) => void;
  readonly download: () => void;
};

export type BarLend = {
  readonly read: () => BarView;
  readonly exportView: () => ExportView;
  readonly act: BarActions;
};

/** The shell's nodes the bar places, the same nodes every time. */
export type BarPlaced = {
  /** Update file, the plugin's one global action (Q668 A); null on the web, which has no file to write (Q2909.9 A). */
  readonly update: HTMLElement | null;
  /** Export's area: while it is open, the export content is drawn here, as a page, not over the panel. */
  readonly exportPage: HTMLElement;
};

/** Mount the bar's controls into `host` (the frame's bar slot). Returns the node, which is the `brand-bar` chrome
 *  surface `main.ts` declares. */
export const mountBar = (lend: BarLend, placed: BarPlaced, cleanups: (() => void)[]): HTMLElement => {
  const { act } = lend;
  const root = hook(h('div', 'p3-bar-main'), 'bar-main');

  // ── the brand switcher and its menu ──────────────────────────────────────────────────────────────
  const brandWrap = h('div', 'p3-popwrap p3-brandwrap');
  const sel = hook(h('button', 'p3-brand'), 'brand-switcher');
  sel.type = 'button';
  sel.setAttribute('aria-controls', 'p3-brand-menu');
  // The swatch is the brand's color, so it is brand content: `data-content` marks it, and its inline background is
  // the one runtime value the chrome may carry.
  const sw = h('span', 'p3-swatch');
  const dot = h('span');
  dot.setAttribute('data-content', '');
  sw.append(dot);
  const name = h('span', 'p3-brand-name');
  sel.append(sw, name, glyph('chev'));
  sel.onclick = (e) => { e.stopPropagation(); act.toggleMenu(); };
  sel.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' && !lend.read().menuOpen) { e.preventDefault(); act.toggleMenu(); }
  });
  // #6325: the replace question is drawn into the menu on every repaint, and a region put in with its words already in it is
  // not heard. So its words are said by this one, which stays.
  const asked = hook(h('span', 'p3-sr p3-live'), 'brand-menu-asked');
  asked.setAttribute('role', 'status');
  brandWrap.append(sel, asked);

  // #2879: a home's name, and its badge, in place of the brand switcher. Text, not a control.
  const homeName = hook(h('div', 'p3-homename'), 'home-name');
  const homeNameText = h('span', 'p3-homename-text');
  const homeBadge = hook(h('span', 'p3-homename-badge'), 'home-badge');
  homeName.append(homeNameText, homeBadge);

  // #1037: Undo load, beside the switcher while it is offered. A button that stays until the next edit, not a toast that
  // times out and can vanish before it is reached. "Undo load" is APPROVED wording (owner decision Q-BK2 A).
  const undo = hook(h('button', 'p3-btn p3-btn-page'), 'undo-load');
  undo.type = 'button';
  undo.textContent = 'Undo load';
  undo.onclick = () => act.undoLoad();

  // #5866 (owner decisions, 2026-12-22, Q5866.5 A to Q5866.7 A): Reset to last save, a boxed button, just before Updates in the
  // plugin and beside the brand switcher on the web, which has no Updates. Tabler's Restore; `aria-disabled` while nothing
  // differs from the last save, so it keeps its place, its tab stop and its tooltip. It resets at once, and is then "Undo
  // reset" until the next edit or load: ONE button in one place, so focus stays on it. The words (`RESET_COPY`) are APPROVED.
  // Above the narrow tier Undo draws its words, in a small window its glyph. `start`: beside the switcher its tooltip hangs
  // from its left edge, as a left-side tile's does.
  const besideUpdates = !!placed.update;
  const reset = tile('bar-reset', null, !besideUpdates);
  reset.btn.classList.add('p3-bar-reset');
  const undoWord = h('span', 'p3-bar-word', RESET_COPY.undo);
  undoWord.setAttribute('aria-hidden', 'true');
  reset.btn.insertBefore(undoWord, reset.tip);
  let undoes: boolean | null = null;
  // One gesture does one thing, and only what the button said when it began. A press takes focus before it clicks, so a
  // field's uncommitted value commits in between and can turn Undo into Reset, or a disabled Reset on; a key held on
  // Enter clicks again at every repeat; and a double-click's second click lands on whichever of the two the first left.
  let pressed: string | null = null;
  const says = (): string => (reset.btn.getAttribute('aria-disabled') === 'true' ? 'off' : String(undoes));
  reset.btn.addEventListener('pointerdown', () => { pressed = says(); });
  reset.btn.addEventListener('keydown', (e) => { if (e.repeat && e.key === 'Enter') e.preventDefault(); });
  reset.btn.onclick = (e) => {
    const said = e.detail ? pressed : null;
    pressed = null;
    if (says() === 'off' || e.detail > 1 || (said !== null && said !== says())) return;
    if (undoes) act.undoLoad();
    else act.reset();
  };
  const paintReset = (v: BarView): void => {
    const undoing = v.undo?.by === 'reset' ? v.undo : null;
    if (undoes !== !!undoing) {
      undoes = !!undoing;
      reset.btn.dataset.p3 = undoes ? 'undo-reset' : 'bar-reset';
      reset.btn.dataset.undo = String(undoes);
      reset.mark.replaceChildren(glyph(undoes ? 'undo' : 'reset'));
      undoWord.hidden = !undoes;
    }
    const name = undoing ? `${RESET_COPY.undo}. ${undoing.hint}` : RESET_COPY.item;
    if (reset.btn.getAttribute('aria-label') !== name) { reset.btn.setAttribute('aria-label', name); reset.tip.textContent = name; }
    // #4808: its state follows every edit (the `brand` and `identity` topics land here, not in `paint`), written only when it
    // changes, as the name is.
    const off = undoing || v.canReset ? null : 'true';
    if (reset.btn.getAttribute('aria-disabled') !== off) {
      if (off) reset.btn.setAttribute('aria-disabled', off);
      else reset.btn.removeAttribute('aria-disabled');
    }
  };

  // ── paint ──────────────────────────────────────────────────────────────────────────────────────
  let wasOpen = false;
  /** The Export area's content as built, and what it was built from (A10). */
  let expNode: HTMLElement | null = null;
  let expKey = '';
  const paintBrand = (v: BarView): void => {
    dot.style.background = v.brand.hex;
    // Only when it differs (#2487 A9): a same-value write still replaces the text node, and the frame's observer then
    // re-measures the whole bar, which every brand repaint (a slider's every step) did.
    if (name.textContent !== v.brand.name) name.textContent = v.brand.name;
    paintReset(v);
  };
  const paint = (): void => {
    const v = lend.read();
    const focused = document.activeElement instanceof HTMLElement && (root.contains(document.activeElement) || placed.exportPage.contains(document.activeElement)) ? document.activeElement : null;
    const again = focused ? findAgain(focused.closest('[data-p3="export-page"]') ? placed.exportPage : root, focused) : null;

    paintBrand(v);
    sel.setAttribute('aria-expanded', String(v.menuOpen));
    // #3207: open, the menu is drawn afresh (a leaving one goes at once); closed, the one drawn leaves through its exit.
    for (const m of brandWrap.querySelectorAll<HTMLElement>(':scope > [data-p3="brand-menu"]')) if (v.menuOpen) { unleave(m); m.remove(); } else leave(m);
    if (v.menuOpen) brandWrap.append(brandMenu(v));
    const asks = v.menuOpen ? v.confirm?.text ?? '' : '';
    if (asked.textContent !== asks) asked.textContent = asks;

    if (v.home) {
      if (homeNameText.textContent !== v.home.name) homeNameText.textContent = v.home.name;
      homeBadge.textContent = v.home.badge ?? '';
      homeBadge.hidden = !v.home.badge;
    }
    // #2909 (round 4): the brand, then Update file, the one global action, in the plugin. The shell's nodes are placed, never
    // re-minted, so one that holds focus keeps it.
    const loaded = v.undo?.by === 'load' ? v.undo : null;
    if (loaded && undo.title !== loaded.hint) {
      undo.title = loaded.hint;
      undo.setAttribute('aria-label', `Undo load. ${loaded.hint}`);
    }
    // #5866: Reset stands by Updates where there is one, else by the brand.
    const order: (HTMLElement | null)[] = v.home ? [homeName, spacer]
      : besideUpdates ? [brandWrap, loaded ? undo : null, spacer, reset.btn, placed.update] : [brandWrap, reset.btn, loaded ? undo : null, spacer];
    const want = order.filter((n): n is HTMLElement => !!n);
    if (want.length !== root.children.length || want.some((n, i) => root.children[i] !== n)) root.replaceChildren(...want);

    // The Export content is rebuilt only when what it shows changes (#2487 A10). Rebuilt on every `host`, `origin` or
    // `bar` notification, the import box's caret jumped to the end, an IME composition broke and the preview's scroll
    // reset. The import text is left out of the key: typing stores it without a repaint, so the box already shows it,
    // and a text set from elsewhere (an uploaded file) is written into the box in place.
    const ev = v.exportOpen ? lend.exportView() : null;
    const key = ev ? JSON.stringify([ev, v.confirm]) : '';
    if (!ev) { expNode = null; expKey = ''; }
    else if (!expNode || key !== expKey) { expNode = exportPage(ev, v); expKey = key; }
    // (No text sets from elsewhere since the menu's import box went with #5345 step 2.)
    // #2909: Export is an area: its content is drawn into the area's page.
    const page = expNode ? [expNode] : [];
    if (page.length !== placed.exportPage.children.length || page.some((n, i) => placed.exportPage.children[i] !== n)) placed.exportPage.replaceChildren(...page);

    // Focus: the menu, back on the control that had it, or, as the menu opens, on its current brand.
    const justOpened = v.menuOpen && !wasOpen;
    wasOpen = v.menuOpen;
    if (justOpened) {
      const items = menuItems(brandWrap);
      (items.find((i) => i.getAttribute('aria-current') === 'true') ?? items[0] ?? sel).focus();
    } else if (focused && (!focused.isConnected || isLeaving(focused))) {
      // Redrawn: the same control again, or, when the menu closed under it (gone, or leaving: #3207), the switcher that opened it.
      const back = again?.() ?? null;
      if (back && !isLeaving(back)) back.focus({ preventScroll: true });
      // #6325: Cancel goes with the question it answered, so focus returns to the item that asked it.
      else (v.menuOpen ? menuItems(brandWrap).pop() ?? sel : sel).focus({ preventScroll: true });
    } else if (focused && document.activeElement !== focused) focused.focus({ preventScroll: true });
  };
  const spacer = h('span', 'p3-spacer');
  // ── the brand menu ───────────────────────────────────────────────────────────────────────────────
  const brandMenu = (v: BarView): HTMLElement => {
    const menu = hook(h('div', 'p3-menu p3-brandmenu'), 'brand-menu');
    menu.id = 'p3-brand-menu';
    // No Modes section (owner decision 2026-10-01, #1943): Brand › Modes is the one place modes are edited.
    // #5345 step 2: this file's brands, then "Add a brand…" and "New project…". The examples left the menu (Start opens one as
    // a new project), and so did the design.md import (Start takes it). Every word here is the owner's DRAFT list (comment 7795302498).
    if (v.brands.length) {
      menu.append(h('div', 'p3-menu-cap', 'Brands in this file'));
      for (const br of v.brands) {
        const b = hook(h('button', 'p3-menu-item'), 'brand-menu-brand');
        b.type = 'button';
        if (br.current) b.setAttribute('aria-current', 'true');
        b.dataset.brand = br.label;
        const s = h('span', 'p3-swatch p3-swatch-sm');
        const d = h('span');
        d.setAttribute('data-content', '');
        d.style.background = br.hex;
        s.append(d);
        const label = h('span', 'p3-menu-twoline');
        label.append(h('span', 'p3-menu-label', br.label), hook(h('span', 'p3-menu-desc', br.desc), 'brand-menu-brand-desc'));
        b.append(s, label);
        b.onclick = () => act.brand(br.key);
        menu.append(b);
      }
      menu.append(h('div', 'p3-menu-div'));
      // #3553 Q-UI8 A: the vendored icons, not text glyphs ("+", "↑"), as Add brand color draws its plus.
      const add = hook(h('button', 'p3-menu-item'), 'brand-menu-add');
      add.append(glyph('plus'), h('span', 'p3-menu-label', 'Add a brand…'));
      add.type = 'button';
      add.onclick = () => act.addBrand();
      menu.append(add);
    }
    const np = hook(h('button', 'p3-menu-item'), 'brand-menu-new-project');
    np.append(h('span', 'p3-menu-label', 'New project…'));
    np.type = 'button';
    np.onclick = () => act.newProject();
    menu.append(np);
    // Beneath the item it belongs to, so the sentence sits where the click was.
    if (v.confirm) menu.append(confirmBox(v.confirm));
    menu.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); act.closeMenu(); sel.focus(); return; }
      if (!(e.target instanceof HTMLElement) || !e.target.matches('.p3-menu-item')) return;
      const list = menuItems(brandWrap);
      const i = list.indexOf(e.target as HTMLButtonElement);
      let to: HTMLButtonElement | undefined;
      if (e.key === 'ArrowDown') to = list[(i + 1) % list.length];
      else if (e.key === 'ArrowUp') to = list[(i - 1 + list.length) % list.length];
      else if (e.key === 'Home') to = list[0];
      else if (e.key === 'End') to = list[list.length - 1];
      if (to) { e.preventDefault(); to.focus(); }
    });
    return menu;
  };

  /** A download that made no file (#5913 Q1): the words Export and the replace question share. DRAFT. */
  const failedLine = (role: string): HTMLElement => {
    const line = hook(h('p', 'p3-export-failed'), role);
    line.setAttribute('role', 'alert');
    line.append(glyph('warn'), h('span', 'p3-errstrip-text', 'Couldn’t make this file. Nothing was downloaded.'));
    return line;
  };

  /** The overwrite confirm (#160, #722, #1033): its sentence, the two downloads (#3982, Q-WS1 A), then Replace brand
   *  and Cancel. A download leaves the confirm as it is: the designer saves, then answers. */
  const confirmBox = ({ text, failed }: NonNullable<BarView['confirm']>): HTMLElement => {
    const box = h('div', 'p3-confirm');
    box.append(hook(h('p', 'p3-confirm-line', text), 'overwrite-confirm'));
    const save = h('div', 'p3-confirm-row');
    for (const [label, hk, run] of [
      [SAVE_FIRST.brief, 'overwrite-save-brief', act.saveBrief],
      [SAVE_FIRST.tokens, 'overwrite-save-tokens', act.saveTokens],
    ] as const) {
      const b = hook(h('button', 'p3-btn p3-btn-page'), hk);
      b.append(glyph('download'), h('span', 'p3-btn-label', label));
      b.type = 'button';
      b.onclick = () => run();
      save.append(b);
    }
    box.append(save);
    // #6258: under the button pressed, and above the one that loses the work.
    if (failed) box.append(failedLine('overwrite-failed'));
    const row = h('div', 'p3-confirm-row');
    const rep = hook(h('button', 'p3-btn p3-btn-primary', 'Replace brand'), 'overwrite-replace');
    rep.type = 'button';
    rep.onclick = () => act.replace();
    const can = hook(h('button', 'p3-btn p3-btn-page', 'Cancel'), 'overwrite-cancel');
    can.type = 'button';
    can.onclick = () => act.cancelReplace();
    row.append(rep, can);
    box.append(row);
    return box;
  };

  // ── the Export area ────────────────────────────────────────────────────────────────────────────
  /** The Export area's page (#723; the export dialog's content until #2909, without its scrim, Close, Cancel and modal
   *  trap): the artifact, its settings, then the files and a preview, and the action (no import since #3910). */
  const exportPage = (x: ExportView, v: BarView): HTMLElement => {
    const dlg = hook(h('section', 'p3-bardlg p3-export-page'), 'export-page');
    dlg.setAttribute('aria-labelledby', 'p3-export-page-h');
    const h1 = h('h1', undefined, 'Export');
    h1.id = 'p3-export-page-h';
    // Two columns: the settings on the left, what they produce on the right (#720's verify item: a preview you have
    // to scroll to is not a preview). One column at narrow widths, the preview after the settings.
    const body = h('div', 'p3-bardlg-body p3-export-body');
    body.id = 'p3-export-body';
    body.setAttribute('role', 'tabpanel');
    const left = h('div', 'p3-bardlg-col');
    const right = h('div', 'p3-bardlg-col p3-export-out');
    // #3553 Q-UI11 A: "which kind of output" is Documentation's switcher here too, a row of underline tabs (it was a
    // segmented control, which at the plugin's 380 ran past the panel's edge, M8). Every width: the three fit 380.
    const seg = h('div', 'p3-tabs p3-export-tabs');
    seg.setAttribute('role', 'tablist');
    seg.setAttribute('aria-label', 'Export');
    const tabs = x.artifacts.map((a) => {
      const b = hook(h('button', 'p3-tab', a.label), 'export-artifact');
      b.type = 'button';
      b.id = `p3-export-tab-${a.id}`;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(a.on));
      b.tabIndex = a.on ? 0 : -1;
      b.setAttribute('aria-controls', 'p3-export-body');
      b.onclick = () => act.artifact(a.id);
      return b;
    });
    seg.append(...tabs);
    // The panel is named by its selected tab, as Documentation's is (`p3-docs-tab-…`), so a screen reader reads its kind.
    const on = x.artifacts.find((a) => a.on);
    if (on) body.setAttribute('aria-labelledby', `p3-export-tab-${on.id}`);
    seg.addEventListener('keydown', (e) => {
      const i = tabs.indexOf(e.target as HTMLButtonElement);
      const to = i < 0 ? -1 : e.key === 'ArrowRight' ? (i + 1) % tabs.length : e.key === 'ArrowLeft' ? (i - 1 + tabs.length) % tabs.length
        : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1;
      if (to < 0) return;
      e.preventDefault();
      act.artifact(must(x.artifacts[to], `artifact ${to}`).id);
      // The page is drawn again for the new artifact; the key moves focus with the selection, as Documentation's tabs do.
      // #4465: on the task after the frame, never inside its callback: focus() scrolls an off-screen control into view.
      afterFrame(() => document.querySelector<HTMLElement>('[data-p3="export-artifact"][aria-selected="true"]')?.focus());
    });
    const menu = tabMenu('export-select', 'Export', x.artifacts, (id) => act.artifact(id as (typeof x.artifacts)[number]['id']));
    if (on) menu.set(on.id);
    dlg.append(pageHead(h1, seg, menu.el));
    left.append(h('p', 'p3-bardlg-desc', x.desc));
    if (x.settings.length) {
      left.append(h('div', 'p3-menu-div'));
      // #3337: the settings are one list, a grid at the row rhythm (`.p3-export-sets`).
      const sets = h('div', 'p3-export-sets');
      for (const s of x.settings) {
        const row = h('div', 'p3-export-set');
        const lab = h('div', 'p3-export-lab', s.label);
        lab.id = `p3-export-lab-${s.key}`;
        row.append(lab);
        const sseg = h('div', 'p3-seg p3-export-oseg');
        sseg.dataset.key = s.key;   // #3553 Q-UI7 A: the Token names options alone are set in mono (`chrome.css`)
        // #4221: a radio group named by its label, one Tab stop, the arrow keys between options, as the levers' choices
        // are (`lever-kit.ts` `choice`). It was a pair of toggle buttons, so "Off" read as pressed.
        sseg.setAttribute('role', 'radiogroup');
        sseg.setAttribute('aria-labelledby', lab.id);
        const opts = s.options.map((o) => {
          const b = hook(h('button', 'p3-seg-tab', o.label), 'export-setting');
          b.type = 'button';
          b.setAttribute('role', 'radio');
          b.setAttribute('aria-checked', String(o.on));
          b.tabIndex = o.on ? 0 : -1;
          b.onclick = () => { if (!o.on) act.setting(s.key, o.value); };
          return b;
        });
        if (!s.options.some((o) => o.on) && opts[0]) opts[0].tabIndex = 0;
        sseg.append(...opts);
        sseg.addEventListener('keydown', (e) => {
          const i = opts.indexOf(e.target as HTMLButtonElement);
          const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
          if (i < 0 || !step) return;
          e.preventDefault();
          opts[(i + step + opts.length) % opts.length]?.click();
          // The page is drawn again for the new setting; focus follows the selection, as the artifact tabs' keys do.
          // #4465: after the frame, as the artifact tabs' focus is, since focus() can scroll.
          afterFrame(() => document.querySelector<HTMLElement>(`.p3-export-oseg[data-key="${CSS.escape(s.key)}"] [aria-checked="true"]`)?.focus());
        });
        row.append(sseg, h('p', 'p3-bardlg-note', s.desc));
        sets.append(row);
      }
      left.append(sets);
    } else if (x.none) left.append(h('p', 'p3-bardlg-note', x.none));
    for (const blk of x.right) {
      if (blk.kind === 'cap') right.append(h('div', 'p3-menu-cap', blk.text));
      else if (blk.kind === 'files') { const p = h('p', 'p3-export-files', blk.text); if (blk.title) p.title = blk.title; right.append(p); }
      else if (blk.kind === 'note') { const p = h('p', 'p3-bardlg-note', blk.text); if (blk.hook) hook(p, blk.hook); right.append(p); }
      else {
        // One block per file, its name above it: the text has to stay the bytes the download writes.
        const box = h('div', 'p3-export-prevs');
        for (const f of blk.files) {
          if (f.name !== null) box.append(h('div', 'p3-export-pname', f.name));
          // A scroll region, so it is a Tab stop (and in the trap's list) rather than one Chromium adds behind its back.
          const pre = hook(h('pre', 'p3-export-pre', f.text), 'export-preview');
          pre.tabIndex = 0;
          box.append(pre);
        }
        right.append(box);
      }
    }
    body.append(left, right);
    dlg.append(body);
    const foot = h('div', 'p3-bardlg-foot');
    const go = hook(h('button', 'p3-btn p3-btn-primary'), 'dialog-confirm');
    go.type = 'button';
    // DRAFT words (#5484 Q-EX4 A), all three. Busy, it keeps its focus and says so, as a write's control does (`setBusy`).
    if (x.go.busy) { go.append(h('span', 'p3-spin'), h('span', 'p3-btn-label', 'Preparing…')); setBusy(go, true); }
    else go.append(glyph('download'), h('span', 'p3-btn-label', x.go.text));
    if (x.go.failed) {
      const line = failedLine('export-failed');
      const again = hook(h('button', 'p3-btn p3-btn-ghost p3-deplink', 'Try again'), 'export-again');
      again.type = 'button';
      // It leaves with its line as the file is made again, so the focus it holds goes to Download, which stays.
      again.onclick = () => { go.focus({ preventScroll: true }); act.download(); };
      foot.append(line, again);
    }
    if (x.go.off) { go.disabled = true; go.title = x.go.off; }
    go.onclick = act.download;
    foot.append(go);
    dlg.append(foot);
    // No Import here (#3910, owner direction 2026-11-17): importing a brief is the brand menu's, not Export's.
    return dlg;
  };

  // ── dismissal, bound once ────────────────────────────────────────────────────────────────────────
  const onDown = (e: MouseEvent): void => {
    if (lend.read().menuOpen && !brandWrap.contains(e.target as Node)) act.closeMenu();
  };
  // #6326: focus moving on closes it too, as the Appearance and More menus close, so it never covers what has focus. A repaint
  // that redraws the menu moves focus only within it.
  const onFocus = (e: FocusEvent): void => { if (lend.read().menuOpen && !brandWrap.contains(e.target as Node)) act.closeMenu(); };
  document.addEventListener('mousedown', onDown);
  document.addEventListener('focusin', onFocus);
  cleanups.push(() => { document.removeEventListener('mousedown', onDown); document.removeEventListener('focusin', onFocus); });
  cleanups.push(subscribe('bar', paint), subscribe('host', paint), subscribe('origin', paint));
  cleanups.push(subscribe('brand', () => paintBrand(lend.read())), subscribe('identity', () => paintBrand(lend.read())));
  paint();
  return root;
};

/** The brand menu's items, in order, as keyboard moves between them. */
const menuItems = (wrap: HTMLElement): HTMLButtonElement[] =>
  [...wrap.querySelectorAll<HTMLButtonElement>('[data-p3="brand-menu"] .p3-menu-item')].filter((b) => !b.disabled);

/** A way to find `n` again after a repaint: the same hook, at the same place among the controls with that hook. */
const findAgain = (root: HTMLElement, n: HTMLElement): (() => HTMLElement | null) | null => {
  const role = n.getAttribute('data-p3');
  if (!role) return null;
  const at = [...root.querySelectorAll(`[data-p3="${role}"]`)].indexOf(n);
  return () => (root.querySelectorAll<HTMLElement>(`[data-p3="${role}"]`)[at] ?? null);
};
