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
import { BRANDS_COPY } from '../state/file-brands';
import { glyph, h, hook, isLeaving, leave, pageHead, setBusy, solidGlyph, tile, unleave } from './dom';
import { LEVELS } from './message-cards';
import { must } from '../must';
import { infoTip } from '../ui/lever-kit';
import { afterFrame } from '../ui/next-task';

/** The brand menu's state, read from `main.ts` on every repaint. */
/** #5484, Q-MS7 A. DRAFT. */
export const BAR_SAVED = { yes: 'Saved', no: 'Not saved', why: 'Not saved, show the message' } as const;
export type BarView = {
  readonly brand: { readonly name: string; readonly hex: string };
  /** No brand has been chosen yet: an empty file, or the web's first visit. */
  readonly none: boolean;
  /** Whether this browser holds the brand as it is (#5484, Q-MS7 A). Null in the plugin, whose brand is the file's. */
  readonly saved: boolean | null;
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
   *  which put the brand there: a load's Undo, and a removed brand's (#4472), stands by the brand, a reset's takes Reset's place (#5866). */
  readonly undo: { readonly hint: string; readonly by: 'load' | 'reset' | 'remove' } | null;
  /** #4808: Reset to the last save, offered while the brand differs from it (`state/reset-brand.ts` `canReset`). */
  readonly canReset: boolean;
};

/** One download on the Export page: what it is, who it is for, and its button. */
export type ExportRow = {
  readonly id: string;
  readonly name: string;
  readonly desc: string;
  /** The file it downloads, as the browser will name it; null when there is none. */
  readonly file: string | null;
  readonly note: { readonly text: string; readonly hook: string } | null;
  /** The token files' settings, with the files they make and a sample. */
  readonly options: {
    readonly settings: readonly {
      readonly key: string; readonly label: string; readonly desc: string;
      readonly options: readonly { readonly value: string; readonly label: string; readonly on: boolean }[];
    }[];
    /** Whether any of them isn't at its default. */
    readonly changed: boolean;
    readonly cap: string;
    readonly files: readonly string[];
    readonly sampleCap: string;
    readonly sample: readonly { readonly name: string; readonly text: string }[];
  } | null;
  readonly off: boolean;
  /** `busy` while its file is being made, `failed` when it could not be (#5913 Q1). */
  readonly busy: boolean;
  readonly failed: boolean;
};

/** The Export area's content (#5484 Q-EX1 A), derived by `main.ts` from `export-settings.ts` while the area is open. */
export type ExportView = {
  /** Said over the cards when a brand didn't open and its files are off. */
  readonly note: string | null;
  readonly groups: readonly { readonly id: string; readonly title: string; readonly desc: string; readonly rows: readonly ExportRow[] }[];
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
  /** Q-MS27, Q-MS38 (owner, 2026-12-30): bring back the message about saving, where it was dismissed. */
  readonly showUnsaved: () => void;
  /** #4808: the levers back to the last save (the plugin's last Apply, the web's last load or import), at once. */
  readonly reset: () => void;
  readonly toggleExport: () => void;
  readonly closeExport: () => void;
  readonly setting: (key: string, value: string) => void;
  readonly download: (id: string) => void;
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
  // #5484 (Q-MS7 A, owner, 2026-12-24): a quiet word for whether the browser keeps the work. Never spoken by itself: it would be on
  // every edit, and the message that saving has stopped is. Its words are DRAFT.
  const saved = hook(h('span', 'p3-bar-saved'), 'bar-saved');
  const unsaved = hook(h('button', 'p3-btn p3-btn-ghost', BAR_SAVED.no), 'bar-not-saved');
  unsaved.type = 'button';
  unsaved.setAttribute('aria-label', BAR_SAVED.why);
  unsaved.onclick = () => act.showUnsaved();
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
  /** The Export page as built, and each part's content as drawn, so a change redraws its own row and nothing else (A10): the
   *  page keeps its scroll, and a row that failed is not announced again because another one moved. */
  let expNode: HTMLElement | null = null;
  const expDrawn = new Map<string, { key: string; node: HTMLElement }>();
  /** The token files' options and their sample, open while the page is: a setting redraws the row, and must not close them. */
  let optionsOpen = false, sampleOpen = false;
  const drawExport = (x: ExportView): HTMLElement => {
    const parts = new Map<string, readonly [unknown, () => HTMLElement]>([['note', [x.note, () => exportNote(x.note)]]]);
    for (const row of x.groups.flatMap((g) => g.rows)) parts.set(row.id, [row, () => exportRow(row)]);
    for (const [id, [shows, draw]] of parts) {
      const key = JSON.stringify(shows), was = expDrawn.get(id);
      if (was?.key === key) continue;
      const node = draw();
      was?.node.replaceWith(node);
      expDrawn.set(id, { key, node });
    }
    return expNode ??= exportPage(x);
  };
  const paintBrand = (v: BarView): void => {
    dot.style.background = v.brand.hex;
    // Only when it differs (#2487 A9): a same-value write still replaces the text node, and the frame's observer then
    // re-measures the whole bar, which every brand repaint (a slider's every step) did.
    if (name.textContent !== v.brand.name) name.textContent = v.brand.name;
    paintReset(v);
    if (saved.dataset.saved !== String(v.saved)) {
      const had = document.activeElement === unsaved;
      saved.dataset.saved = String(v.saved);
      saved.replaceChildren(...(v.saved === null ? [] : [v.saved ? BAR_SAVED.yes : unsaved]));
      if (had && v.saved) sel.focus();   // it went from under focus: the switcher is the bar's own first stop
    }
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
    // #4472: after a brand is removed from the file it is Undo remove, in the same place.
    const loaded = v.undo && v.undo.by !== 'reset' ? v.undo : null;
    const word = loaded?.by === 'remove' ? BRANDS_COPY.undo : 'Undo load';
    if (loaded && (undo.title !== loaded.hint || undo.textContent !== word)) {
      undo.title = loaded.hint;
      undo.textContent = word;
      undo.setAttribute('aria-label', `${word}. ${loaded.hint}`);
    }
    // #5866: Reset stands by Updates where there is one, else by the brand.
    // Q-FR2 A: with no brand chosen yet, none is named here.
    const order: (HTMLElement | null)[] = v.home ? [homeName, spacer]
      : v.none ? (besideUpdates ? [spacer, reset.btn, placed.update] : [spacer])
      : besideUpdates ? [brandWrap, loaded ? undo : null, spacer, reset.btn, placed.update] : [brandWrap, reset.btn, loaded ? undo : null, v.saved === null ? null : saved, spacer];
    const want = order.filter((n): n is HTMLElement => !!n);
    if (want.length !== root.children.length || want.some((n, i) => root.children[i] !== n)) root.replaceChildren(...want);

    // #2909: Export is an area: its content is drawn into the area's page. Only what changed is redrawn (#2487 A10).
    if (!v.exportOpen) { expNode = null; expDrawn.clear(); optionsOpen = sampleOpen = false; }
    const page = v.exportOpen ? [drawExport(lend.exportView())] : [];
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
    // The message rules' look (#5484, Q6258.1 A): the words in the page's ink, the level on the icon alone.
    line.dataset.level = 'warning';
    line.append(solidGlyph(LEVELS.warning.d, null), h('span', 'p3-errstrip-text', 'Couldn’t make this file. Nothing was downloaded.'));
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
  /** The Export area's page (#5484 Q-EX1 A): a card for each group, a row for each download, one column at every width.
   *  Built once; its rows are drawn into `expDrawn` first and redrawn in place (`drawExport`). */
  const exportPage = (x: ExportView): HTMLElement => {
    const page = hook(h('section', 'p3-export-page'), 'export-page');
    page.setAttribute('aria-labelledby', 'p3-export-page-h');
    const h1 = h('h1', undefined, 'Export');
    h1.id = 'p3-export-page-h';
    const col = h('div', 'p3-export-col');
    col.append(must(expDrawn.get('note'), 'the Export note').node);
    for (const g of x.groups) {
      const card = hook(h('section', 'p3-docs-card'), 'export-group');
      const title = h('h2', 'p3-docs-cardtitle', g.title);
      title.id = `p3-export-${g.id}`;
      card.setAttribute('aria-labelledby', title.id);
      card.append(title, h('p', 'p3-bardlg-note', g.desc), ...g.rows.map((r) => must(expDrawn.get(r.id), `the ${r.id} row`).node));
      col.append(card);
    }
    const body = hook(h('div', 'p3-export-body'), 'export-body');
    body.append(col);
    page.append(pageHead(h1), body);
    return page;
  };
  const exportNote = (text: string | null): HTMLElement => {
    const n = hook(h('p', 'p3-export-failed'), 'export-off');
    n.hidden = text === null;
    if (text !== null) n.append(glyph('warn'), h('span', 'p3-errstrip-text', text));
    return n;
  };
  const exportRow = (r: ExportRow): HTMLElement => {
    const row = hook(h('div', 'p3-export-row'), 'export-row');
    row.dataset.export = r.id;
    const text = h('div', 'p3-export-what');
    const name = h('h3', 'p3-export-name', r.name);
    text.append(name, h('p', 'p3-bardlg-note', r.desc));
    if (r.file) text.append(hook(h('p', 'p3-export-files', r.file), 'export-file'));
    if (r.note) text.append(hook(h('p', 'p3-bardlg-note', r.note.text), r.note.hook));
    const go = hook(h('button', 'p3-btn p3-btn-page'), 'export-go');
    go.type = 'button';
    go.dataset.export = r.id;
    // DRAFT words (#5484 Q-EX4 A). Busy, it keeps its focus and says so, as a write's control does (`setBusy`). Its name adds
    // which file it is about, after the words it shows.
    const word = r.busy ? 'Preparing…' : 'Download';
    go.append(r.busy ? h('span', 'p3-spin') : glyph('download'), h('span', 'p3-btn-label', word));
    go.setAttribute('aria-label', `${word} ${r.name}`);
    if (r.busy) setBusy(go, true);
    go.disabled = r.off;
    go.onclick = () => act.download(r.id);
    const acts = h('div', 'p3-export-acts');
    const box = r.options && exportOptions(r.options);
    if (r.options && box) {
      const more = hook(h('button', 'p3-btn p3-btn-ghost p3-deplink', 'Options'), 'export-options-toggle');
      more.type = 'button';
      more.setAttribute('aria-controls', box.id);
      more.setAttribute('aria-label', `Options for ${r.name}${r.options.changed ? ', changed' : ''}`);
      if (r.options.changed) more.append(hook(h('span', 'p3-dot p3-export-mark'), 'export-options-mark'));
      const show = (): void => { box.hidden = !optionsOpen; more.setAttribute('aria-expanded', String(optionsOpen)); };
      more.onclick = () => { optionsOpen = !optionsOpen; show(); };
      show();
      acts.append(more);
    }
    acts.append(go);
    row.append(text, acts);
    if (r.failed) {
      const wrong = h('div', 'p3-export-wrong');
      const line = failedLine('export-failed');
      const again = hook(h('button', 'p3-btn p3-btn-ghost p3-deplink', 'Try again'), 'export-again');
      again.type = 'button';
      again.setAttribute('aria-label', `Try again: ${r.name}`);
      // It leaves with its line as the file is made again, so the focus it holds goes to Download, which stays.
      again.onclick = () => { go.focus({ preventScroll: true }); act.download(r.id); };
      wrong.append(line, again);
      row.append(wrong);
    }
    if (box) row.append(box);
    return row;
  };
  /** The token files' settings (#723), the files they make and a sample of them. */
  const exportOptions = (x: NonNullable<ExportRow['options']>): HTMLElement => {
    const box = hook(h('div', 'p3-export-options'), 'export-options');
    box.id = 'p3-export-options';
    // #3337: the settings are one list, a grid at the row rhythm (`.p3-export-sets`).
    const sets = h('div', 'p3-export-sets');
    for (const s of x.settings) {
      const row = h('div', 'p3-export-set');
      const head = h('div', 'p3-export-sethead');
      const lab = h('div', 'p3-export-lab', s.label);
      lab.id = `p3-export-lab-${s.key}`;
      const about = infoTip(`p3-export-tip-${s.key}`, s.label, s.desc);
      head.append(lab, about.button);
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
      sseg.append(...opts);
      sseg.addEventListener('keydown', (e) => {
        const i = opts.indexOf(e.target as HTMLButtonElement);
        const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
        if (i < 0 || !step) return;
        e.preventDefault();
        opts[(i + step + opts.length) % opts.length]?.click();
        // The row is drawn again for the new setting; focus follows the selection, as the levers' choices do.
        // #4465: after the frame, since focus() can scroll.
        afterFrame(() => document.querySelector<HTMLElement>(`.p3-export-oseg[data-key="${CSS.escape(s.key)}"] [aria-checked="true"]`)?.focus());
      });
      row.append(head, sseg, about.tip);
      sets.append(row);
    }
    // Every name, up to a point, then a count; `title` keeps the full list one hover away.
    const files = hook(h('p', 'p3-export-files', x.files.length <= 4 ? x.files.join('\n') : `${x.files.slice(0, 3).join('\n')}\n+${x.files.length - 3} more`), 'export-list');
    files.title = x.files.join('\n');
    const made = h('div', 'p3-export-made');
    made.append(h('div', 'p3-menu-cap', x.cap), files);
    const sample = hook(h('details', 'p3-export-sample'), 'export-sample');
    sample.open = sampleOpen;
    sample.ontoggle = () => { sampleOpen = sample.open; };
    sample.append(h('summary', undefined, 'See a sample'), h('div', 'p3-menu-cap', x.sampleCap));
    made.append(sample);
    // One block per file, its name above it when there are several: the text has to stay the bytes the download writes.
    for (const f of x.sample) {
      if (x.sample.length > 1) sample.append(h('div', 'p3-export-pname', f.name));
      // A scroll region, so it is a Tab stop rather than one Chromium adds behind its back.
      const pre = hook(h('pre', 'p3-export-pre', f.text), 'export-preview');
      pre.tabIndex = 0;
      sample.append(pre);
    }
    box.append(h('p', 'p3-bardlg-note', 'Most builds need none of these.'), sets, made);
    return box;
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
