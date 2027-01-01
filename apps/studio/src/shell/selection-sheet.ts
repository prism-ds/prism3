/**
 * ONE SHEET FOR THE COMPONENT SELECTED IN FIGMA (#4365 PR 3; #7131, owner's pick 2027-01-01), in Docs › Specs: the block that names what
 * is selected, the dialog that Draw specs now opens, and the line for the notes. Docs' own page has them (`documentation.ts`), and so has a
 * file that only uses the library (`library-docs.ts`).
 *
 * THE BLOCK IS ALWAYS THERE AND ALWAYS ONE SIZE, so nothing on the page moves as the selection does. The line's box holds every line it can say,
 * unseen, one over the other (`everyLine`), and is as tall as the tallest at any width. A long name is cut on the block and whole in the dialog.
 * Draw specs now keeps its place, its words and the focus: where nothing can be drawn it is unavailable, and the line beside it says why.
 *
 * THE DIALOG IS ABOUT ONE COMPONENT, the one selected when it opened. It asks for that one by id, so a selection that moves doesn't matter; one
 * deleted since is the plugin's answer. While another run holds the file, Draw now is unavailable and says so, until that run ends.
 *
 * IT CAN BE CLOSED WHILE IT DRAWS, since a large component's sheet takes a while, and the draw goes on. The block then says what is being drawn
 * and how it went, whatever is selected by then, and its button opens the dialog again. A result stays until somebody has seen it: Done, or Show on
 * canvas. What was asked for is kept outside the page (`SheetLend.run`), so leaving Docs loses nothing.
 *
 * New strings are DRAFT until the owner has read them on the built page.
 */
import type { SheetAsk, SheetPick } from '../../../plugin/src/component-sheet-model';
import { drawAsk, everyLine, pickSaid, runSaid, DRAW_COPY, type DrawAsk, type SpecsNow } from '../state/specs-pick';
import type { ActionState } from '../state/host-session';
import { focusables, glyph, h, hook, marked, pendingLabel, setBusy, switchEl, trapTab } from './dom';

export type SheetLend = {
  /** `busy`: a write holds the file, this one's or another's. */
  readonly read: () => { readonly state: ActionState; readonly busy: boolean };
  readonly draw: (of: SheetAsk, ask: DrawAsk) => void;
  /** The draw that is out, or whose result nobody has seen yet; `seen` lets it go. */
  readonly run: () => DrawAsk | null;
  readonly seen: () => void;
  /** What is selected, and whether anything on screen shows it, which asks for it. */
  readonly pick: () => SheetPick | null;
  readonly watch: (on: boolean) => void;
  /** Whether anything waits in Updates, which a sheet drawn now leaves there. */
  readonly waiting: () => boolean;
  /** The longest name a Prism3 component has. */
  readonly longest: () => string;
};
type Part = { readonly el: HTMLElement; readonly paint: () => void };

export const SHEET_COPY = {
  part: 'A component you select in Figma',
  partDesc: 'Draw specs now draws its sheet at once. After you change your own component, press it again. The new sheet replaces the old one.',
  go: 'Draw specs now',
  /** #4365, Q4365.4 A: on by default. */
  notes: 'Space for your notes on every sheet',
  notesDesc: 'Purpose, when to use it, accessibility and wording. Turned off, anything you wrote stays.',
  progress: 'See progress', result: 'See result', close: 'Close',
  cancel: 'Cancel', draw: 'Draw now', busy: 'Drawing the sheet', done: 'Done', show: 'Show on canvas',
  goOn: 'A large component can take a while. You can close this and carry on: Docs shows the result.',
  held: 'Another run is writing to this file. You can draw when it ends.',
  heldShow: 'Another run is writing to this file. You can go there when it ends.',
  gone: 'The sheet is no longer in this file.',
} as const;

/** Q4365.4 A: whether a sheet shows the sections nobody has written. Kept in the file, as every choice in Docs is. `off`: why it can't
 *  be saved now, '' where the file's settings aren't read yet. */
export const notesLine = (leaveOut: () => boolean, off: () => string | null, save: (leaveOut: boolean) => void): Part => {
  const el = h('div', 'p3-specs-notes'), text = h('div'), sw = switchEl('docs-sheet-unwritten', SHEET_COPY.notes, (on) => save(!on)), desc = h('p', 'p3-sub', SHEET_COPY.notesDesc);
  desc.id = 'p3-docs-notes-desc';
  sw.el.setAttribute('aria-describedby', desc.id);
  text.append(h('p', undefined, SHEET_COPY.notes), desc);
  el.append(text, sw.el);
  return { el, paint: () => {
    const held = off();
    sw.set(!leaveOut());
    sw.el.disabled = held !== null;
    if (held) sw.el.title = held; else sw.el.removeAttribute('title');
  } };
};

/** The least width of the card, in px, for the block's button to stand beside its words, and for the two parts side by side. */
const ROW_MIN = 600, COLUMNS_MIN = 840;
/** Lay the card out by its own width: `stack`, `row` or `columns`. Returns what ends it. */
export const fitSpecs = (card: HTMLElement): (() => void) => {
  const fit = (w: number): string => (w >= COLUMNS_MIN ? 'columns' : w >= ROW_MIN ? 'row' : 'stack');
  const ro = new ResizeObserver(() => { const now = fit(card.offsetWidth); if (card.dataset.fit !== now) card.dataset.fit = now; });
  card.dataset.fit = 'stack';
  ro.observe(card);
  return () => ro.disconnect();
};

/** The block for what is selected, and its dialog, whose layer goes wherever the page puts it. */
export const pickedBlock = (lend: SheetLend, now: () => SpecsNow, canvas: { readonly show: (layer: string) => void; readonly gone: () => readonly string[] }): Part & { readonly layer: HTMLElement } => {
  const el = hook(h('div', 'p3-specs-pick'), 'docs-pick'), said = h('div', 'p3-specs-said');
  const name = hook(h('p', 'p3-specs-name', ''), 'docs-pick-name'), box = h('div', 'p3-specs-lines'), line = hook(h('p', 'p3-sub', ''), 'docs-pick-line');
  name.id = 'p3-docs-pick-name';
  line.id = 'p3-docs-pick-line';
  // One thing said, its name with its line, as the selection moves.
  said.setAttribute('aria-live', 'polite');
  said.setAttribute('aria-atomic', 'true');
  box.append(line);
  said.append(name, box);
  // On the name's own line, which keeps its height (`p3-specs-top`).
  const top = h('div', 'p3-specs-top'), show = hook(h('button', 'p3-btn p3-btn-ghost p3-docs-retry', SHEET_COPY.show), 'docs-pick-show');
  show.type = 'button';
  const go = hook(h('button', 'p3-btn p3-btn-page p3-specs-go'), 'docs-pick-draw');
  // The button is as wide as its widest words, so it stays one size as they change.
  const WORDS = [SHEET_COPY.go, SHEET_COPY.progress, SHEET_COPY.result], words = WORDS.map((w) => h('span', undefined, w));
  go.append(...words);
  go.type = 'button';
  go.setAttribute('aria-describedby', `${name.id} ${line.id}`);
  top.append(said, show);
  el.append(top, go);

  const dialog = drawDialog(lend, now, canvas, () => go.focus({ preventScroll: true }));
  /** The sheet that waits to be seen. */
  const drawnAt = (): string | undefined => { const s = lend.read().state; return s && s !== 'pending' ? s.sheet : undefined; };
  // The result goes once the sheet is in view (`SheetLend.run`), and not by the press: it may be deleted, or another run may hold the file.
  show.onclick = () => { const at = drawnAt(); if (at && show.getAttribute('aria-disabled') !== 'true') canvas.show(at); };
  go.onclick = () => {
    const run = lend.run();
    if (run) { dialog.open(run); return; }
    const p = lend.pick()?.picked;
    if (p && go.getAttribute('aria-disabled') !== 'true') dialog.open(drawAsk(p, now(), lend.waiting()));
  };
  let sized = '';
  return { el, layer: dialog.layer, paint: () => {
    const longest = lend.longest();
    if (longest !== sized) {
      sized = longest;
      box.replaceChildren(line, ...everyLine(longest).map((t) => { const x = h('p', 'p3-sub p3-specs-size', t); x.setAttribute('aria-hidden', 'true'); return x; }));
    }
    const run = lend.run(), { state, busy } = lend.read(), sheet = drawnAt(), gone = !!sheet && canvas.gone().includes(sheet), at = !run ? 0 : state === 'pending' ? 1 : 2;
    const s = run ? runSaid(run, state === 'pending' ? null : gone ? 'gone' : !!sheet) : pickSaid(lend.pick(), now());
    words.forEach((w, i) => { if (i === at) w.removeAttribute('aria-hidden'); else w.setAttribute('aria-hidden', 'true'); });
    const had = show === document.activeElement;
    show.hidden = at !== 2 || !sheet || gone;
    if (busy) { show.setAttribute('aria-disabled', 'true'); show.title = SHEET_COPY.heldShow; } else { show.removeAttribute('aria-disabled'); show.removeAttribute('title'); }
    if (had && show.hidden) go.focus({ preventScroll: true });
    if (name.textContent !== s.name) { name.textContent = s.name; name.title = s.name; }
    if (line.textContent !== s.line) line.textContent = s.line;
    if (s.can) go.removeAttribute('aria-disabled'); else go.setAttribute('aria-disabled', 'true');
    dialog.paint();
  } };
};

/** The dialog: what will happen, then how it goes, then the result. */
const drawDialog = (lend: SheetLend, now: () => SpecsNow, canvas: { readonly show: (layer: string) => void; readonly gone: () => readonly string[] }, back: () => void): { readonly layer: HTMLElement; readonly open: (ask: DrawAsk) => void; readonly paint: () => void } => {
  const layer = hook(h('div', 'p3-bardlg-layer'), 'draw-layer');
  let repaint: (() => void) | null = null;
  const close = (): void => { repaint = null; layer.replaceChildren(); back(); };
  const button = (role: string, cls: string, label: string, run: () => void): HTMLButtonElement => {
    const b = hook(h('button', `p3-btn ${cls}`, label), role);
    b.type = 'button';
    b.onclick = () => { if (b.getAttribute('aria-disabled') !== 'true') run(); };
    return b;
  };
  const open = (first: DrawAsk): void => {
    let ask = first;
    let step: 'ask' | 'drawing' | 'done' = lend.run() === ask ? 'drawing' : 'ask', keep = false;
    const scrim = h('div', 'p3-bardlg-scrim'), dlg = hook(h('div', 'p3-bardlg p3-drawdlg'), 'draw-dialog');
    scrim.dataset.still = 'true';
    dlg.setAttribute('role', 'dialog');
    dlg.setAttribute('aria-modal', 'true');
    dlg.tabIndex = -1;
    const head = h('div', 'p3-bardlg-head'), title = hook(h('h2', 'p3-bardlg-title', ask.title), 'draw-title');
    title.id = 'p3-draw-title';
    dlg.setAttribute('aria-labelledby', title.id);
    head.append(title);
    const body = hook(h('div', 'p3-bardlg-col'), 'draw-body'), facts = h('dl', 'p3-draw-facts');
    facts.id = 'p3-draw-facts';
    dlg.setAttribute('aria-describedby', facts.id);
    // There from the start, so what it comes to say is announced.
    const status = hook(h('div', 'p3-draw-status'), 'draw-status');
    status.setAttribute('role', 'status');
    status.id = 'p3-draw-status';
    const say = (...lines: (string | Node)[][]): void => { const text = JSON.stringify(lines.map((l) => l.map((x) => (typeof x === 'string' ? x : '•')))); if (status.dataset.said === text) return; status.dataset.said = text; status.replaceChildren(...lines.map((l) => { const p = h('p'); p.append(...l); return p; })); };
    const tick = hook(h('button', 'p3-btn p3-btn-page p3-check'), 'draw-keep'), bx = h('span', 'p3-check-box'), desc = h('p', 'p3-sub p3-draw-keepdesc'), asks = h('div');
    desc.id = 'p3-draw-keep-desc';
    bx.setAttribute('aria-hidden', 'true');
    bx.append(glyph('check'));
    tick.type = 'button';
    tick.setAttribute('role', 'checkbox');
    tick.setAttribute('aria-describedby', desc.id);
    tick.append(bx, h('span', undefined, DRAW_COPY.keep));
    tick.onclick = () => { keep = !keep; tick.setAttribute('aria-checked', String(keep)); };
    asks.append(tick, desc);
    body.append(facts, asks, status);
    /** What it says, from the file's choice as it is now: somebody may change that while this is open. A tick nobody is asked for any more is off. */
    const tell = (next: DrawAsk): void => {
      ask = next;
      facts.replaceChildren(...ask.rows.map(([label, text]) => { const d = h('div'); d.append(h('dt', undefined, label), h('dd', undefined, text)); return d; }));
      if (!ask.keep) keep = false;
      const had = tick === document.activeElement;
      asks.hidden = !ask.keep;
      desc.textContent = ask.keep ?? '';
      tick.setAttribute('aria-checked', String(keep));
      if (had && asks.hidden) dlg.focus({ preventScroll: true });
    };
    tell(ask);
    const foot = h('div', 'p3-bardlg-foot');
    const cancel = button('draw-cancel', 'p3-btn-page', step === 'ask' ? SHEET_COPY.cancel : SHEET_COPY.close, close);
    const go = button('draw-go', 'p3-btn-primary', '', () => {
      lend.draw({ layer: ask.picked.layer, id: ask.picked.id, ...(keep ? { join: 'keep' as const } : ask.joins ? { join: 'list' as const } : {}) }, ask);
      if (lend.run() === ask) step = 'drawing';
      paint();
    });
    go.append(pendingLabel(SHEET_COPY.draw, SHEET_COPY.busy));
    go.setAttribute('aria-describedby', status.id);
    foot.append(cancel, go);
    let sheet = '';
    const paint = (): void => {
      const { state, busy } = lend.read();
      if (step === 'ask') {
        const next = drawAsk(ask.picked, now(), lend.waiting());
        if (JSON.stringify(next) !== JSON.stringify(ask)) tell(next);
        if (busy) { go.setAttribute('aria-disabled', 'true'); say([SHEET_COPY.held]); } else { go.removeAttribute('aria-disabled'); say(); }
        return;
      }
      for (const n of body.children) (n as HTMLElement).hidden = n !== status;
      if (step === 'done') { if (sheet && canvas.gone().includes(sheet)) say([SHEET_COPY.gone]); return; }
      if (state === 'pending') {
        setBusy(go, true);
        cancel.textContent = SHEET_COPY.close;
        say([`${SHEET_COPY.busy}…`], [SHEET_COPY.goOn]);
        return;
      }
      step = 'done';
      const did = state?.sheet, done = button('draw-done', 'p3-btn-primary', SHEET_COPY.done, () => { lend.seen(); close(); });
      sheet = did ?? '';
      // The first line says that it was drawn, and the dialog says where.
      say(...(did ? [[ask.drawn], ...(state.lines ?? []).slice(1).map((l) => [l])] : [marked(`${state?.headline ?? ''}. ${state?.summary ?? ''}`)]));
      foot.replaceChildren(...(did ? [button('draw-show', 'p3-btn-page', SHEET_COPY.show, () => canvas.show(did))] : []), done);
      done.focus({ preventScroll: true });
    };
    /** Escape and the scrim: as Done once there is a result. */
    const leave = (): void => { if (step === 'done') lend.seen(); close(); };
    dlg.addEventListener('keydown', (e) => {
      trapTab(dlg, e);
      if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); leave(); }
    });
    scrim.onmousedown = (e) => { if (e.target === scrim) { e.preventDefault(); leave(); } };
    dlg.append(head, body, foot);
    scrim.append(dlg);
    layer.replaceChildren(scrim);
    repaint = paint;
    paint();
    // Opened on a result, the focus is on Done already.
    if (!dlg.contains(document.activeElement)) (focusables(dlg)[0] ?? dlg).focus({ preventScroll: true });
  };
  return { layer, open, paint: () => repaint?.() };
};
