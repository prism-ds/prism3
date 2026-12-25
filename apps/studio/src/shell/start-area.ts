/**
 * START, THE RAIL'S FIRST AREA (#2075 S2, owner decisions Q-SR1 to Q-SR12 A, 2026-12-11; docs/49 §10.1, Q-SA10 A,
 * Q-SA13 A): where a brand starts from a source, and the review screen where a designer approves or corrects what that
 * source proposed before it becomes the working brand. One screen in both hosts; the web gives the same list more width.
 *
 *   · The sources (Q-SR1 A, Q-SR2 A). In the plugin, "From this Figma file", offered only on a file with no Prism3 theme
 *     (#2853 Q7 A), over the scope control (`scan-scope.ts`, #5563); a themed file says so and links to Theme. On the web, "Open a scan": a facts report the plugin saved
 *     ("Save the scan") or an agent captured. Other sources join as they ship.
 *   · The review (Q-SR3 A): the coverage line, the draft's preview pinned at the top, then one list, "Check these"
 *     first, "Found in the file", and "Not in the file: using the default" collapsed. Each row has its value, its band
 *     (Q-SR5 A), a "Why" disclosure with the top three evidence lines (Q-SR4 A), and its own control (Q-SR7, Q-SR8, Q-SR9
 *     A). A weak pick starts open and must be confirmed (Q-SR6 A); "Accept all" confirms every one, on a press only.
 *   · Two cards (Q5484.2 A, 2026-12-23): what the scan found, then every pick as a row of one list, its chosen option
 *     outlined and ticked. The finish is a bar at the foot of the window, always in view.
 *   · The finish (Q-SR11 A): "Use these" opens the confirmed draft in Theme after the checks, a failure shown first;
 *     "Export the draft" saves the `design.md` and its sidecar, in one ZIP. Applying the theme to the file stays Apply.
 *
 * WHAT IT NEVER DOES: write to the file, call the network, rebind a layer or place a component (the build plan's Not in
 * scope). The plugin's scan only reads (`apps/plugin/src/panel-scan.ts`).
 *
 * Its decisions and every word it shows are `state/start-review.ts`'s, and every word is a DRAFT (Q-SR12 A).
 */
import { hex, oklchToRgb, type BrandInput, type DraftCheck, type FileFactsReport, type PickKey, type Review } from '@prism3/engine';
import { START_COPY, nameOfScanFile, scopeLine } from '../state/start-review';
import { loadReviewView, reviewView } from './start-review-slot';
import { btn, row } from './start-kit';
import { EXAMPLE_DESCRIPTIONS } from '@prism3/engine';
import type { Origin } from '../provenance';
import type { KeptStart } from '../state/kept-work';
import { BRANDS, brandState } from '../state/store';
import {
  BLANK_BRAND, HEX_ERROR, IMPORT_ACCEPT, importErrorText, readDesignMdFile, readHex, seedFromColor, validateDesignMd, validatePaste,
  type GuardText,
} from '../state/start-input';
import { addToFile, droppedLines, type Added } from '../state/start-add';
import { SCOPE_COPY, SCOPE_READS, type ScopeRead } from '../state/scan-scope';
import { scopeControl, stopButton, type ScopeControl, type ScopeLend } from './scan-scope';
import { keepFocus } from '../ui/lever-kit';
import { packaged, type Packaged } from '../zip';
import { glyph, h, hook, pageHead } from './dom';

/** What the Start area needs from the app around it. */
export type StartLend = {
  readonly host: 'figma' | 'web';
  /** Whether the open file holds a Prism3 theme: `null` until the host has said (plugin only). */
  readonly themed: () => boolean | null;
  /** Ask the plugin to scan what the scope control says (#5563), and to stop. */
  readonly scan: (scope: ScopeRead) => void;
  readonly stopScan: () => void;
  /** The scope control's host (#5563, plugin only). */
  readonly scope: ScopeLend;
  /** Open the Theme area. */
  readonly openTheme: () => void;
  /** Make the confirmed draft the working brand (and open Theme). */
  readonly use: (input: BrandInput) => void;
  readonly download: (name: string, body: Packaged['body'], mime: string) => void;
  /** #5345: the guard's words when loading `choice` would replace somebody's work, or null to load at once. `adding`: on
   *  "Add a brand to this file", where any replacement asks (#5979). */
  readonly guardFor: (choice: StartChoice, adding: boolean) => GuardText | null;
  /** #5345: load the choice as the working brand, a new project. `adding` as in `guardFor`, so Undo load is kept with it. */
  readonly load: (choice: StartChoice, adding: boolean) => void;
  /** Whether a brand is open for a choice to replace: false until the first one is chosen. */
  readonly open: () => boolean;
  /** #5345 step 3: the file's working brand, which an add puts the new brand's modes into. */
  readonly current: () => BrandInput;
  /** #5345 step 3: put a brand in as the working brand, an edit of the file (the add's result). */
  readonly put: (input: BrandInput) => void;
};

/** A source's choice: the brand it loads and where it came from (the start dialog's `StartChoice`, #5345). */
export type StartChoice = { readonly input: BrandInput; readonly origin: Origin };

type Reading = Parameters<typeof scopeLine>[0];
type StartState =
  | { readonly phase: 'pick' }
  | { readonly phase: 'scanning'; readonly reading: Reading | null }
  /** #4869, the web: a scan was chosen and the review is still on its way. */
  | { readonly phase: 'opening' }
  | { readonly phase: 'review'; readonly partial: boolean; readonly source: 'scan' | 'import'; readonly fileName: string | null; readonly report: FileFactsReport; readonly review: Review; readonly check: DraftCheck | null; readonly refused?: string }
  /** #5345 step 3: a brand was added to the file; says what it holds and what it could not. */
  | { readonly phase: 'added'; readonly added: Added }
  | { readonly phase: 'error'; readonly source: 'scan' | 'import'; readonly message: string };

// The review lives for the session, across area changes: leaving Start and coming back keeps it.
let state: StartState = { phase: 'pick' };
/** #5345 step 2: Start opened by the top bar's "Add a brand…", the add mode. It lasts while Start is open. A scan and a
 *  design.md end in the file (`addBrandAsModes`); a color, a blank and an example open a new project (Q5345.10), and here
 *  they always ask first (#5979). */
let adding = false;
const listeners = new Set<() => void>();
/** Each drawn scope line, told of a reading while a scan runs (#5563). */
let reads: ((line: string) => void)[] = [];
/** The scope control (#5563, plugin only), made when Start first offers the file scan and kept over its redraws. */
let scopes: ScopeControl | null = null;
let lastRead: ScopeRead = SCOPE_READS.selection;
/** A choice waiting on the overwrite confirm (#5345): the guard's words and what Discard loads. */
let waiting: { readonly choice: StartChoice; readonly back: Back; readonly run: (adding: boolean) => void; focused: boolean } | null = null;
/** The control a choice came from, found again after Start redraws (Cancel returns focus to it). */
type Back = { readonly role: string; readonly example?: string };
/** Which upload read is current (A14, #2487): bumped by each read and when Start goes away, so a late one loads nothing. */
let readGen = 0;
/** What was typed or pasted on the sources page (#6061). Start draws its whole page again on every change, so work kept
 *  only in a field was cleared by the confirm it raised, and by a look at Export. The text goes once it has loaded. */
const draft = { hex: null as string | null, paste: '', pasteError: '' };
/** Whether a choice in the review has been changed or confirmed, and not used or exported since (#6061): Start over asks
 *  then, and so does leaving the page. */
let touched = false;
let askOver: { focused: boolean } | null = null;
/** What was typed in a review's "Enter a color" and isn't one, by pick: kept through a redraw, with its reason. */
let wrongColor: Partial<Record<PickKey, string>> = {};
/** Whether Start holds work a reload would lose: a review's choices, or a pasted brief not yet loaded. */
export const startHoldsWork = (): boolean => (state.phase === 'review' && touched) || !!draft.paste.trim();
/** Call `f` whenever that may have moved: on each of Start's changes, and as the paste box is typed in, which redraws
 *  nothing. */
export const watchStart = (f: () => void): void => { listeners.add(f); watching.add(f); };
const watching = new Set<() => void>();
const typed = (): void => { for (const f of watching) f(); };
/** That work, to be kept when the plugin closes (Q5976.4.5), or null. */
export const startWork = (): KeptStart | null => (startHoldsWork() ? {
  ...(draft.paste.trim() ? { paste: draft.paste } : {}),
  ...(state.phase === 'review' && touched ? { review: { source: state.source, partial: state.partial, fileName: state.fileName, report: state.report, picks: state.review } } : {}),
} : null);
/** Put kept work back into Start, where it was. False when Start holds work of its own, or the review can't be read. */
export const putStart = (w: KeptStart): boolean => {
  if (startHoldsWork()) return false;
  if (w.review) {
    const v = w.review as { source: 'scan' | 'import'; partial: boolean; fileName: string | null; report: unknown; picks: Review };
    const view = reviewView();   // the plugin's, in hand from the start: the web keeps no such work
    if (!view) return false;
    const r = view.reviewOfReport(v.report, v.fileName);
    if ('error' in r || !view.samePicks(r.review, v.picks)) return false;
    touched = true; askOver = null; wrongColor = {};
    set({ phase: 'review', source: v.source, partial: v.partial, fileName: v.fileName, report: r.report, review: v.picks, check: null });
  }
  draft.paste = w.paste ?? '';
  redraw();
  return true;
};
const redraw = (): void => { for (const f of listeners) f(); };
/** The top bar's "Add a brand…" opens Start in its add mode; any other way to Start leaves it. */
export const setStartAdding = (on: boolean): void => { if (adding !== on) { adding = on; redraw(); } };
const set = (next: StartState): void => { state = next; waiting = null; for (const f of listeners) f(); };

/** File names for what Start saves. DRAFT. The scan's is named for the scanned file (`saveScanName`). */
export const START_FILES = { draft: 'draft.design.md', sidecar: 'draft.inference.json', zip: 'draft.zip' } as const;

/** `main.ts` hands Start each scan message the host sends. */
export const startHostMessage = (m: ({ kind: 'scan-progress' } & Reading) | { kind: 'scan-result'; report: unknown; fileName: string | null; partial: boolean } | { kind: 'scan-error'; message: string }): void => {
  if (state.phase !== 'scanning') return;
  // A reading changes the line in place: a redraw would take Stop away from under the pointer (#5563).
  if (m.kind === 'scan-progress') { state = { phase: 'scanning', reading: m }; for (const f of reads) f(scopeLine(m)); }
  else if (m.kind === 'scan-error') set({ phase: 'error', source: 'scan', message: START_COPY.scanFailed(m.message) });
  else review(m.report, 'scan', m.fileName, m.partial);
};
const review = (raw: unknown, source: 'scan' | 'import', fileName: string | null, partial = false): void => {
  if (reviewView()) { reviewed(raw, source, fileName, partial); return; }
  // The web fetches the review once the page has loaded (#4869). Until it is here, Start says it is reading.
  const mine = ++readGen;
  set({ phase: 'opening' });
  loadReviewView().then(() => { if (mine === readGen) reviewed(raw, source, fileName, partial); },
    (e) => {
      console.error('start: the review did not load', e);
      if (mine !== readGen) return;
      // A page from before a deploy can't link the new file, and asking again won't change that: only a reload does.
      set({ phase: 'error', source, message: e instanceof SyntaxError ? START_COPY.reviewOutdated : START_COPY.reviewMissing });
    });
};
const reviewed = (raw: unknown, source: 'scan' | 'import', fileName: string | null, partial: boolean): void => {
  const r = reviewView()!.reviewOfReport(raw, fileName);
  // Stopped before it had read a layer: there is nothing to review, so Start is where it was (#5563).
  if (partial && 'report' in r && !r.report.coverage.layers) { set({ phase: 'pick' }); return; }
  if ('error' in r) set({ phase: 'error', source, message: source === 'scan' ? START_COPY.scanFailed(r.error) : START_COPY.notAReport(r.error) });
  else { touched = false; askOver = null; wrongColor = {}; set({ phase: 'review', partial, source, fileName, report: r.report, review: r.review, check: null }); }
};
const edit = (rv: Review): void => { if (state.phase === 'review') { touched = true; askOver = null; set({ ...state, review: rv, check: null, refused: undefined }); } };
const startOver = (): void => { touched = false; askOver = null; set({ phase: 'pick' }); };

/** Mount the Start area into `host`; its cleanups go in `cl`. */
export const mountStart = (into: HTMLElement, lend: StartLend, cl: (() => void)[]): void => {
  const page = hook(h('div', 'p3-docs p3-review'), 'review-page');
  const scroll = h('div', 'p3-review-scroll');
  const foot = hook(h('div', 'p3-review-foot'), 'review-foot');
  scroll.append(page);
  const head = pageHead(h('h1'));
  into.append(head, scroll, foot);
  // Q5484.2 A: the review's bar holds its finish. Its three quieter buttons join it where they fit, and end the list where
  // the window is narrow.
  const frame = into.closest<HTMLElement>('.p3-frame');
  const more = h('div', 'p3-review-actions');
  const place = (): void => { if (frame?.dataset.w === 'narrow') page.append(more); else foot.querySelector('.p3-review-finish')?.prepend(more); };
  // #6061: a redraw keeps the reader's place: the open sections, and focus on the control that had it. When the choice
  // took that control away (Confirm, once confirmed), focus goes to its row's Why.
  // #5563: a scan's screens follow each other under the keyboard: Scan hands focus to Stop, and what the scan ends in takes
  // it from there, when the redraw took the control that had it.
  let shown = state.phase;
  const draw = (): void => {
    const held = into.contains(document.activeElement), from = shown;
    const nameOf = (d: Element): string => `${d.closest<HTMLElement>('[data-pick]')?.dataset.pick ?? ''}:${d.getAttribute('data-p3')}`;
    const open = new Set([...into.querySelectorAll('details[open]')].map(nameOf));
    const { had, again } = keepFocus(into);
    const pickRow = had && into.contains(had) ? had.closest<HTMLElement>('[data-pick]')?.dataset.pick : undefined;
    const within = [...(had?.closest('[data-pick]')?.querySelectorAll(`[data-p3="${had.getAttribute('data-p3')}"]`) ?? [])].indexOf(had!);
    const summary = had?.tagName === 'SUMMARY' ? nameOf(had.parentElement!) : null;
    const caret = had instanceof HTMLTextAreaElement ? ([had.selectionStart, had.selectionEnd] as const) : null;
    const title = hook(h('h1', 'p3-preview-title', adding ? START_COPY.addTitle : START_COPY.title), 'review-title');
    title.tabIndex = -1;
    head.replaceChildren(title);
    page.replaceChildren(...render(lend));
    foot.replaceChildren(...(state.phase === 'review' ? finish(lend, state, more) : []));
    foot.hidden = state.phase !== 'review';
    if (!foot.hidden) place();
    shown = state.phase;
    for (const d of page.querySelectorAll('details')) if (open.has(nameOf(d))) d.open = true;
    const row = pickRow ? page.querySelector<HTMLElement>(`[data-pick="${pickRow}"]`) : null;
    const to = summary ? [...page.querySelectorAll('details')].find((d) => nameOf(d) === summary)?.querySelector('summary')
      : row ? row.querySelectorAll<HTMLElement>(`[data-p3="${had!.getAttribute('data-p3')}"]`)[within] ?? row.querySelector('summary') : again();
    to?.focus({ preventScroll: true });
    if (caret && to instanceof HTMLTextAreaElement) to.setSelectionRange(...caret);
    if (!held || into.contains(document.activeElement) || ![from, shown].some((x) => x === 'scanning' || x === 'opening') || from === shown) return;
    const next = { scanning: 'review-stop', opening: 'review-title', review: 'review-title', error: 'review-scan-again', pick: 'review-from-file', added: 'review-title' }[shown];
    into.querySelector<HTMLElement>(`[data-p3="${next}"]`)?.focus();
  };
  const tier = new MutationObserver(() => { if (!foot.hidden) place(); });
  if (frame) tier.observe(frame, { attributes: true, attributeFilter: ['data-w'] });
  listeners.add(draw);
  cl.push(() => { tier.disconnect(); listeners.delete(draw); waiting = null; readGen++; adding = false; if (state.phase === 'opening') state = { phase: 'pick' }; scopes?.destroy(); scopes = null; });
  draw();
};

const render = (lend: StartLend): Node[] => {
  const out: Node[] = [];
  // DRAFT (#5345): the add mode's one line, the owner's A2 wording.
  if (adding && state.phase === 'pick') out.push(hook(h('p', 'p3-review-hint', START_COPY.addHint), 'start-add-hint'));
  if (state.phase === 'pick') out.push(...sources(lend));
  else if (state.phase === 'added') out.push(...addedScreen(lend, state.added));
  else if (state.phase === 'scanning') {
    const line = hook(h('p', 'p3-review-line', state.reading ? scopeLine(state.reading) : START_COPY.reading), 'review-scope');
    line.setAttribute('role', 'status');
    reads = [(t) => { line.textContent = t; }];
    out.push(line, row('p3-review-actions', [stopButton('review-stop', lend.stopScan)]));
  } else if (state.phase === 'opening') {
    const line = hook(h('p', 'p3-review-line', START_COPY.reading), 'review-opening');
    line.setAttribute('role', 'status');
    out.push(line);
  } else if (state.phase === 'error') {
    const line = hook(h('p', 'p3-review-line', state.message), 'review-error');
    line.setAttribute('role', 'alert');
    const again = state.source === 'scan' ? btn('review-scan-again', START_COPY.scanAgain) : null;
    if (again) again.onclick = () => scanNow(lend, lastRead);
    const over = btn('review-over', START_COPY.startOver, 'p3-btn p3-btn-ghost');
    over.onclick = () => set({ phase: 'pick' });
    out.push(line, row('p3-review-actions', [again, over]));
  } else out.push(...reviewView()!.reviewScreen(state, { edit, redraw, wrongColor: () => wrongColor }));
  return out;
};

/** Add `incoming` to the file's brand as modes (#5345 step 3), and say what it did. The engine's refusal comes back as words
 *  and leaves the file as it was. */
const addIt = (lend: StartLend, incoming: BrandInput): string | null => {
  const r = addToFile(lend.current(), incoming);
  if ('refused' in r) return START_COPY.addRefused(r.refused);
  lend.put(r.added.input);
  set({ phase: 'added', added: r.added });
  return null;
};

/** What an add did: the modes the brand became, then each field a brand mode cannot hold and what the file kept. */
const addedScreen = (lend: StartLend, a: Added): Node[] => {
  const line = hook(h('p', 'p3-review-line', START_COPY.addedLine(a.name, a.modes)), 'start-added');
  line.setAttribute('role', 'status');
  const out: Node[] = [line];
  if (droppedLines(a).length) {
    const box = hook(h('section', 'p3-review-section'), 'start-dropped');
    box.append(h('h2', 'p3-review-sectitle', START_COPY.droppedTitle), ...droppedLines(a).map((l) => hook(h('p', 'p3-review-hint', l), 'start-dropped-row')));
    out.push(box);
  }
  const theme = btn('review-open-theme', START_COPY.themedLink, 'p3-btn p3-btn-primary');
  theme.onclick = () => lend.openTheme();
  const another = btn('start-add-another', START_COPY.addAnother);
  another.onclick = () => set({ phase: 'pick' });
  out.push(row('p3-review-actions', [theme, another]));
  return out;
};

/** The sources (Q-SR1 A, Q-SR2 A), then the ones the start dialog held: a color, an example, a design.md (#5345). */
const sources = (lend: StartLend): Node[] => [...hostSources(lend), ...choiceSources(lend)];

/** A choice: straight in, or through the overwrite confirm when it would replace somebody's work (G15 A, #5979). */
const pick = (lend: StartLend, choice: StartChoice, back: Back, run = (add: boolean): void => load(lend, choice, back, add)): void => {
  if (!lend.guardFor(choice, adding)) { run(adding); return; }
  waiting = { choice, back, run, focused: false };
  redraw();
};
/** The open question is about what this field held when it was asked, so typing in it withdraws the question: answered
 *  after, it loaded the old text and dropped the new. No redraw, so the caret stays. */
const retype = (role: string): void => { if (waiting?.back.role === role) { waiting = null; document.querySelector('[data-p3="start-guard"]')?.remove(); } };
const selectorOf = (b: Back): string => `[data-p3="${b.role}"]${b.example ? `[data-example="${b.example}"]` : ''}`;
const backTo = (b: Back): HTMLElement | null => document.querySelector<HTMLElement>(selectorOf(b));

/** Load a choice, and drop the text it came from: it is the working brand now (#6061). */
const load = (lend: StartLend, choice: StartChoice, back: Back, add: boolean): void => {
  if (back.role === 'start-import') { draft.paste = ''; draft.pasteError = ''; }
  if (back.role === 'start-go') draft.hex = null;
  lend.load(choice, add);
};

/** A question before something is lost: a load over unsaved edits, drawn by the button that raised it (Q5484.6 A), or Start over in a review
 *  (#6061), drawn above its actions. Cancel is the first control and takes focus. */
const guardCard = (guard: GuardText, once: { focused: boolean }, onCancel: () => void, onDiscard: () => void): HTMLElement => {
  const box = hook(h('div', 'p3-docs-card'), 'start-guard');
  box.setAttribute('role', 'alertdialog');
  box.setAttribute('aria-label', guard.title);
  const cancel = btn('start-guard-cancel', 'Cancel');
  cancel.onclick = onCancel;
  const discard = btn('start-guard-discard', guard.discard);
  discard.classList.add('p3-btn-danger');   // S5 (owner): Discard wears Prism3's destructive button, as the dialog's guard did
  discard.onclick = onDiscard;
  box.append(h('h2', 'p3-review-sectitle', guard.title), h('p', 'p3-review-line', guard.body), row('p3-review-actions', [cancel, discard]));
  // Focus moves once, as the card appears: a later redraw of Start leaves it where the designer put it. Focus alone scrolls
  // only Cancel into view, which cuts the card off below it when the button that asked is near the window's foot.
  if (!once.focused) { once.focused = true; queueMicrotask(() => { cancel.focus(); box.scrollIntoView({ block: 'nearest' }); }); }
  return box;
};

/** The waiting choice's confirm, or nothing. The words are worked out again as the card is drawn, never kept from the
 *  click: an edit made since then changes what a replace would discard, and with nothing left to lose the choice loads
 *  at once. */
const waitingCard = (lend: StartLend): HTMLElement | null => {
  const w = waiting;
  if (!w) return null;
  const guard = lend.guardFor(w.choice, adding);
  if (guard) return guardCard(guard, w, () => { waiting = null; redraw(); backTo(w.back)?.focus(); }, () => { waiting = null; w.run(adding); });
  waiting = null;
  queueMicrotask(() => w.run(adding));
  return null;
};

const choiceSources = (lend: StartLend): Node[] => {
  const out: Node[] = [];
  // ── a color (with Start blank) ─────────────────────────────────────────────────────────────────
  const c1 = hook(h('div', 'p3-docs-card'), 'start-source-color');
  c1.append(h('h2', 'p3-review-sectitle', START_COPY.fromColor));
  const row1 = h('div', 'p3-start-row');
  const field = h('div', 'p3-colorfield');
  const start = hex(oklchToRgb(brandState.primary));
  const swatch = hook(h('input', 'p3-color-input'), 'start-color');
  swatch.type = 'color'; swatch.value = (draft.hex !== null && readHex(draft.hex)?.toLowerCase()) || start;
  swatch.setAttribute('aria-label', 'Brand color');
  swatch.setAttribute('data-content', '');
  const hexIn = hook(h('input', 'p3-hex-input'), 'start-hex');
  hexIn.type = 'text'; hexIn.value = draft.hex ?? start; hexIn.spellcheck = false; hexIn.autocomplete = 'off';
  hexIn.setAttribute('aria-label', 'Brand color hex');
  field.append(swatch, hexIn);
  const go = btn('start-go', 'Start from this color', 'p3-btn p3-btn-primary');
  const blank = btn('start-blank', 'Start blank');
  blank.onclick = () => pick(lend, { input: BLANK_BRAND(), origin: { kind: 'new' } }, { role: 'start-blank' });
  row1.append(field, go, blank);
  const err1 = hook(h('p', 'p3-start-err'), 'start-color-error');
  err1.id = 'p3-startarea-color-error';
  err1.setAttribute('role', 'alert');
  const refuse = (on: boolean): void => {
    err1.textContent = on ? HEX_ERROR : '';
    if (on) { hexIn.setAttribute('aria-invalid', 'true'); hexIn.setAttribute('aria-describedby', err1.id); }
    else { hexIn.removeAttribute('aria-invalid'); hexIn.removeAttribute('aria-describedby'); }
  };
  swatch.oninput = () => { draft.hex = hexIn.value = swatch.value; refuse(false); retype('start-go'); };
  hexIn.oninput = () => { draft.hex = hexIn.value; const v = readHex(hexIn.value); if (v) { swatch.value = v.toLowerCase(); refuse(false); } retype('start-go'); };
  go.onclick = () => {
    const v = readHex(hexIn.value);
    if (!v) { refuse(true); hexIn.focus(); return; }
    pick(lend, { input: seedFromColor(v), origin: { kind: 'new' } }, { role: 'start-go' });
  };
  c1.append(row1, err1);
  if (adding) c1.append(hook(h('p', 'p3-review-hint', START_COPY.replacesHint), 'start-replaces-hint'));
  out.push(c1);

  // ── an example: it replaces the open brand (Q5345.2 A, its words Q5484.6 A) ──────────────────────────────────────────
  const c2 = hook(h('div', 'p3-docs-card'), 'start-source-examples');
  const says = adding ? START_COPY.replacesHint : START_COPY.examplesHint(lend.host, lend.open());
  c2.append(h('h2', 'p3-review-sectitle', START_COPY.examples), ...(says ? [hook(h('p', 'p3-review-hint', says), 'start-examples-hint')] : []));
  const chips = h('div', 'p3-start-chips');
  for (const name of Object.keys(BRANDS)) {
    const chip = btn('start-example', '');
    chip.classList.add('p3-start-chip');
    chip.dataset.example = name;
    const dot = h('span', 'p3-start-dot');
    dot.setAttribute('data-content', '');
    dot.style.background = hex(oklchToRgb(BRANDS[name].primary));
    chip.append(dot, h('span', undefined, BRANDS[name].name ?? name));
    chip.onclick = () => pick(lend, { input: BRANDS[name], origin: { kind: 'example', id: name } }, { role: 'start-example', example: name });
    const desc = hook(h('span', 'p3-review-hint', EXAMPLE_DESCRIPTIONS[name] ?? ''), 'start-example-desc');
    desc.id = `p3-startarea-ex-${name}`;
    chip.setAttribute('aria-describedby', desc.id);
    const ex = h('div', 'p3-start-ex');
    ex.append(chip, desc);
    chips.append(ex);
  }
  c2.append(chips);
  out.push(c2);

  // ── a design.md: paste it, or upload it ────────────────────────────────────────────────────────
  const c3 = hook(h('div', 'p3-docs-card'), 'start-source-import');
  const head = h('div', 'p3-start-headrow');
  head.append(h('h2', 'p3-review-sectitle', START_COPY.importMd));
  const upload = hook(h('button', 'p3-btn'), 'start-upload');
  upload.type = 'button';
  upload.append(glyph('upload'), h('span', 'p3-btn-label', 'Upload…'));
  const file = hook(h('input', 'p3-start-file'), 'start-file');
  file.type = 'file'; file.accept = IMPORT_ACCEPT; file.tabIndex = -1;
  file.setAttribute('aria-hidden', 'true');
  upload.onclick = () => file.click();
  head.append(upload, file);
  const paste = hook(h('textarea', 'p3-start-paste'), 'start-paste');
  paste.placeholder = 'Paste a design.md brief';
  paste.setAttribute('aria-label', 'Paste a design.md brief');
  paste.spellcheck = false;
  const imp = btn('start-import', adding ? START_COPY.addUse : 'Import');
  imp.classList.add('p3-start-go');
  paste.value = draft.paste;
  imp.disabled = !draft.paste.trim();
  paste.addEventListener('input', () => { draft.paste = paste.value; typed(); imp.disabled = !paste.value.trim(); retype('start-import'); });
  const err3 = hook(h('p', 'p3-start-err'), 'start-import-error');
  err3.setAttribute('role', 'alert');
  err3.textContent = draft.pasteError;
  const showErr = (t: string): void => { err3.textContent = draft.pasteError = t; };
  imp.onclick = () => {
    const r = validatePaste(paste.value);
    if ('error' in r) { showErr(importErrorText(r.error)); return; }
    showErr('');
    if (adding) { const refused = addIt(lend, r.input); if (refused) showErr(refused); else { draft.paste = ''; typed(); } return; }
    pick(lend, { input: r.input, origin: { kind: 'import', label: String(r.input.id ?? 'design.md') } }, { role: 'start-import' });
  };
  file.onchange = async () => {
    showErr('');
    const f = file.files?.[0];
    if (!f) return;
    const mine = ++readGen;
    const read = await readDesignMdFile(f);
    file.value = '';
    if (mine !== readGen) return;   // A14: Start was left, or another file chosen, while this one was read
    if ('error' in read) { showErr(read.error); return; }
    const res = validateDesignMd(read.text);
    if ('error' in res) { showErr(importErrorText(res.error)); return; }
    if (adding) { const refused = addIt(lend, res.input); if (refused) showErr(refused); return; }
    pick(lend, { input: res.input, origin: { kind: 'import', label: String(res.input.id ?? f.name) } }, { role: 'start-upload' });
  };
  c3.append(head, paste, row('p3-start-row', [imp]), err3);
  out.push(c3);
  // Q5484.6 A: the question opens under the row of the button that was pressed, not at the top of the page.
  const back = waiting?.back, asked = waitingCard(lend);
  if (asked && back) [c1, c2, c3].map((c) => c.querySelector(selectorOf(back))).find(Boolean)?.closest('.p3-start-ex, .p3-start-row, .p3-start-headrow')?.after(asked);
  return out;
};

const scanNow = (lend: StartLend, read: ScopeRead): void => { lastRead = read; set({ phase: 'scanning', reading: null }); lend.scan(read); };
/** "From this Figma file": the scope control, with the page's frames folded under it (#5563). */
const scopeCard = (c: ScopeControl): HTMLElement => {
  const card = h('div', 'p3-docs-card');
  const list = hook(h('details', 'p3-review-more'), 'scan-frames-fold');
  const sum = h('summary', 'p3-review-whysum', `${SCOPE_COPY.frames} `);
  sum.append(c.count);
  list.append(sum, h('p', 'p3-review-hint', SCOPE_COPY.framesHint), c.frames);
  card.append(h('h2', 'p3-review-sectitle', START_COPY.fromFile), c.choices, list);
  return card;
};

const hostSources = (lend: StartLend): Node[] => {
  if (lend.host === 'figma') {
    const themed = lend.themed();
    if (themed === null) return [hook(h('p', 'p3-review-line', START_COPY.reading), 'review-reading')];
    if (themed) {
      const p = hook(h('p', 'p3-review-line', `${START_COPY.themed} `), 'review-themed');
      const link = btn('review-open-theme', START_COPY.themedLink, 'p3-btn p3-btn-ghost');
      link.classList.add('p3-review-link');
      link.onclick = () => lend.openTheme();
      p.append(link, '.');
      return [p];
    }
    if (PRISM3_HOST === 'figma') return [scopeCard(scopes ??= scopeControl(lend.scope, 'review-from-file', (read) => scanNow(lend, read)))];
  }
  const card = h('div', 'p3-docs-card');
  const input = hook(h('input', 'p3-review-file'), 'review-scan-file');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.setAttribute('aria-label', START_COPY.openScan);
  const open = btn('review-open-scan', START_COPY.openScan, 'p3-btn p3-btn-primary');
  open.onclick = () => input.click();
  input.onchange = () => {
    const f = input.files?.[0];
    if (!f) return;
    const mine = ++readGen;
    void f.text().then((text) => {
      if (mine !== readGen) return;   // as the design.md upload: another file was chosen, or Start left, while this one was read
      let raw: unknown;
      try { raw = JSON.parse(text); } catch (e) { set({ phase: 'error', source: 'import', message: START_COPY.notAReport((e as Error).message) }); return; }
      review(raw, 'import', nameOfScanFile(f.name));
    });
  };
  card.append(open, input, h('p', 'p3-review-hint', START_COPY.openScanHint));
  return [card];
};

/** The review's bar (Q5484.2 A): what stops the draft and the replace question, each over the buttons that raise it, then the
 *  count and the finish. `more` takes the quieter buttons, which `mountStart` places. */
const finish = (lend: StartLend, s: Extract<StartState, { phase: 'review' }>, more: HTMLElement): Node[] => {
  const rv = s.review, out: Node[] = [];
  const { acceptAll, canUse, checkLines, leftToConfirm, pressUse, reviewDesignMd, reviewSidecar, saveScanName } = reviewView()!;
  if (s.check) {
    const fail = hook(h('div', 'p3-review-fail'), 'review-check');
    fail.setAttribute('role', 'alert');
    fail.append(h('p', 'p3-review-line', START_COPY.checksFailed), ...checkLines(s.check).map((l) => h('p', 'p3-review-hint', l)));
    out.push(fail);
  }
  if (s.refused) {
    const fail = hook(h('div', 'p3-review-fail'), 'review-add-refused');
    fail.setAttribute('role', 'alert');
    fail.append(h('p', 'p3-review-line', s.refused));
    out.push(fail);
  }
  const left = leftToConfirm(rv);
  const count = hook(h('p', 'p3-review-hint', left ? START_COPY.openLeft(left) : ''), 'review-left');
  const all = btn('review-accept-all', START_COPY.acceptAll);
  all.disabled = left === 0;
  all.onclick = () => edit(acceptAll(rv));
  const use = btn('review-use', adding ? START_COPY.addUse : START_COPY.use, 'p3-btn p3-btn-primary');
  use.disabled = !canUse(rv);
  use.onclick = () => {
    const r = pressUse(rv);
    if (r.act === 'use') {
      // One question at a time: this one takes the place of Start over's.
      if (!adding) { askOver = null; pick(lend, { input: r.input, origin: { kind: 'import', label: r.input.id } }, { role: 'review-use' }, () => { touched = false; lend.use(r.input); }); return; }
      const refused = addIt(lend, r.input);
      if (refused) set({ ...s, refused }); else touched = false;
    } else if (r.act === 'show') set({ ...s, check: r.check });
  };
  const exp = btn('review-export', START_COPY.exportDraft, 'p3-btn p3-btn-ghost');
  exp.onclick = () => {
    // #5913 Q2 (owner decision Q-EX8 A): one download, as every export of more than one file is (#2425 A).
    const d = packaged([{ name: START_FILES.draft, text: reviewDesignMd(rv) }, { name: START_FILES.sidecar, text: `${JSON.stringify(reviewSidecar(rv), null, 2)}\n` }], START_FILES.zip);
    lend.download(d.name, d.body, d.mime);
    touched = false; askOver = null; redraw();
  };
  // A stopped scan is not offered as a file: the report format has no way to say it is part of one (#5563).
  const save = s.source === 'scan' && lend.host === 'figma' && !s.partial ? btn('review-save-scan', START_COPY.saveScan, 'p3-btn p3-btn-ghost') : null;
  if (save) save.onclick = () => lend.download(saveScanName(s.fileName), `${JSON.stringify(s.report, null, 2)}\n`, 'application/json');
  const over = btn('review-over', START_COPY.startOver, 'p3-btn p3-btn-ghost');
  over.onclick = () => { waiting = null; if (touched) { askOver = { focused: false }; redraw(); } else startOver(); };
  const asked = waitingCard(lend);
  if (asked) out.push(asked);
  else if (askOver) out.push(guardCard({ title: START_COPY.overTitle, body: START_COPY.overBody, discard: START_COPY.overGo }, askOver,
    () => { askOver = null; redraw(); backTo({ role: 'review-over' })?.focus(); }, startOver));
  more.replaceChildren(...[over, exp, save].filter((n): n is HTMLButtonElement => !!n));
  out.push(row('p3-review-finish', [count, all, use]));
  return out;
};

/** Reset Start (a test seam, and a fresh session's start). */
export const resetStart = (): void => set({ phase: 'pick' });
/** Load a report straight into the review (the web's import, and a test seam). */
export const startReview = (raw: unknown, source: 'scan' | 'import', fileName: string | null = null): void => review(raw, source, fileName);
