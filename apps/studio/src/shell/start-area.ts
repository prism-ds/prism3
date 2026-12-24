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
import {
  BAND_LABEL, NO_EVIDENCE, PICK_ORDER, acceptAll, canUse, changePick, confirmPick, hex, hexToRgb, layersLabel, oklchToRgb, reviewDesignMd, reviewSidecar, rgbToOklch, storedOklch,
  type BrandInput, type DraftCheck, type FileFactsReport, type PickKey, type Review, type ReviewPick, type Section,
} from '@prism3/engine';
import {
  DENSITY_STEPS, FAMILY_LABEL, PALETTE_LABEL, PICK_LABEL, RADIUS_STEPS, START_COPY, brandPreview, candidatesOf, checkLines, coverageLine, draftInput, fileFonts, leftToConfirm,
  nameOfScanFile, overviewOf, paletteSwatches, pressUse, previewOf, reviewOfReport, samePicks, saveScanName, scopeLine, scopeOfReport, shareText, type BrandPreview, type Candidate, type CandidateKey,
} from '../state/start-review';
import { EXAMPLE_DESCRIPTIONS } from '@prism3/engine';
import type { Origin } from '../provenance';
import type { KeptStart } from '../state/kept-work';
import { BRANDS, brandState } from '../state/store';
import {
  BLANK_BRAND, HEX_ERROR, IMPORT_ACCEPT, importErrorText, readDesignMdFile, readHex, seedFromColor, validateDesignMd, validatePaste,
  type GuardText,
} from '../state/start-input';
import { addToFile, droppedLines, type Added } from '../state/start-add';
import { SCOPE_COPY, SCOPE_READS, canScan, type ScanScope, type ScopeRead } from '../state/scan-scope';
import { STARTER_COPY } from '../state/starter-set';
import { STEPS_COPY, startSteps, type StartRead, type StepView } from '../state/start-steps';
import { scopeControl, stopButton, type ScopeControl, type ScopeLend } from './scan-scope';
import { keepFocus, onCommitted } from '../ui/lever-kit';
import { packaged, type Packaged } from '../zip';
import { glyph, h, hook, pageHead, type Glyph, type P3Class } from './dom';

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
  /** #5484 (Q-FR1 A, plugin only): the file's three steps, and what their buttons do. */
  readonly steps?: {
    /** Whether this file is one the steps are for. */
    readonly shown: () => boolean;
    readonly read: () => StartRead;
    readonly setUp: () => void;
    readonly addStarter: () => void;
    readonly stop: () => void;
    readonly openColor: () => void;
    readonly openComponents: () => void;
    readonly openUpdates: () => void;
  };
  /** #5345 step 3: put a brand in as the working brand, an edit of the file (the add's result). */
  readonly put: (input: BrandInput) => void;
};

/** A source's choice: the brand it loads and where it came from (the start dialog's `StartChoice`, #5345). */
export type StartChoice = { readonly input: BrandInput; readonly origin: Origin };

type Reading = Parameters<typeof scopeLine>[0];
type StartState =
  | { readonly phase: 'pick' }
  | { readonly phase: 'scanning'; readonly reading: Reading | null }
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
/** What the host last said there is to scan, the row that says so, and whether its control is open (Q-FR2 A). */
let scopeNow: ScanScope | null = null;
let paintScan: () => void = () => {};
let scanOpen = false;
/** Whether the design.md row's paste box is open. It opens by itself while it holds something, and in the add mode. */
let pasteOpen = false;
/** #5484: whether the steps are drawn, how to draw them again in place, and whether the ways to start another brand show. */
let stepsOn = false;
let paintSteps: () => void = () => {};
let anotherOpen = false;
/** Runs once a second while a run does, for its clock. */
let stepsClock: ReturnType<typeof setInterval> | null = null;
const endClock = (): void => { if (stepsClock !== null) clearInterval(stepsClock); stepsClock = null; };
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
    const r = reviewOfReport(v.report, v.fileName);
    if ('error' in r || !samePicks(r.review, v.picks)) return false;
    touched = true; askOver = null; wrongColor = {};
    set({ phase: 'review', source: v.source, partial: v.partial, fileName: v.fileName, report: r.report, review: v.picks, check: null });
  }
  draft.paste = w.paste ?? '';
  redraw();
  return true;
};
const redraw = (): void => { for (const f of listeners) f(); };
/** Whether Start is on the page the steps are drawn on: not in a scan, its review, or "Add a brand to this file". */
export const startHasSteps = (): boolean => state.phase === 'pick' && !adding;
/** Whether Start draws the steps now (Q-FR1 A): in the plugin, with a brand open, in a file that isn't finished. */
const showsSteps = (lend: StartLend): boolean => PRISM3_HOST === 'figma' && !!lend.steps && startHasSteps() && lend.steps.shown();
/** The file or a run moved: the steps say so in place, so a color being typed below them stays. */
export const startFileMoved = (): void => { if (listeners.size) paintSteps(); };
/** Draw Start afresh, after a choice; with the steps, focus is on the one to do next. */
export const startChosen = (): boolean => {
  anotherOpen = adding = false;
  redraw();
  if (stepsOn) document.querySelector<HTMLElement>('.p3-start-step[aria-current] h2')?.focus();
  return stepsOn;
};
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
  const r = reviewOfReport(raw, fileName);
  // Stopped before it had read a layer: there is nothing to review, so Start is where it was (#5563).
  if (partial && 'report' in r && !r.report.coverage.layers) { set({ phase: 'pick' }); return; }
  if ('error' in r) set({ phase: 'error', source, message: source === 'scan' ? START_COPY.scanFailed(r.error) : START_COPY.notAReport(r.error) });
  else { touched = false; askOver = null; wrongColor = {}; set({ phase: 'review', partial, source, fileName, report: r.report, review: r.review, check: null }); }
};
const edit = (rv: Review): void => { if (state.phase === 'review') { touched = true; askOver = null; set({ ...state, review: rv, check: null, refused: undefined }); } };
const startOver = (): void => { touched = false; askOver = null; set({ phase: 'pick' }); };

const hexOf = (o: { l: number; c: number; h: number } | null): string | null => (o ? hex(oklchToRgb(o)) : null);
const oklchOfHex = (s: string): { l: number; c: number; h: number } | null => {
  const t = s.trim();
  if (!/^#[0-9a-f]{6}$/i.test(t)) return null;
  const o = storedOklch(rgbToOklch(hexToRgb(t)));
  return { l: o.l, c: o.c, h: o.h ?? 0 };
};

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
    if (!held || into.contains(document.activeElement) || (from !== 'scanning' && shown !== 'scanning') || from === shown) return;
    const next = { scanning: 'review-stop', review: 'review-title', error: 'review-scan-again', pick: 'review-from-file', added: 'review-title' }[shown];
    into.querySelector<HTMLElement>(`[data-p3="${next}"]`)?.focus();
  };
  const tier = new MutationObserver(() => { if (!foot.hidden) place(); });
  if (frame) tier.observe(frame, { attributes: true, attributeFilter: ['data-w'] });
  listeners.add(draw);
  cl.push(() => { tier.disconnect(); listeners.delete(draw); waiting = null; readGen++; adding = false; scopes?.destroy(); scopes = null; scopeNow = null; paintScan = () => {}; scanOpen = pasteOpen = stepsOn = anotherOpen = false; paintSteps = () => {}; endClock(); });
  draw();
};

const btn = (role: string, label: string, cls: 'p3-btn' | 'p3-btn p3-btn-primary' | 'p3-btn p3-btn-ghost' = 'p3-btn'): HTMLButtonElement => {
  const b = hook(h('button', cls, label), role);
  b.type = 'button';
  return b;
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
  } else if (state.phase === 'error') {
    const line = hook(h('p', 'p3-review-line', state.message), 'review-error');
    line.setAttribute('role', 'alert');
    const again = state.source === 'scan' ? btn('review-scan-again', START_COPY.scanAgain) : null;
    if (again) again.onclick = () => scanNow(lend, lastRead);
    const over = btn('review-over', START_COPY.startOver, 'p3-btn p3-btn-ghost');
    over.onclick = () => set({ phase: 'pick' });
    out.push(line, row('p3-review-actions', [again, over]));
  } else out.push(...reviewScreen(state));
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

const row = (cls: `p3-${string}`, kids: (Node | null)[]): HTMLElement => {
  const r = h('div', cls as `p3-${string}`);
  r.append(...kids.filter((k): k is Node => !!k));
  return r;
};

/** The ways to start, as cards: the brand color and the list. */
const waysOf = (lend: StartLend): HTMLElement => {
  const color = colorCard(lend);
  const list = hook(h('div', 'p3-docs-card'), 'start-others');
  const ways = h('ul', 'p3-start-ways');
  const example = exampleWay(lend), md = importWay(lend), blank = blankWay(lend), read = scanWay(lend);
  ways.append(...(adding ? [read, md, example, blank] : [example, md, blank, read]).filter((w): w is HTMLElement => !!w));
  list.append(...(adding ? [] : [h('h2', 'p3-docs-cardtitle', START_COPY.others)]), ways);
  const main = h('div', 'p3-start-main');
  main.append(...(adding ? [list, color] : [color, list]));
  // Q5484.6 A: the question opens under the row of the button that was pressed, not at the top of the page.
  const back = waiting?.back, asked = waitingCard(lend);
  if (asked && back) main.querySelector(selectorOf(back))?.closest('.p3-start-chips, .p3-start-row, .p3-start-wayhead')?.after(asked);
  return main;
};
/** The ways to start (Q-FR2 A): the brand color, then the others as one quiet list, then what the color makes. "Add a brand to
 *  this file" puts the list first, since a scan and a design.md are what it adds. */
const sources = (lend: StartLend): Node[] => {
  stepsOn = showsSteps(lend);
  if (!stepsOn) endClock();
  // A file read or a run can finish the file, or show that it isn't: Start then draws the other page.
  paintSteps = () => { if (showsSteps(lend) !== stepsOn) redraw(); };
  if (PRISM3_HOST === 'figma' && stepsOn) return stepsPage(lend);
  return waysPage(lend);
};
const waysPage = (lend: StartLend): Node[] => {
  const preview = adding ? null : previewCard(START_COPY.preview, START_COPY.previewOf, colorNow, () => brandPreview(seedFromColor(colorNow())));
  const main = waysOf(lend);
  const cols = preview ? h('div', 'p3-start-cols') : main;
  if (preview) cols.append(main, preview.el);
  paintPreview = preview?.paint ?? (() => {});
  paintPreview();
  const out: Node[] = [];
  if (lend.host === 'figma' && lend.themed()) {
    const p = hook(h('p', 'p3-review-line', `${START_COPY.themed} `), 'review-themed');
    const link = btn('review-open-theme', START_COPY.themedLink, 'p3-btn p3-btn-ghost');
    link.classList.add('p3-review-link');
    link.onclick = () => lend.openTheme();
    p.append(link, '.');
    out.push(p);
  } else if (!adding && !lend.open()) out.push(hook(h('p', 'p3-review-line p3-start-lead', START_COPY.lead(lend.host)), 'start-lead'));
  return [...out, cols];
};

/** START'S STEPS (#5484, Q-FR1 A): the three, one with a button at a time, then the ways to start another brand, folded. Drawn
 *  again in place as the file and its runs move; a finished step says what it added, and focus, when it was in the steps, goes
 *  to the next one's name (never its button, so a held Enter starts nothing). */
const stepsPage = (lend: StartLend): Node[] => {
  const L = lend.steps!;
  const lead = hook(h('p', 'p3-review-line p3-start-lead'), 'start-lead');
  const list = hook(h('ol', 'p3-start-steps'), 'start-steps');
  list.setAttribute('aria-label', STEPS_COPY.list);
  const card = h('div', 'p3-docs-card');
  card.append(list);
  const preview = previewCard(STEPS_COPY.soFar, START_COPY.previewOf, () => JSON.stringify(lend.current()), () => brandPreview(lend.current()));
  const title = preview.el.querySelector('h2')!;
  const link = (role: string, label: string, go: () => void): HTMLButtonElement => {
    const b = btn(role, label, 'p3-btn p3-btn-ghost');
    b.append(glyph('chevr'));
    b.onclick = go;
    return b;
  };
  const main = (role: string, label: string, off: string | null, go: () => void): HTMLButtonElement => {
    const b = btn(role, label, 'p3-btn p3-btn-primary');
    b.disabled = off !== null;
    b.onclick = go;
    return b;
  };
  const actionsOf = (v: StepView, r: StartRead): (Node | null)[] => {
    const over = v.failed ? link('start-updates', STEPS_COPY.updates, L.openUpdates) : null;
    if (v.key === 'brand') return r.running || r.themed ? [] : [link('start-change', STEPS_COPY.change, L.openColor)];
    if (v.key === 'sets' && v.state === 'done') return [link('start-see', STEPS_COPY.see, L.openComponents)];
    if (v.state !== 'now') return [];
    return v.key === 'setup' ? [main('start-setup', v.failed ? STEPS_COPY.again : STEPS_COPY.setUp, r.off, L.setUp), over]
      : [main('start-add', v.failed ? STEPS_COPY.again : STARTER_COPY.add, r.off, L.addStarter), over ?? link('start-choose', STEPS_COPY.choose, L.openComponents)];
  };
  const stepOf = (v: StepView, i: number, r: StartRead): HTMLElement => {
    const el = hook(h('li', 'p3-start-step'), 'start-step');
    el.dataset.step = v.key;
    el.dataset.state = v.state;
    if (v.state === 'now' || v.state === 'running') el.setAttribute('aria-current', 'step');
    const mark = h('span', 'p3-start-stepmark');
    mark.setAttribute('aria-hidden', 'true');
    mark.append(v.state === 'done' ? glyph('check') : String(i + 1));
    const name = hook(h('h2', 'p3-start-waytitle', v.title), `start-step-${v.key}`);
    name.tabIndex = -1;
    const line = hook(h('p', 'p3-review-hint', v.line), 'start-step-line');
    el.append(mark);
    if (r.running && v.state === 'running') {
      const stop = btn('start-stop', 'Stop');
      stop.setAttribute('aria-label', r.running.stop);
      if (r.running.stopping) stop.setAttribute('aria-disabled', 'true');
      stop.onclick = () => { if (!L.read().running?.stopping) L.stop(); };
      const bar = hook(h('progress', 'p3-op-prog') as HTMLProgressElement, 'start-step-bar');
      bar.setAttribute('aria-label', STEPS_COPY.progress);
      el.append(row('p3-start-wayhead', [name, stop]), bar, line);
      return el;
    }
    const why = v.failed ? hook(h('p', 'p3-start-err', v.failed), 'start-step-failed') : null;
    const off = v.state === 'now' && r.off ? hook(h('p', 'p3-review-hint', r.off), 'start-step-off') : null;
    const acts = actionsOf(v, r).filter((n): n is Node => !!n);
    el.append(...[name, line, why, acts.length ? row('p3-review-actions', acts) : null, off].filter((n): n is HTMLElement => !!n));
    return el;
  };
  let drawn = '';
  const paint = (): void => {
    const r = L.read(), v = startSteps(r), run = r.running;
    // What the run says as it goes changes in place: the clock, the words and the bar.
    const shape = JSON.stringify([v.steps.map((s) => (s.state === 'running' ? [s.key] : s)), run?.stopping, run?.stop, r.off]);
    if (shape !== drawn) {
      drawn = shape;
      const held = list.contains(document.activeElement);
      list.replaceChildren(...v.steps.map((s, i) => stepOf(s, i, r)));
      if (held) (list.querySelector<HTMLElement>('[aria-current] h2') ?? list.querySelector<HTMLElement>('li:last-child h2'))?.focus({ preventScroll: true });
    }
    lead.textContent = v.lead;
    title.textContent = v.steps[1].state === 'done' ? STEPS_COPY.yours : STEPS_COPY.soFar;
    preview.paint();
    const bar = list.querySelector<HTMLProgressElement>('progress'), now = v.steps.find((s) => s.state === 'running');
    if (!bar || !now || !run) { endClock(); return; }
    stepsClock ??= setInterval(() => paintSteps(), 1000);
    bar.max = run.of;
    bar.value = run.at;
    bar.parentElement!.querySelector('[data-p3="start-step-line"]')!.textContent = now.line;
  };
  paint();
  paintSteps = () => { if (showsSteps(lend)) paint(); else redraw(); };
  paintPreview = () => {};
  // Text waiting in the paste box is work, so it is never folded away.
  if (draft.paste.trim()) anotherOpen = true;
  const ways = waysOf(lend);
  const show = btn('start-another', '', 'p3-btn p3-btn-ghost');
  const showWays = (): void => { ways.hidden = !anotherOpen; show.replaceChildren(anotherOpen ? STEPS_COPY.hide : STEPS_COPY.show, h('span', 'p3-sr', STEPS_COPY.ways)); };
  show.onclick = () => { anotherOpen = !anotherOpen; showWays(); };
  showWays();
  const more = h('div', 'p3-docs-card');
  more.append(row('p3-start-wayhead', [row('p3-start-wayname', [h('h2', 'p3-start-waytitle', STEPS_COPY.another), h('p', 'p3-review-hint', STEPS_COPY.anotherHint)]), show]));
  const left = h('div', 'p3-start-main'), cols = h('div', 'p3-start-cols');
  left.append(card, more, ways);
  cols.append(left, preview.el);
  return [lead, cols];
};

/** One way to start: its icon, its name over a line about it, its control at the end, and what opens under it. */
const way = (role: string, icon: Glyph, title: string, hint: string, end: (Node | null)[], under: (Node | null)[] = []): { readonly el: HTMLElement; readonly hint: HTMLElement } => {
  const el = hook(h('li', 'p3-start-way'), role);
  const head = h('div', 'p3-start-wayhead');
  const said = h('p', 'p3-review-hint', hint);
  const ends = h('div', 'p3-start-wayend');
  ends.append(...end.filter((n): n is Node => !!n));
  head.append(row('p3-start-wayname', [h('h3', 'p3-start-waytitle', title), said]), ends);
  el.append(glyph(icon), head, ...under.filter((n): n is Node => !!n));
  return { el, hint: said };
};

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

let paintPreview: () => void = () => {};
/** The brand color that is typed, or the one the field opens on. */
const openingColor = (): string => hex(oklchToRgb(brandState.primary));
const colorNow = (): string => (draft.hex !== null && readHex(draft.hex)?.toLowerCase()) || openingColor();

/** The brand color, which leads (Q-FR2 A). */
const colorCard = (lend: StartLend): HTMLElement => {
  const card = hook(h('section', 'p3-docs-card'), 'start-source-color');
  card.append(h('h2', 'p3-docs-cardtitle', START_COPY.fromColor), h('p', 'p3-review-hint', adding ? START_COPY.replacesHint : START_COPY.colorHint));
  if (adding) card.lastElementChild!.setAttribute('data-p3', 'start-replaces-hint');
  const field = h('div', 'p3-colorfield');
  const swatch = hook(h('input', 'p3-color-input'), 'start-color');
  swatch.type = 'color'; swatch.value = colorNow();
  swatch.setAttribute('aria-label', 'Brand color');
  swatch.setAttribute('data-content', '');
  const hexIn = hook(h('input', 'p3-hex-input'), 'start-hex');
  hexIn.type = 'text'; hexIn.value = draft.hex ?? openingColor(); hexIn.spellcheck = false; hexIn.autocomplete = 'off';
  hexIn.setAttribute('aria-label', 'Brand color hex');
  field.append(swatch, hexIn);
  const go = btn('start-go', 'Start from this color', adding || stepsOn ? 'p3-btn' : 'p3-btn p3-btn-primary');
  const err = hook(h('p', 'p3-start-err'), 'start-color-error');
  err.id = 'p3-startarea-color-error';
  err.setAttribute('role', 'alert');
  const refuse = (on: boolean): void => {
    err.textContent = on ? HEX_ERROR : '';
    if (on) { hexIn.setAttribute('aria-invalid', 'true'); hexIn.setAttribute('aria-describedby', err.id); }
    else { hexIn.removeAttribute('aria-invalid'); hexIn.removeAttribute('aria-describedby'); }
  };
  swatch.oninput = () => { draft.hex = hexIn.value = swatch.value; refuse(false); retype('start-go'); paintPreview(); };
  hexIn.oninput = () => { draft.hex = hexIn.value; const v = readHex(hexIn.value); if (v) { swatch.value = v.toLowerCase(); refuse(false); paintPreview(); } retype('start-go'); };
  go.onclick = () => {
    const v = readHex(hexIn.value);
    if (!v) { refuse(true); hexIn.focus(); return; }
    pick(lend, { input: seedFromColor(v), origin: { kind: 'new' } }, { role: 'start-go' });
  };
  card.append(row('p3-start-row', [field, go]), err);
  return card;
};

/** What that color makes, in the brand's light mode whatever the panel's theme is. A picture: a screen reader hears its line. */
const previewCard = (title: string, said: string, key: () => string, colors: () => BrandPreview | null): { readonly el: HTMLElement; readonly paint: () => void } => {
  const el = hook(h('section', 'p3-docs-card p3-start-preview'), 'start-preview');
  const art = hook(h('div', 'p3-start-art'), 'start-preview-art');
  art.setAttribute('role', 'img');
  art.setAttribute('aria-label', said);
  art.setAttribute('data-specimen', '');
  const part = (cls: P3Class, text: string): HTMLElement => h('span', cls, text);
  const go = part('p3-start-pbtn', START_COPY.previewContinue), no = part('p3-start-pbtn', START_COPY.previewCancel), tag = part('p3-start-ptag', START_COPY.previewTag), box = part('p3-start-pfield', START_COPY.previewField);
  const shades = h('span', 'p3-start-shades');
  art.append(go, no, tag, box, shades);
  el.append(h('h2', 'p3-review-hint', title), art);
  let drawn = '';
  const paint = (): void => {
    const color = key();
    if (color === drawn) return;
    const c = colors();
    if (!c) return;
    drawn = color;
    art.dataset.color = color;
    art.style.background = c.surface;
    go.style.background = c.fill; go.style.color = c.onFill; go.style.borderColor = c.fill;
    no.style.color = c.ink; no.style.borderColor = c.edge;
    tag.style.background = c.tag; tag.style.color = c.tagInk;
    box.style.color = c.hint; box.style.borderColor = c.field;
    shades.replaceChildren(...c.shades.map((x) => { const n = h('span'); n.style.background = x; return n; }));
  };
  return { el, paint };
};

/** An example: it replaces the open brand (Q5345.2 A, its words Q5484.6 A). */
const exampleWay = (lend: StartLend): HTMLElement => {
  const chips = h('div', 'p3-start-chips');
  for (const name of Object.keys(BRANDS)) {
    const chip = btn('start-example', '');
    chip.classList.add('p3-start-chip');
    chip.dataset.example = name;
    const dot = h('span', 'p3-start-dot');
    dot.setAttribute('data-content', '');
    dot.style.background = hex(oklchToRgb(BRANDS[name].primary));
    // Its few words are heard, not drawn: the list is quiet (Q-FR2 A).
    const desc = hook(h('span', 'p3-sr', EXAMPLE_DESCRIPTIONS[name] ?? ''), 'start-example-desc');
    desc.id = `p3-startarea-ex-${name}`;
    chip.setAttribute('aria-describedby', desc.id);
    chip.append(dot, h('span', undefined, BRANDS[name].name ?? name));
    chip.onclick = () => pick(lend, { input: BRANDS[name], origin: { kind: 'example', id: name } }, { role: 'start-example', example: name });
    chips.append(chip, desc);
  }
  const w = way('start-source-examples', 'palette', START_COPY.examples, adding ? START_COPY.replacesHint : lend.open() ? START_COPY.examplesHint(lend.host, true) : '', [], [chips]);
  hook(w.hint, 'start-examples-hint');
  w.hint.hidden = !w.hint.textContent;
  return w.el;
};

/** A brand at its defaults. */
const blankWay = (lend: StartLend): HTMLElement => {
  const blank = btn('start-blank', START_COPY.blank, 'p3-btn p3-btn-ghost');
  blank.append(glyph('chevr'));
  blank.onclick = () => pick(lend, { input: BLANK_BRAND(), origin: { kind: 'new' } }, { role: 'start-blank' });
  return way('start-source-blank', 'empty', START_COPY.blank, adding ? `${START_COPY.blankHint} ${START_COPY.replacesHint}` : START_COPY.blankHint, [blank]).el;
};

/** A design.md: upload it, or open the box and paste it. */
const importWay = (lend: StartLend): HTMLElement => {
  const upload = hook(h('button', 'p3-btn', 'Upload…'), 'start-upload');
  upload.type = 'button';
  const file = hook(h('input', 'p3-start-file'), 'start-file');
  file.type = 'file'; file.accept = IMPORT_ACCEPT; file.tabIndex = -1;
  file.setAttribute('aria-hidden', 'true');
  upload.onclick = () => file.click();
  const paste = hook(h('textarea', 'p3-start-paste'), 'start-paste');
  paste.placeholder = 'Paste a design.md brief';
  paste.setAttribute('aria-label', 'Paste a design.md brief');
  paste.spellcheck = false;
  const imp = btn('start-import', adding ? START_COPY.addUse : 'Import');
  imp.classList.add('p3-start-go');
  paste.value = draft.paste;
  imp.disabled = !draft.paste.trim();
  paste.addEventListener('input', () => { draft.paste = paste.value; typed(); imp.disabled = !paste.value.trim(); retype('start-import'); });
  const err = hook(h('p', 'p3-start-err'), 'start-import-error');
  err.setAttribute('role', 'alert');
  err.textContent = draft.pasteError;
  const showErr = (t: string): void => { err.textContent = draft.pasteError = t; };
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
  const box = row('p3-start-under', [paste, row('p3-start-row', [imp])]);
  const open = opener('start-paste-open', START_COPY.pasteInstead, box, 'p3-startarea-paste', pasteOpen || adding || !!draft.paste.trim(), (on) => { pasteOpen = on; if (on) paste.focus(); });
  return way('start-source-import', 'fileUp', START_COPY.importMd, START_COPY.importHint, [open, upload, file], [box, err]).el;
};

/** A button that opens and closes what is under its row. */
const opener = (role: string, label: string, box: HTMLElement, id: string, on: boolean, moved: (on: boolean) => void): HTMLButtonElement => {
  const b = btn(role, label, 'p3-btn p3-btn-ghost');
  box.id = id;
  box.hidden = !on;
  b.setAttribute('aria-controls', id);
  b.setAttribute('aria-expanded', String(on));
  b.onclick = () => { box.hidden = !box.hidden; b.setAttribute('aria-expanded', String(!box.hidden)); moved(!box.hidden); };
  return b;
};

const scanNow = (lend: StartLend, read: ScopeRead): void => { lastRead = read; set({ phase: 'scanning', reading: null }); lend.scan(read); };
/** A scan. In the plugin, of this file, offered once it has something to read (Q-FR2 A) and never on a file with a Prism3 theme
 *  (#2853 Q7 A). On the web, a scan the plugin saved. */
const scanWay = (lend: StartLend): HTMLElement | null => {
  if (PRISM3_HOST === 'figma' && lend.host === 'figma') return lend.themed() ? null : fileWay(lend);
  const input = hook(h('input', 'p3-review-file'), 'review-scan-file');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.setAttribute('aria-label', START_COPY.openScan);
  const open = btn('review-open-scan', 'Upload…');
  open.setAttribute('aria-label', START_COPY.openScan);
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
  return way('start-source-scan', 'frame', START_COPY.openScan, START_COPY.openScanHint, [open, input]).el;
};
/** "From this Figma file": the scope control under its row, with the page's frames folded under that (#5563). The host may
 *  say there is something to read, or nothing, at any moment, so the row changes in place. */
const fileWay = (lend: StartLend): HTMLElement => {
  const c = scopes ??= scopeControl(lend.scope, 'review-from-file', (read) => scanNow(lend, read), (now) => { scopeNow = now; paintScan(); });
  c.choices.querySelector('[data-p3="review-from-file"]')?.classList.remove('p3-btn-primary');   // the color's is the page's one filled button
  const list = hook(h('details', 'p3-review-more'), 'scan-frames-fold');
  const sum = h('summary', 'p3-review-whysum', `${SCOPE_COPY.frames} `);
  sum.append(c.count);
  list.append(sum, h('p', 'p3-review-hint', SCOPE_COPY.framesHint), c.frames);
  const box = row('p3-start-under', [c.choices, list]);
  const open = opener('start-scan-open', START_COPY.chooseScan, box, 'p3-startarea-scan', scanOpen, (on) => { scanOpen = on; });
  const w = way('start-source-scan', 'frame', START_COPY.fromFile, '', [open], [box]);
  hook(w.hint, 'start-scan-hint');
  paintScan = () => {
    const can = lend.themed() === null ? null : canScan(scopeNow);
    const says = can === null ? START_COPY.reading : can ? START_COPY.fromFileHint : START_COPY.noFrames;
    if (w.hint.textContent !== says) w.hint.textContent = says;
    w.el.dataset.off = String(!can);
    open.hidden = !can;
    box.hidden = !can || !scanOpen;
  };
  paintScan();
  return w.el;
};

const SECTION_TITLE: Record<Section, string> = { check: START_COPY.check, found: START_COPY.found, default: START_COPY.defaults };

const reviewScreen = (s: Extract<StartState, { phase: 'review' }>): Node[] => {
  const rv = s.review;
  const cov = hook(h('p', 'p3-review-hint', `${scopeOfReport(s.report)} · ${coverageLine(s.report)}`), 'review-coverage');
  const list = hook(h('div', 'p3-docs-card p3-review-list'), 'review-list');
  const fonts = fileFonts(s.report), cands = candidatesOf(s.report, rv);
  for (const sec of ['check', 'found', 'default'] as const) {
    const picks = PICK_ORDER.map((k) => rv.picks[k]).filter((p) => p.section === sec);
    if (!picks.length) continue;
    const rows = picks.map((p) => pickRow(rv, p, fonts, cands));
    const g = hook(h(sec === 'default' ? 'details' : 'section', 'p3-review-section'), `review-section-${sec}`);
    g.append(h(sec === 'default' ? 'summary' : 'h2', 'p3-docs-cardtitle', SECTION_TITLE[sec]), ...rows);
    list.append(g);
  }
  return [...(s.partial ? [hook(h('p', 'p3-review-line', START_COPY.partial), 'review-partial')] : []), cov, overview(s.report), preview(rv), list];
};

/** The review's bar (Q5484.2 A): what stops the draft and the replace question, each over the buttons that raise it, then the
 *  count and the finish. `more` takes the quieter buttons, which `mountStart` places. */
const finish = (lend: StartLend, s: Extract<StartState, { phase: 'review' }>, more: HTMLElement): Node[] => {
  const rv = s.review, out: Node[] = [];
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

/** #5563 Track 1, part 1: what the scan found. Three tiles, one stacked bar split by category, and a legend giving each
 *  category's values, uses and share. Raw values only: what is already bound is named beside its category, not drawn. */
const overview = (report: FileFactsReport): HTMLElement => {
  const o = overviewOf(report);
  const box = hook(h('section', 'p3-docs-card p3-review-section'), 'review-overview');
  box.append(h('h2', 'p3-review-sectitle', START_COPY.overviewTitle));
  if (!o.groups.length) return (box.append(hook(h('p', 'p3-review-line', START_COPY.overviewNone), 'review-overview-none')), box);
  const tiles = hook(h('div', 'p3-review-tiles'), 'review-overview-tiles');
  for (const [role, label, n] of [['raw', START_COPY.overviewRaw, o.raw], ['distinct', START_COPY.overviewDistinct, o.distinct], ['pages', START_COPY.overviewPages, o.pages]] as const) {
    const t = hook(h('div', 'p3-review-tile'), `review-overview-${role}`);
    t.append(h('span', 'p3-review-tilen', String(n)), h('span', 'p3-review-hint', label));
    tiles.append(t);
  }
  const bar = hook(h('div', 'p3-review-bar'), 'review-overview-bar');
  bar.setAttribute('role', 'img');
  bar.setAttribute('aria-label', START_COPY.overviewBar);
  const legend = h('ul', 'p3-review-legend');
  o.groups.forEach((g) => {
    const seg = hook(h('span', 'p3-review-seg'), 'review-overview-seg');
    seg.style.flexGrow = String(g.uses);
    seg.dataset.group = g.key;
    bar.append(seg);
    const li = hook(h('li', 'p3-review-leg'), 'review-overview-group');
    li.dataset.group = g.key;
    const key = h('span', 'p3-review-key');
    key.dataset.group = g.key;
    const meta = [START_COPY.overviewRow(g.distinct, g.uses), g.bound ? START_COPY.overviewBound(g.bound) : ''].filter(Boolean).join(' · ');
    li.append(key, h('span', 'p3-review-legname', g.label), h('span', 'p3-review-hint', meta), hook(h('span', 'p3-review-pvalue', shareText(g)), 'review-overview-share'));
    legend.append(li);
  });
  box.append(tiles, bar, legend);
  return box;
};

/** The pinned preview (Q-SR3 A): a button, a text block and a surface in the draft theme, redrawn with every change. */
const preview = (rv: Review): HTMLElement => {
  const box = hook(h('div', 'p3-review-preview'), 'review-preview');
  const c = previewOf(draftInput(rv));
  if (!c) return box;
  box.style.background = c.surface;
  box.style.color = c.text;
  // The file's body face where this machine has it, else the panel's own face, never the browser's serif.
  box.style.fontFamily = c.font ? `"${c.font}", var(--p3-font-ui)` : 'var(--p3-font-ui)';
  const text = hook(h('p', 'p3-review-ptext', START_COPY.previewText), 'review-preview-text');
  const b = hook(h('span', 'p3-review-pbtn', START_COPY.previewButton), 'review-preview-button');
  b.style.background = c.fill;
  b.style.color = c.onFill;
  b.style.borderRadius = `${c.radius}px`;
  box.dataset.fill = c.fill;
  box.append(text, b);
  return box;
};

/** One option of a pick: its words after an optional sample, and the tick once it is the choice (Q5484.2 A). */
const option = (role: string, label: string, pressed: boolean, onPick: () => void, sample?: HTMLElement, note?: string): HTMLButtonElement => {
  const b = btn(role, '');
  const words = h('span', undefined, label);
  if (note) words.append(' ', h('span', 'p3-review-note', note));
  b.append(...(sample ? [sample] : []), words, ...(pressed ? [glyph('check')] : []));
  b.setAttribute('aria-pressed', String(pressed));
  b.onclick = onPick;
  return b;
};
const chip = (color: string): HTMLElement => {
  const c = h('span', 'p3-review-chip');
  c.style.background = color;
  return c;
};

/** One pick, a row: its name, its options with the choice marked, its band and state, then "Why" and what else it offers. */
const pickRow = (rv: Review, p: ReviewPick, fonts: readonly string[], cands: ReturnType<typeof candidatesOf>): HTMLElement => {
  const r = hook(h('div', 'p3-review-pick'), 'review-pick');
  r.dataset.pick = p.key;
  r.dataset.state = p.state;
  r.dataset.band = p.band;
  // #6336: the row is a group named by its heading, and its Confirm says of what, as its color field does.
  const name = h('h3', 'p3-review-pname', PICK_LABEL[p.key]);
  name.id = `p3-review-pick-${p.key}`;
  r.setAttribute('role', 'group');
  r.setAttribute('aria-labelledby', name.id);
  const band = hook(h('span', 'p3-review-band', BAND_LABEL[p.band]), 'review-band');
  band.dataset.band = p.band;
  let stateEl: HTMLElement;
  if (p.state === 'open') {
    const b = btn('review-confirm', START_COPY.confirm);
    b.setAttribute('aria-label', `${START_COPY.confirm}, ${PICK_LABEL[p.key]}`);
    b.onclick = () => edit(confirmPick(rv, p.key));
    stateEl = b;
  } else stateEl = hook(h('span', 'p3-review-state', p.state === 'changed' ? START_COPY.changed : START_COPY.confirmed), 'review-state');
  const why = hook(h('details', 'p3-review-why'), 'review-why');
  why.append(h('summary', 'p3-review-whysum', START_COPY.why));
  if (p.evidence.length) for (const e of p.evidence) why.append(hook(h('p', 'p3-review-hint', e.text), 'review-evidence'));
  else why.append(hook(h('p', 'p3-review-hint', NO_EVIDENCE), 'review-evidence'));
  const { options, asks } = control(rv, p, fonts);
  options.append(row('p3-review-asks', [why, ...asks, p.key in cands ? candidateList(cands[p.key as CandidateKey]) : null]));
  r.append(name, options, row('p3-review-pmeta', [band, stateEl]));
  return r;
};

/** #5563 Track 1, part 2: what the scan found behind a pick, one line each with its layers, so a choice shows what it would
 *  cover. A color pick's candidates are its swatches above; the rest are listed here, never applied from the list. */
const candidateList = (cs: readonly Candidate[]): HTMLElement => {
  const box = hook(h('div', 'p3-review-cands'), 'review-candidates');
  box.append(h('p', 'p3-review-hint', START_COPY.candidatesTitle));
  if (!cs.length) return (box.append(hook(h('p', 'p3-review-hint', START_COPY.candidatesNone), 'review-candidates-none')), box);
  const ul = h('ul', 'p3-review-candlist');
  for (const c of cs) ul.append(hook(h('li', 'p3-review-hint', `${c.label} · ${layersLabel(c.layers)}`), 'review-candidate-row'));
  return (box.append(ul), box);
};

/** The pick's own options (Q-SR7, Q-SR8, Q-SR9 A), and what a color pick offers beside "Why". Each change confirms the pick
 *  (`changePick`). */
const control = (rv: Review, p: ReviewPick, fonts: readonly string[]): { readonly options: HTMLElement; readonly asks: readonly HTMLElement[] } => {
  const c = hook(h('div', 'p3-review-control'), 'review-control');
  const k = p.key as PickKey;
  const asks: HTMLElement[] = [];
  let opts: HTMLElement[] = [];
  if (k === 'primary' || k === 'accent') {
    const cur = hexOf((p as ReviewPick<'primary'>).value);
    const color = (role: string, o: { readonly hex: string; readonly layers?: number; readonly value: { l: number; c: number; h: number } | null }): HTMLElement =>
      option(role, o.hex, cur === o.hex, () => edit(changePick(rv, k, o.value)), chip(o.hex), o.layers === undefined ? undefined : layersLabel(o.layers));
    const found = p.candidates ?? [];
    opts = found.map((cd) => color('review-candidate', cd));
    // A color picked from the rest of the file, or typed, joins the row, so the choice is always one of its options.
    if (cur && !found.some((cd) => cd.hex === cur)) opts.push(color('review-candidate', rv.fileColors.find((fc) => fc.hex === cur) ?? { hex: cur, value: (p as ReviewPick<'primary'>).value }));
    if (k === 'accent') opts.push(option('review-no-accent', START_COPY.noAccent, p.value === null, () => edit(changePick(rv, 'accent', null))));
    const more = hook(h('details', 'p3-review-more'), 'review-file-colors');
    more.append(h('summary', 'p3-review-whysum', START_COPY.pickFromFile), row('p3-review-swatches', rv.fileColors.map((fc) => color('review-file-color', fc))));
    const type = hook(h('details', 'p3-review-more'), 'review-type-color');
    const enter = hook(h('input', 'p3-text-input p3-value p3-review-field'), 'review-enter-color');
    enter.type = 'text';
    enter.placeholder = '#rrggbb';
    enter.setAttribute('aria-label', `${START_COPY.enterColor}, ${PICK_LABEL[k]}`);
    const wrong = hook(h('p', 'p3-start-err'), 'review-color-error');
    wrong.id = `p3-review-color-error-${k}`;
    wrong.setAttribute('role', 'alert');
    onCommitted(enter, (v) => {
      const o = oklchOfHex(v);
      if (o) { delete wrongColor[k]; edit(changePick(rv, k, o)); return; }
      if (v.trim()) wrongColor[k] = v; else delete wrongColor[k];   // an emptied field asks for nothing
      if (enter.isConnected) sayWrong(); else redraw();   // the press that took focus may have redrawn first
    });
    const sayWrong = (): void => {
      const bad = wrongColor[k] !== undefined;
      wrong.textContent = bad ? HEX_ERROR : '';
      if (bad) { enter.setAttribute('aria-invalid', 'true'); enter.setAttribute('aria-describedby', wrong.id); }
      else { enter.removeAttribute('aria-invalid'); enter.removeAttribute('aria-describedby'); }
    };
    if (wrongColor[k] !== undefined) { enter.value = wrongColor[k]!; sayWrong(); }
    type.append(h('summary', 'p3-review-whysum', START_COPY.enterColor), enter, wrong);
    if (wrongColor[k] !== undefined) type.open = true;   // the message stays in view through a redraw
    asks.push(more, type);
  } else if (k === 'actionPalette') {
    const sw = paletteSwatches(rv);
    opts = (['primary', 'accent', 'neutral'] as const).map((pal) => {
      const s = sw[pal];
      const b = option('review-palette', PALETTE_LABEL[pal], p.value === pal, () => edit(changePick(rv, 'actionPalette', pal)), s ? chip(s.fill) : undefined);
      b.dataset.palette = pal;
      b.disabled = !s;
      return b;
    });
  } else if (k === 'families') {
    const f = (p as ReviewPick<'families'>).value;
    const listId = 'p3-review-fonts';
    const list = h('datalist', 'p3-review-fontlist');
    list.id = listId;
    for (const font of fonts) { const o = document.createElement('option'); o.value = font; list.append(o); }
    c.append(list);
    for (const slot of ['display', 'body', 'code'] as const) {
      const inp = hook(h('input', 'p3-text-input p3-value p3-review-field'), `review-font-${slot}`);
      inp.type = 'text';
      inp.value = f[slot] ?? '';
      inp.setAttribute('list', listId);
      inp.placeholder = START_COPY.enterFont;
      onCommitted(inp, (v) => edit(changePick(rv, 'families', { ...f, [slot]: v.trim() || null })));
      const label = h('label', 'p3-review-hint', FAMILY_LABEL[slot]);
      label.append(' ', inp);
      opts.push(label);
    }
  } else if (k === 'density') {
    opts = DENSITY_STEPS.map(([v, label]) => option('review-density', label, p.value === v, () => edit(changePick(rv, 'density', v))));
  } else {
    const steps: number[] = [...RADIUS_STEPS];
    if (!steps.includes(p.value as number)) steps.push(p.value as number);
    steps.sort((a, b) => a - b);
    opts = steps.map((v) => {
      const corner = h('span', 'p3-review-corner');
      corner.style.borderTopLeftRadius = `${4 * v}px`;
      return option('review-radius', String(v), p.value === v, () => edit(changePick(rv, 'radiusScale', v)), corner);
    });
  }
  c.append(row(k === 'families' ? 'p3-review-fonts' : 'p3-review-swatches', opts));
  return { options: c, asks };
};

/** Reset Start (a test seam, and a fresh session's start). */
export const resetStart = (): void => set({ phase: 'pick' });
/** Load a report straight into the review (the web's import, and a test seam). */
export const startReview = (raw: unknown, source: 'scan' | 'import', fileName: string | null = null): void => review(raw, source, fileName);
