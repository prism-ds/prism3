/**
 * REMAP (#5563, owner decisions 2026-12-23): the rail's seventh area, plugin only, after Docs. It finds the values on a
 * page that aren't from this brand, matches each to one of the brand's roles, previews what will change, and changes it. It is
 * in development builds only (`REMAP_AREA`, `pages.ts`).
 *
 *   · Before a scan (R3 A): the scope control, with the page's frames beside it, or under it in a narrow window. Nothing is
 *     read until Scan is pressed.
 *   · A file that holds none of the brand's variables is told so, with the way to Updates. An empty file holds the area on
 *     the rail, as it holds every area but Start (`rail.ts`).
 *   · Found: what was read, what isn't on this brand by category, each with a tick, and what was left out.
 *   · Match: a row for each value, on "Skip" until somebody says otherwise. Auto match fills in the ones a single role has,
 *     suggests a close role, which waits for Use, and asks where several roles share the value.
 *   · Preview: what will look different, what will look the same, and what is left.
 *   · From 960px wide the three sit side by side; under that they are steps (R4 A). The rows, their counts and every word (DRAFT)
 *     are `state/remap.ts`'s.
 *
 * THE PAGE KEEPS ITS PLACE for the session (R5 A): leaving mid-scan lets the scan go on, and coming back shows it, or what it
 * found. A run goes on too, and its result waits here. Matches not applied yet are kept on this computer as they are made, and
 * offered before a scan (`state/remap-left.ts`); a list whose layers have changed since its scan says so.
 *
 *   · Apply writes the matches (`apps/plugin/src/remap-apply.ts`), and shows how far it is, with Stop. The result says how many
 *     layers changed, which did not and why, and what a second scan of the same layers finds.
 */
import {
  GROUPS, REMAP_COPY as C, closeness, editsOf, foundIn, keepOf, leftOutLine, matchRows, nothingLine, readingLine, roleText, rowNow, savedPicks, tallyOf, unreadLine, usesOf, valueText,
  type Candidate, type FoundKey, type GroupId, type Include, type LayerScan, type MatchRow, type MatchTargets, type Picks, type RemapEdit, type RemapSaved, type RemapShown, type SavedMatch,
} from '../state/remap';
import { WIDE, allOf, createLeftBook, decidedOf, hadNow, leftBack, leftOf, readAgain, unreached, type Left, type ReadAgain, type Unread } from '../state/remap-left';
import { SCOPE_COPY, SCOPE_READS, scopeName, type Scope, type ScopeRead } from '../state/scan-scope';
import { checkRow, chipChoice, infoTip, paintSwatch } from '../ui/lever-kit';
import { dayLabel } from './run-time';
import { glyph, h, hook, menuButton, pageHead, type P3Class } from './dom';
import { scopeControl, stopButton, type ScopeLend } from './scan-scope';

export type RemapLend = {
  /** Whether the open file holds this brand's variables: `null` until the host has said. */
  readonly themed: () => boolean | null;
  readonly scan: (scope: ScopeRead | ReadAgain) => void;
  readonly stopScan: () => void;
  readonly scope: ScopeLend;
  readonly openUpdates: () => void;
  readonly openHistory: () => void;
  /** Ask for the matches kept in the file, and, once, for the ones left unapplied on this computer. */
  readonly readSaved: () => void;
  /** Keep the unapplied ones on this computer. */
  readonly keepLeft: (own: Readonly<Record<string, Left>>, gone: readonly string[]) => void;
  /** Select layers on the canvas, by id. */
  readonly showLayers: (ids: readonly string[]) => void;
  readonly startRun: (run: { name: string; read: number; include: { hidden: boolean; locked: boolean }; edits: RemapEdit[]; keep: SavedMatch[] }) => void;
  readonly stopRun: () => void;
  /** This page has come on screen, or left it. */
  readonly shown: () => void;
};

const NONE: Unread = { matches: [], skips: [] };
type At = { pages: number; page: number; layers: number };
/** What was asked: the choice, and the name to call it by. */
type Asked = {
  readonly scope: Scope; readonly name: string;
  /** What was read before, to read again, and what had been decided then, with the entry that keeps it. */
  readonly again?: { readonly read: ReadAgain; readonly left: Pick<Left, 'matches' | 'skips' | 'include' | 'off' | 'auto'> | null; readonly key: string | null };
};
type Step = 'found' | 'match' | 'preview';
type Filter = 'all' | 'needs' | 'skipped';
type FoundState = {
  readonly phase: 'found'; readonly asked: Asked; readonly scan: LayerScan; readonly own: ReadonlySet<string>; readonly targets: MatchTargets | null; readonly include: Include;
  /** Every row under `include`, worked out when that changes and not at each tick. */
  readonly rows: readonly MatchRow[];
  /** The rows with hidden and locked layers both let in, so a match is kept when its tick is taken off. */
  readonly wide: readonly MatchRow[];
  readonly off: ReadonlySet<FoundKey>; readonly picks: Picks; readonly auto: boolean; readonly filter: Filter;
  /** The step in a window too narrow for the three side by side. */
  readonly step: Step;
  /** The groups folded away: the match list's, and the preview's (`will-…`), of which only the first starts open. */
  readonly folded: ReadonlySet<string>;
  /** The entry that keeps these matches until they are applied, once there is something to keep. */
  readonly key: string | null;
  /** The layers have changed since the scan. */
  readonly changed: boolean;
  /** Matches made before this scan that no longer fit. */
  readonly lost: number;
  /** What was decided before this scan, on rows it was stopped before it reached. */
  readonly unread: Unread;
  /** The matches this scan began with, this computer's and the file's. */
  readonly had: readonly SavedMatch[];
};
type RunAt = { readonly done: number; readonly total: number; readonly version: string };
/** What a scan counts, before a run and after it. */
type Counts = { readonly uses: number; readonly own: number; readonly libraries: number };
type State =
  | { readonly phase: 'choose' }
  | { readonly phase: 'scanning'; readonly asked: Asked; readonly at: At | null }
  | FoundState
  | { readonly phase: 'applying'; readonly asked: Asked; readonly from: FoundState; readonly at: RunAt | null }
  /** `shown` is null when nothing was written, and `why` says why. `after` is the second scan's count: null until it lands. */
  | { readonly phase: 'result'; readonly asked: Asked; readonly from: FoundState; readonly shown: RemapShown | null; readonly why: string; readonly after: Counts | 'failed' | null }
  | { readonly phase: 'error'; readonly asked: Asked; readonly message: string };
let state: State = { phase: 'choose' };
let draw: (() => void) | null = null;
/** The matches kept in the file, as last read. */
let saved: RemapSaved = { matches: [], runs: [], count: 0 };
/** The scope line of the page on screen, told of a reading in place, so Stop is never replaced under the pointer. */
let say: ((line: string) => void) | null = null;
/** The run on screen, told how far it is in place, for the same reason. */
let sayRun: ((at: RunAt) => void) | null = null;
/** The page's own scan, for the second one a run ends in: it may end while the page is away. */
let scanAgain: RemapLend['scan'] | null = null;
/** The banner over a found list, shown in place, so an open menu or a list being read is left alone. */
let sayChanged: (() => void) | null = null;
/** The matches not applied yet, on this computer (`state/remap-left.ts`), and how they are sent to be kept. */
const book = /* @__PURE__ */ createLeftBook();
let sendLeft: RemapLend['keepLeft'] | null = null;
/** What was last sent; a session starts with nothing of its own. */
let sentLeft = '{"own":{},"gone":[]}';
const keepLeft = (): void => {
  const now = book.state(), text = JSON.stringify(now);
  if (!now || text === sentLeft) return;
  sentLeft = text;
  sendLeft?.(now.own, now.gone);
};
/** Closing the plugin can't wait or ask, so every answer is kept as it is given. Only an answer changes what is kept: a scan that
 *  was stopped, or one under another brand, can bring back fewer matches than were left, and they stay until somebody goes on. */
const set = (next: State): void => {
  const was = state;
  if (next.phase === 'found' && was.phase === 'found' && !(was.rows === next.rows && was.picks === next.picks && was.auto === next.auto && was.off === next.off)) {
    next = { ...next, unread: unreached(next) };
    next = { ...next, key: book.keep(next.key, leftOf(next, Date.now())) };
    keepLeft();
  }
  state = next;
  draw?.();
};
const countsOf = (scan: LayerScan, own: ReadonlySet<string>, include: Include, rows: readonly MatchRow[]): Counts => {
  const f = foundIn(scan, own, include, rows);
  return { uses: usesOf(rows), own: f.ownUses, libraries: f.libraries };
};
/** What a run answers: how far it is, its end, or that another write holds the file. */
const runMessage = (m: RunMessage): void => {
  if (state.phase !== 'applying') return;
  const { asked, from } = state;
  if (m.kind === 'remap-progress') { state = { ...state, at: m }; sayRun?.(m); return; }
  if (m.kind === 'refused') { if (m.cmd === 'remap' && !m.agent) set({ phase: 'result', asked, from, shown: null, why: m.message, after: null }); return; }
  // What a stopped scan didn't reach wasn't in the run, so it stays.
  if (m.result?.changed) { book.keep(from.key, leftOf({ ...from, rows: [], wide: [], picks: new Map() }, Date.now())); keepLeft(); }
  set({ phase: 'result', asked, from, shown: m.result, why: m.summary, after: null });
  if (m.result) scanAgain?.(readAgain(from.scan));
};

type RunMessage = ({ kind: 'remap-progress' } & RunAt) | { kind: 'remap-result'; summary: string; result: RemapShown | null } | { kind: 'refused'; cmd: string; agent: boolean; message: string };
/** `main.ts` hands over each message of the scan and of the run. */
export const remapHostMessage = (m: ({ kind: 'layer-scan-progress' } & At) | { kind: 'layer-scan-result'; scan: LayerScan; own: readonly string[]; targets: MatchTargets | null } | { kind: 'layer-scan-error'; message: string } | { kind: 'layer-scan-changed' } | { kind: 'remap-left'; file: string; session: string; sets: readonly unknown[] } | { kind: 'remap-saved'; saved: RemapSaved } | RunMessage): void => {
  if (m.kind === 'remap-saved') { const had = JSON.stringify(saved); saved = m.saved; if (state.phase === 'choose' && JSON.stringify(saved) !== had) draw?.(); return; }
  if (m.kind === 'remap-left') { book.hear(m); keepLeft(); if (state.phase === 'choose') draw?.(); return; }
  if (m.kind === 'layer-scan-changed') {
    if (state.phase === 'found') { state = { ...state, changed: true }; sayChanged?.(); }
    // It is said once, and a run that is refused or fails goes back to this list.
    else if (state.phase === 'applying' || state.phase === 'result') state = { ...state, from: { ...state.from, changed: true } };
    return;
  }
  if (m.kind === 'remap-progress' || m.kind === 'remap-result' || m.kind === 'refused') { runMessage(m); return; }
  if (state.phase === 'result' && !state.after && m.kind !== 'layer-scan-progress') {
    const { include } = state.from;
    set({ ...state, after: m.kind === 'layer-scan-error' || m.scan.partial ? 'failed' : countsOf(m.scan, new Set(m.own), include, matchRows(m.scan, new Set(m.own), m.targets, include)) });
    return;
  }
  if (state.phase !== 'scanning') return;
  const { asked } = state;
  if (m.kind === 'layer-scan-progress') { state = { phase: 'scanning', asked, at: m }; say?.(readingLine(asked.scope, m)); }
  else if (m.kind === 'layer-scan-error') set({ phase: 'error', asked, message: m.message });
  // Stopped before it had read a layer: there is nothing to list, so the page is where it was.
  else if (m.scan.partial && !m.scan.coverage.layers) set({ phase: 'choose' });
  else {
    const { again, ...plain } = asked, left = again?.left ?? null;
    const own = new Set(m.own), include = left?.include ?? { hidden: false, locked: false };
    const rows = matchRows(m.scan, own, m.targets, include, saved.matches), wide = matchRows(m.scan, own, m.targets, WIDE, saved.matches);
    const back = left ? leftBack(left, m.scan, own, m.targets, allOf(rows, wide)) : { picks: savedPicks(rows), lost: 0, unread: NONE };
    // With no entry, nothing was decided that the file doesn't hold: what wasn't reached is still in the file, and stays on the list.
    set({ phase: 'found', asked: plain, scan: m.scan, own, targets: m.targets, include, rows, wide, key: again?.key ?? null, changed: false, lost: back.lost, unread: { ...back.unread, held: !again?.key }, had: [...(left?.matches ?? []), ...saved.matches],
      off: new Set(left?.off), picks: back.picks, auto: left?.auto ?? false, filter: 'all', step: 'found', folded: new Set(['will-alike', 'will-left']) });
  }
};
/** Under this height, in px, the line that says what Remap does gives its room to the page (S3 A). */
const SHORT = 520;
/** From this width, in px, Found, Match and Preview sit side by side; under it they are steps (R4 A). */
const SIDE_BY_SIDE = 960;
let themedNow: boolean | null = null;
let readThemed: (() => boolean | null) | null = null;
/** Whether the page is on screen, and so shows a run's result itself. */
export const remapShowing = (): boolean => draw !== null;
/** Whether the file holds the brand may have changed: the page is drawn again only when it did. */
export const remapThemed = (): void => { if (readThemed && readThemed() !== themedNow) draw?.(); };

const btn = (role: string, label: string, cls: P3Class = 'p3-btn'): HTMLButtonElement => { const b = hook(h('button', cls, label), role); b.type = 'button'; return b; };
const box = (cls: P3Class, kids: (Node | null)[]): HTMLElement => { const d = h('div', cls); d.append(...kids.filter((k): k is Node => !!k)); return d; };

export const mountRemap = (into: HTMLElement, lend: RemapLend, cl: (() => void)[]): void => {
  const page = hook(h('div', 'p3-docs p3-remap'), 'remap-page');
  const foot = hook(h('div', 'p3-review-foot p3-remap-foot'), 'remap-foot');
  const top = pageHead(h('h1'));   // Q5484.4 A: the title, its steps and what the scan reads, in the page's title row
  top.classList.add('p3-remap-head');
  into.append(top, page, foot);
  /** What the rows on screen put on the document: an open menu's listener. Let go at each redraw. */
  let rowCleanups: (() => void)[] = [];
  const wide = matchMedia(`(min-width: ${SIDE_BY_SIDE}px)`);
  const start = (asked: Asked): void => { book.settle(); keepLeft(); set({ phase: 'scanning', asked, at: null }); lend.scan(asked.again?.read ?? SCOPE_READS[asked.scope]); };
  sendLeft = lend.keepLeft;
  const control = scopeControl(lend.scope, 'remap-scan', (_, scope, now) => start({ scope, name: scopeName(scope, now) }));
  readThemed = lend.themed;
  scanAgain = lend.scan;
  const short = matchMedia(`(max-height: ${SHORT - 0.02}px)`);
  const says = (): void => { top.dataset.cols = page.dataset.cols = wide.matches ? 'three' : 'one'; top.dataset.says = page.dataset.says = state.phase === 'choose' && !short.matches ? 'line' : 'tip'; };
  short.addEventListener('change', says);
  const resized = (): void => draw?.();
  wide.addEventListener('change', resized);

  /** Which step this is, and how many there are. A step passed has a check. Under 960px only the step in hand has its word; in the
   *  narrow tier the others go too (`chrome.css`). One picture to a screen reader, which hears it as words. */
  const steps = (at: number): HTMLElement => {
    const names = wide.matches ? C.steps.wide : C.steps.one;
    const line = hook(h('div', 'p3-remap-steps'), 'remap-steps');
    line.setAttribute('role', 'img');
    line.setAttribute('aria-label', `${names[at - 1]}, ${C.step(at, names.length)}`);
    names.forEach((name, i) => {
      const one = h('span', 'p3-remap-step');
      one.dataset.at = i + 1 < at ? 'done' : i + 1 === at ? 'now' : 'next';
      const num = h('span', 'p3-remap-stepnum');
      num.append(i + 1 < at ? glyph('check') : String(i + 1));
      one.append(num, h('span', 'p3-remap-stepname', name));
      line.append(one);
    });
    line.append(h('span', 'p3-remap-stepof', `· ${C.step(at, names.length)}`));
    return line;
  };
  const head = (asked: Asked | null, change: boolean, at: number, read: number | null): Node[] => {
    const name = asked ? hook(h('span', 'p3-remap-what'), 'remap-what') : null;
    name?.append(glyph(asked!.scope === 'file' ? 'layers' : 'frame'), h('span', 'p3-scope-fname', asked!.name));
    if (read !== null) name?.append(h('span', 'p3-review-hint p3-remap-count', C.layers(read)));
    const to = change ? btn('remap-change', C.change, 'p3-btn p3-btn-ghost') : null;
    if (to) to.onclick = () => set({ phase: 'choose' });
    const title = hook(h('h1', 'p3-preview-title', C.title), 'remap-title');
    title.tabIndex = -1;
    const tip = infoTip('p3-remap-tip', C.title, C.about);
    tip.button.classList.add('p3-remap-info');
    return [box('p3-remap-title', [title, tip.button, tip.tip, steps(at)]), ...(name || to ? [box('p3-remap-at', [name, to])] : [])];
  };
  /** What Remap does (S3 A): a line under the title until a scan. After one, and in a window under 520px tall, an ⓘ beside
   *  the title instead; `chrome.css` draws the one `data-says` names. */
  const about = (): HTMLElement => hook(h('p', 'p3-review-hint p3-remap-about', C.about), 'remap-about');

  const choose = (): Node[] => {
    if (themedNow === null) return [h('p', 'p3-review-line', C.reading)];
    if (!themedNow) {
      const open = btn('remap-open-updates', C.openUpdates, 'p3-btn p3-btn-primary');
      open.onclick = () => lend.openUpdates();
      const card = hook(h('section', 'p3-docs-card'), 'remap-no-theme');
      card.append(h('h2', 'p3-review-sectitle', C.noTheme), h('p', 'p3-review-hint', C.noThemeWhy), open);
      return [card];
    }
    const what = h('section', 'p3-docs-card');
    what.append(h('h2', 'p3-review-sectitle', C.choose), control.choices);
    const list = h('section', 'p3-docs-card');
    const title = h('h2', 'p3-review-sectitle', `${SCOPE_COPY.frames} `);
    title.append(control.count);
    list.append(title, h('p', 'p3-review-hint', SCOPE_COPY.framesHint), control.frames);
    return [box('p3-remap-choose', [box('p3-remap-left', [what, leftCard(), savedCard()]), list])];
  };

  /** The day something was done, as it reads after other words. */
  const dayOf = (at: Date): string => dayLabel(at, new Date()).replace(/^(Today|Yesterday)$/, (d) => d.toLowerCase());
  /** Matches made and never applied (R5 A), on this computer: each frame's, to go on with or to discard. */
  const leftCard = (): HTMLElement | null => {
    const list = book.list();
    if (!list.length) return null;
    const card = hook(h('section', 'p3-docs-card'), 'remap-not-applied');
    card.append(h('h2', 'p3-review-sectitle', C.notApplied), h('p', 'p3-review-hint', C.leftHint), ...list.map(({ key, left, from, gone }) => {
      const act = (role: string, label: string, cls: P3Class, does: () => void): HTMLButtonElement => {
        const b = btn(role, label, cls);
        b.dataset.key = key;
        b.setAttribute('aria-label', C.forName(label, left.name));
        b.onclick = does;
        return b;
      };
      const redo = (does: () => void) => (): void => { does(); keepLeft(); draw?.(); };
      const line = hook(box('p3-remap-leftrow', [box('p3-remap-words', [h('span', 'p3-remap-ranname', left.name), h('span', 'p3-review-hint', gone ? (from ? C.aside : C.discarded) : C.leftLine(left.count, dayOf(new Date(left.at)), from))]),
        ...(gone ? [act('remap-undo-discard', C.undo, 'p3-btn p3-btn-ghost', redo(book.putBack))]
          : [act('remap-discard', from ? C.later : C.discard, 'p3-btn p3-btn-ghost', redo(() => book.discard(key))), act('remap-continue', C.resume, 'p3-btn', () => start({ scope: left.scope, name: left.name, again: { read: left.read, left, key } }))])]), 'remap-left-row');
      return line;
    }));
    return card;
  };
  /** What earlier runs left in the file (R3 A): how many matches, and the last runs. Nothing on a first visit. */
  const savedCard = (): HTMLElement | null => {
    if (!saved.matches.length && !saved.runs.length) return null;
    const card = hook(h('section', 'p3-docs-card'), 'remap-in-file');
    const history = btn('remap-history', C.openHistory, 'p3-btn p3-btn-ghost');
    history.onclick = () => lend.openHistory();
    card.append(h('h2', 'p3-review-sectitle', C.inFile), h('p', 'p3-review-hint', C.savedLine(saved)),
      ...saved.runs.map((r) => box('p3-remap-ran', [glyph('check'), h('span', 'p3-remap-ranname', r.name), h('span', 'p3-review-hint', C.runLine(r.changed, dayOf(new Date(r.at))))])), box('p3-review-actions', [history]));
    return card;
  };
  const scanning = (s: Extract<State, { phase: 'scanning' }>): Node[] => {
    const line = hook(h('p', 'p3-review-sectitle', readingLine(s.asked.scope, s.at)), 'remap-reading');
    line.setAttribute('role', 'status');
    say = (t) => { line.textContent = t; };
    return [box('p3-docs-card', [line, box('p3-docs-cardrow', [h('p', 'p3-review-hint', SCOPE_COPY.unchanged), stopButton('remap-stop', lend.stopScan)])])];
  };

  /** The found list. */
  const foundCard = (s: FoundState): HTMLElement => {
    const f = foundIn(s.scan, s.own, s.include, s.rows, s.off);
    const line = (role: string, text: string | null, cls: P3Class = 'p3-review-hint'): HTMLElement | null => (text ? hook(h('p', cls, text), role) : null);
    const tiles = h('div', 'p3-review-tiles');
    const picked = f.groups.filter((g) => !s.off.has(g.key));
    for (const [role, label, n] of [['other', C.other, picked.reduce((t, g) => t + g.values, 0)], ['own', C.own, f.own], ['libraries', C.libraries, f.libraries]] as const) {
      const t = hook(h('div', 'p3-review-tile'), `remap-tile-${role}`);
      t.append(h('span', 'p3-review-tilen', n.toLocaleString('en-US')), h('span', 'p3-review-hint', label));
      tiles.append(t);
    }
    const bar = hook(h('div', 'p3-review-bar'), 'remap-bar');
    bar.setAttribute('role', 'img');
    bar.setAttribute('aria-label', C.bar);
    const rows = h('div', 'p3-remap-rows');
    for (const g of f.groups) {
      const seg = h('span', 'p3-review-seg');
      seg.style.flexGrow = String(g.uses);
      seg.dataset.group = g.key;
      bar.append(seg);
      const row = checkRow(`p3-remap-${g.key}`, `remap-group-${g.key}`, C.group[g.key], (on) => {
        const off = new Set(s.off);
        if (on) off.delete(g.key); else off.add(g.key);
        set({ ...s, off });
      });
      row.set(!s.off.has(g.key), C.meta(g));
      const key = h('span', 'p3-review-key');
      key.dataset.group = g.key;
      row.el.querySelector('.p3-check-box')!.after(key);
      rows.append(row.el);
    }
    const ticks = h('div', 'p3-remap-rows');
    for (const mark of ['hidden', 'locked'] as const) {
      if (!f.canJoin[mark]) continue;
      const row = checkRow(`p3-remap-${mark}`, `remap-include-${mark}`, C[mark], (on) => {
        const include = { ...s.include, [mark]: on };
        const rows = matchRows(s.scan, s.own, s.targets, include, saved.matches);
        set({ ...s, include, rows, picks: savedPicks(rows, s.picks, s.rows), had: hadNow(s) });
      });
      row.set(s.include[mark], C.layers(f.canJoin[mark]));
      ticks.append(row.el);
    }
    const nothing = !f.groups.length;
    return panel('remap-found', [h('h2', 'p3-review-sectitle', C.found)], box('p3-remap-body', [
      s.scan.partial ? line('remap-partial', C.partial, 'p3-review-line') : null, line('remap-read', C.read(f)),
      nothing ? line('remap-none', nothingLine(f), 'p3-review-line') : null,
      nothing ? null : tiles, nothing ? null : bar, nothing ? null : line('remap-layers', C.toMatch(f)), nothing ? null : rows, nothing ? null : line('remap-use-is', C.useIs),
      line('remap-left', leftOutLine(f)), ticks.childElementCount ? ticks : null, line('remap-unread', unreadLine(s.scan)),
    ]));
  };
  /** A card with its title over a rule and its content scrolling under it. `role` names the card and where its scroll is kept. */
  const panel = (role: string, top: (Node | null)[], body: Node): HTMLElement => {
    const card = hook(h('section', 'p3-docs-card p3-remap-panel'), role);
    const scroll = h('div', 'p3-remap-scroll');
    scroll.dataset.scroll = role;
    scroll.append(body);
    card.append(box('p3-remap-top', top), scroll);
    return card;
  };
  /** A group of rows under a heading that folds it. */
  const group = (s: FoundState, id: string, name: string, count: string, body: () => (Node | null)[]): HTMLElement => {
    const open = !s.folded.has(id);
    const b = btn('remap-fold', '', 'p3-btn p3-remap-ghead');
    b.dataset.key = id;
    b.setAttribute('aria-expanded', String(open));
    b.append(glyph(open ? 'chev' : 'chevr'), h('span', 'p3-remap-gname', name), h('span', 'p3-review-hint', count));
    b.onclick = () => { const folded = new Set(s.folded); if (open) folded.add(id); else folded.delete(id); set({ ...s, folded }); };
    const heading = h('h3', 'p3-remap-gtitle');
    heading.append(b);
    return box('p3-remap-group', [heading, ...(open ? body() : [])]);
  };
  /** A value's or a role's sample: a color, a letter pair for a text style, or nothing for a length, which its words say. */
  const sample = (category: MatchRow['category'], value: unknown): HTMLElement | null => {
    if (category === 'text') return h('span', 'p3-remap-chip p3-remap-aa', 'Aa');
    if (category !== 'color' || typeof value !== 'string') return null;
    const c = h('span', 'p3-remap-chip');
    paintSwatch(c, { hex: value.slice(0, 7), alpha: value.length === 9 ? parseInt(value.slice(7), 16) / 255 : 1 });
    return c;
  };
  const row = (s: FoundState, r: MatchRow): HTMLElement => {
    const now = rowNow(r, s.picks, s.auto), shown = now.picked ?? now.suggested;
    const el = hook(h('div', 'p3-remap-row'), 'remap-row');
    el.dataset.key = r.key;
    const uses = [C.uses(r.layers.length), r.note].filter(Boolean).join(' · ');
    const from = box('p3-remap-from', [sample(r.category, r.value), box('p3-remap-words', [h('span', 'p3-remap-name', valueText(r)), h('span', 'p3-review-hint', uses)])]);
    const decide = (id: string | null): void => { const picks = new Map(s.picks); picks.set(r.key, id); set({ ...s, picks }); };

    const field = btn('remap-pick', '', 'p3-btn p3-remap-pick');
    field.dataset.key = r.key;
    field.dataset.on = String(!!now.picked);
    field.setAttribute('aria-haspopup', 'menu');
    const words = closeness(r, now);
    field.setAttribute('aria-label', `${valueText(r)}, ${C.groupName[r.group]}, ${uses}: ${shown ? roleText(shown) : C.skip}. ${words}`);
    const role = shown ? h('span', 'p3-remap-name', roleText(shown)) : h('span', 'p3-remap-skip', C.skip);
    field.append(...[shown ? sample(r.category, shown.value) : null, role].filter((x): x is HTMLElement => !!x), glyph('chev'));

    const menu = hook(h('div', 'p3-menu p3-remap-menu'), 'remap-menu');
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', valueText(r));
    const items = (): HTMLElement[] => [...menu.querySelectorAll<HTMLElement>('button')];
    const item = (key: string, kids: (Node | null)[], act: () => void, on?: boolean): HTMLButtonElement => {
      const b = btn(key, '', 'p3-menu-item');
      b.setAttribute('role', on === undefined ? 'menuitem' : 'menuitemradio');
      if (on !== undefined) b.setAttribute('aria-checked', String(on));
      if (on) b.setAttribute('aria-current', 'true');
      b.append(...kids.filter((k): k is Node => !!k));
      b.onclick = () => { drop.close(true); act(); };
      return b;
    };
    // Filled as it opens: a long list has hundreds of rows, and one menu is open at a time.
    const fill = (): void => {
      const role = (c: Candidate, i: number): HTMLElement => item('remap-role', [sample(r.category, c.value), h('span', 'p3-remap-name', roleText(c)), i === 0 && !c.exact ? h('span', 'p3-menu-note', C.closest) : null], () => decide(c.id), now.picked?.id === c.id);
      const { picked } = now, roles = picked && !r.options.some((c) => c.id === picked.id) ? [...r.options, picked] : r.options;
      const rule = roles.length ? h('div', 'p3-menu-div') : null;
      menu.replaceChildren(...[...roles.map(role), rule, item('remap-skip', [document.createTextNode(C.skip)], () => decide(null), !now.picked && !now.suggested),
        item('remap-show', [document.createTextNode(C.onCanvas(r.layers.length))], () => lend.showLayers(r.layers.map((l) => s.scan.layers[l]!.id)))].filter((n): n is HTMLElement => !!n));
    };
    /** The list scrolls, so the menu is placed on the window, under its field or over it, whichever has the room. */
    const place = (): void => {
      const at = field.getBoundingClientRect(), below = innerHeight - at.bottom, up = below < menu.offsetHeight && at.top > below;
      menu.style.maxHeight = `${Math.max(at.top, below) - 16}px`;
      menu.style.minWidth = `${at.width}px`;
      menu.style.left = `${Math.max(8, Math.min(at.left, innerWidth - menu.offsetWidth - 8))}px`;
      menu.style.top = up ? 'auto' : `${at.bottom + 4}px`;
      menu.style.bottom = up ? `${innerHeight - at.top + 4}px` : 'auto';
    };
    const wrap = box('p3-remap-to', [field]);
    const drop = menuButton({ wrap, btn: field, menu, list: items, before: fill, first: () => { place(); return items().find((x) => x.getAttribute('aria-current') === 'true') ?? items()[0]; }, cleanups: rowCleanups });
    // The list scrolling under an open menu carries the menu with its field, and closes it once the field is out of sight.
    const follow = (e: Event): void => {
      const list = e.target as HTMLElement;
      if (!drop.isOpen() || menu.contains(list)) return;
      const at = field.getBoundingClientRect(), of = list.getBoundingClientRect();
      if (at.bottom > of.top && at.top < of.bottom) place(); else drop.close(false);
    };
    page.addEventListener('scroll', follow, true);
    rowCleanups.push(() => page.removeEventListener('scroll', follow, true));

    const end = h('div', 'p3-remap-end');
    const say = hook(h('span', 'p3-review-hint p3-remap-close', words), 'remap-close');
    if (now.picked?.exact) { say.dataset.tone = 'same'; say.prepend(glyph('check')); }
    if (now.needs && !now.suggested) say.dataset.tone = 'ask';
    end.append(say);
    if (now.suggested) {
      const use = btn('remap-use', C.use, 'p3-btn p3-remap-use');
      use.dataset.key = r.key;
      use.setAttribute('aria-label', `${C.use} ${roleText(now.suggested)}`);
      use.onclick = () => decide(now.suggested!.id);
      end.append(use);
    }
    el.append(from, h('span', 'p3-remap-arrow', '→'), wrap, end);
    el.children[1]!.setAttribute('aria-hidden', 'true');
    return el;
  };
  const matchCard = (s: FoundState, rows: readonly MatchRow[], t: ReturnType<typeof tallyOf>): HTMLElement => {
    const auto = btn('remap-auto', s.auto ? C.clear : C.auto);
    auto.onclick = () => set(s.auto ? { ...s, auto: false, picks: new Map(), filter: 'all' } : { ...s, auto: true });
    const filter = chipChoice(C.filterName, 'remap-filter', [{ v: 'all', l: C.filter.all(rows.length) }, { v: 'needs', l: C.filter.needs(t.needs.length) }, { v: 'skipped', l: C.filter.skipped(t.skipped.length) }], (v) => set({ ...s, filter: v }));
    filter.set(s.filter);
    const count = hook(h('span', 'p3-review-hint', C.matched(t.matched.length, rows.length)), 'remap-matched');
    count.setAttribute('role', 'status');
    const done = new Set(t.matched), shown = new Set(s.filter === 'all' ? rows : t[s.filter]);
    const list = h('div', 'p3-remap-list');
    for (const g of GROUPS) {
      const all = rows.filter((r) => r.group === g), some = all.filter((r) => shown.has(r));
      if (some.length) list.append(group(s, g, C.groupName[g as GroupId], C.matched(all.filter((r) => done.has(r)).length, all.length), () => some.map((r) => row(s, r))));
    }
    if (!shown.size) list.append(hook(h('p', 'p3-review-hint p3-remap-empty', s.filter === 'all' ? C.noneTicked : C.filterNone[s.filter]), 'remap-list-none'));
    return panel('remap-match', [box('p3-remap-toprow', [box('p3-remap-toptitle', [h('h2', 'p3-review-sectitle', C.match), count]), auto]), filter.el], list);
  };
  const previewCard = (s: FoundState, t: ReturnType<typeof tallyOf>): HTMLElement => {
    const list = h('div', 'p3-remap-list');
    for (const k of ['different', 'alike', 'left'] as const) {
      const none = hook(h('p', 'p3-review-hint p3-remap-empty', k === 'different' && !t.matched.length ? C.nothingYet : C.willNone[k]), `remap-none-${k}`);
      const g = group(s, `will-${k}`, C.will[k], C.valuesUses(t[k]), () => (t[k].length ? t[k].map((r) => {
        const to = rowNow(r, s.picks, s.auto).picked;
        const pair = box('p3-remap-pair', [sample(r.category, r.value), to && r.category === 'color' ? sample(r.category, to.value) : null]);
        return box('p3-remap-will', [pair.childElementCount ? pair : null, box('p3-remap-words', [h('span', 'p3-remap-name', to ? `${valueText(r)} → ${roleText(to)}` : valueText(r)), h('span', 'p3-review-hint', [C.groupName[r.group], C.uses(r.layers.length), r.note].filter(Boolean).join(' · '))])]);
      }) : [none]));
      list.append(hook(g, `remap-will-${k}`));
    }
    if (t.matched.length) list.append(hook(h('p', 'p3-review-hint p3-remap-safe', C.safe), 'remap-safe'));
    return panel('remap-preview', [box('p3-remap-toptitle', [h('h2', 'p3-review-sectitle', C.preview), h('span', 'p3-review-hint', C.unchanged)])], list);
  };
  /** Which step a found page is on: 2 of 3 side by side, else Found, Match and Preview are 2, 3 and 4 of 5. */
  const stepOf = (s: FoundState): number => (wide.matches ? 2 : { found: 2, match: 3, preview: 4 }[s.rows.length ? s.step : 'found']);
  /** The same layers read again, whatever is selected by now, with what has been decided. */
  const rescan = (s: FoundState): void => start({ ...s.asked, again: { read: readAgain(s.scan), key: s.key, left: decidedOf(s) } });
  /** What has happened to the list since it was made: matches a fresh scan left out or didn't reach, and layers changed since the scan. */
  const since = (s: FoundState): HTMLElement => {
    const el = hook(h('div', 'p3-remap-since'), 'remap-since');
    el.setAttribute('role', 'status');
    const go = btn('remap-again-changed', C.again);
    go.onclick = () => rescan(s);
    const lines = [s.lost ? hook(h('p', 'p3-review-hint', C.lost(s.lost)), 'remap-lost') : null, s.unread.matches.length ? hook(h('p', 'p3-review-hint', C.unread(s.unread.matches.length)), 'remap-unreached') : null].filter((x) => x !== null);
    sayChanged = () => { el.hidden = false; el.replaceChildren(box('p3-remap-changed', [glyph('warn'), hook(h('span', 'p3-remap-ranname', C.sinceScan), 'remap-changed'), go]), ...lines); };
    if (s.changed) sayChanged(); else { el.hidden = !lines.length; el.append(...lines); }
    return el;
  };
  const found = (s: FoundState): { cards: Node[]; foot: Node[] } => {
    const rows = s.rows.filter((r) => !s.off.has(r.category)), t = tallyOf(rows, s.picks, s.auto);
    const again = btn('remap-again', C.again);
    again.onclick = () => rescan(s);
    if (!s.rows.length) return { cards: [foundCard(s)], foot: [again] };
    const m = t.matched.length;
    const tell = (text: string): HTMLElement => hook(h('span', 'p3-review-hint p3-remap-says', text), 'remap-says');
    const change = m ? C.willChange(m, t.changed, s.scan.coverage.layers) : C.nothingYet;
    const go = btn('remap-apply', C.applyThem(m), 'p3-btn p3-btn-primary');
    go.disabled = !m;
    go.onclick = () => { set({ phase: 'applying', asked: s.asked, from: s, at: null }); lend.startRun({ name: s.asked.name, read: s.scan.coverage.layers, include: s.include, edits: editsOf(s.scan, rows, s.picks, s.auto), keep: keepOf(rows, s.picks, s.auto, s.had) }); };
    if (wide.matches) return { cards: [box('p3-remap-cols', [foundCard(s), matchCard(s, rows, t), previewCard(s, t)])], foot: [tell(change), again, go] };
    const to = (step: Step, role: string, label: string, cls?: P3Class): HTMLButtonElement => { const b = btn(role, label, cls); b.onclick = () => set({ ...s, step }); return b; };
    if (s.step === 'match') return { cards: [matchCard(s, rows, t)], foot: [tell(C.matched(m, rows.length)), to('found', 'remap-back', C.back), to('preview', 'remap-next', C.toPreview(m), 'p3-btn p3-btn-primary')] };
    if (s.step === 'preview') return { cards: [previewCard(s, t)], foot: [tell(change), to('match', 'remap-back', C.back), go] };
    return { cards: [foundCard(s)], foot: [tell(C.matched(m, rows.length)), again, to('match', 'remap-next', C.toMatchStep, 'p3-btn p3-btn-primary')] };
  };

  const applying = (s: Extract<State, { phase: 'applying' }>): Node[] => {
    const line = hook(h('p', 'p3-review-sectitle'), 'remap-running');
    const bar = hook(h('progress', 'p3-op-prog'), 'remap-run-bar') as HTMLProgressElement;
    const saved = hook(h('p', 'p3-review-hint'), 'remap-saved');
    line.setAttribute('role', 'status');
    bar.setAttribute('aria-label', C.title);
    sayRun = ({ done, total, version }) => { line.textContent = C.changing(done, total); bar.max = total; bar.value = done; saved.textContent = C.saved(version); };
    if (s.at) sayRun(s.at); else line.textContent = C.starting;
    return [box('p3-docs-card', [line, bar, saved, box('p3-docs-cardrow', [h('p', 'p3-review-hint', C.stopKeeps), stopButton('remap-stop', lend.stopRun)])])];
  };
  const result = (s: Extract<State, { phase: 'result' }>): { cards: Node[]; foot: Node[] } => {
    const { shown: r, after } = s;
    if (!r) {
      const why = hook(h('p', 'p3-review-hint', s.why), 'remap-not-run');
      why.setAttribute('role', 'alert');
      const back = btn('remap-back', C.toMatches, 'p3-btn p3-btn-primary');
      back.onclick = () => set(s.from);
      return { cards: [box('p3-docs-card', [h('h2', 'p3-review-sectitle', C.notRun), why])], foot: [back] };
    }
    const tiles = h('div', 'p3-review-tiles');
    for (const [role, label, n] of [['changed', C.changed, r.changed], ['left', C.leftAlone, r.left], ['unchanged', C.notChanged, r.unchanged]] as const) {
      const t = hook(h('div', 'p3-review-tile'), `remap-tile-${role}`);
      t.append(h('span', 'p3-review-tilen', n.toLocaleString('en-US')), h('span', 'p3-review-hint', label));
      tiles.append(t);
    }
    const did = hook(h('section', 'p3-docs-card'), 'remap-result');
    did.append(h('h2', 'p3-review-sectitle', (r.stopped ? C.stopped : C.applied)(s.asked.name)), tiles, ...C.ran(r).map((x) => h('p', 'p3-review-hint', x)));
    const again = hook(h('section', 'p3-docs-card'), 'remap-after');
    const before = countsOf(s.from.scan, s.from.own, s.from.include, s.from.rows);
    const line = h('p', 'p3-review-hint', C.afterFailed);
    line.setAttribute('role', 'status');
    again.append(h('h2', 'p3-review-sectitle', after ? C.after : C.afterReading), ...(after === 'failed' ? [line] : !after ? [] : ([[C.usesLeft, after.uses, before.uses], [C.usesOwn, after.own, before.own], [C.valuesLibrary, after.libraries, before.libraries]] as const).map(([label, now, was]) => {
      const [count, rest] = C.was(now, was), end = h('span', 'p3-review-hint', rest);
      end.prepend(h('b', 'p3-remap-now', count));
      return box('p3-docs-cardrow', [h('span', undefined, label), end]);
    })));
    const why = r.misses.length ? hook(h('section', 'p3-docs-card p3-remap-why'), 'remap-why') : null;
    why?.append(box('p3-remap-top', [h('h2', 'p3-review-sectitle', C.why)]), ...r.misses.map((m) => box('p3-remap-miss', [glyph('warn'), box('p3-remap-words', [h('span', undefined, m.what), m.detail ? h('span', 'p3-review-hint', m.detail) : null]), h('span', 'p3-review-hint', C.layers(m.layers))])));
    const next = btn('remap-next', C.next, 'p3-btn p3-btn-primary');
    next.onclick = () => set({ phase: 'choose' });
    return { cards: [box('p3-remap-done', [did, why, again])], foot: [...(r.kept ? [hook(h('span', 'p3-review-hint p3-remap-says', C.kept(r.kept)), 'remap-kept')] : []), next] };
  };

  const failed = (s: Extract<State, { phase: 'error' }>): Node[] => {
    const line = hook(h('p', 'p3-review-line', C.failed(s.message)), 'remap-error');
    line.setAttribute('role', 'alert');
    const again = btn('remap-again', C.again);
    again.onclick = () => start(s.asked);
    return [box('p3-docs-card', [line, box('p3-review-actions', [again])])];
  };

  let drawnStep = '';
  draw = () => {
    themedNow = lend.themed();
    say = null;
    sayRun = null;
    sayChanged = null;
    const s = state;
    // A tick redraws the list it is in, and focus stays on it: on the control of the same row, where there are many. A new step
    // takes focus from the control that led to it: Scan hands it to Stop, and any other step takes it at the title.
    const held = into.contains(document.activeElement);
    const had = held ? document.activeElement as HTMLElement : null;
    const at = had ? `[data-p3="${had.dataset.p3}"]` : '', key = had?.dataset.key;
    const scrolled = new Map([...page.querySelectorAll<HTMLElement>('[data-scroll]')].map((n) => [n.dataset.scroll, n.scrollTop]));
    for (const c of rowCleanups) c();
    rowCleanups = [];
    page.dataset.phase = s.phase;
    says();
    const now = s.phase === 'found' ? found(s) : s.phase === 'result' ? result(s) : null;
    const last = (wide.matches ? C.steps.wide : C.steps.one).length;
    top.replaceChildren(...head(s.phase === 'choose' ? null : s.asked, s.phase === 'found' || s.phase === 'error', s.phase === 'found' ? stepOf(s) : s.phase === 'applying' || s.phase === 'result' ? last : 1, s.phase === 'found' ? s.scan.coverage.layers : null));
    page.replaceChildren(about(), ...(s.phase === 'found' ? [since(s)] : []),
      ...(now ? now.cards : s.phase === 'choose' ? choose() : s.phase === 'scanning' ? scanning(s) : s.phase === 'applying' ? applying(s) : s.phase === 'error' ? failed(s) : []));
    foot.replaceChildren(...(now ? [box('p3-remap-finish', now.foot)] : []));
    foot.hidden = !now;
    for (const n of page.querySelectorAll<HTMLElement>('[data-scroll]')) n.scrollTop = scrolled.get(n.dataset.scroll) ?? 0;
    const stepNow = s.phase === 'found' ? `found ${wide.matches ? '' : s.step}` : s.phase, moved = drawnStep !== '' && drawnStep !== stepNow;
    drawnStep = stepNow;
    if (!held) return;
    const same = [...into.querySelectorAll<HTMLElement>(at)];
    // Use goes once it is pressed: focus moves to its row's field, which now holds what was used.
    const to = moved ? undefined : (key === undefined ? same[0] : same.find((n) => n.dataset.key === key) ?? [...page.querySelectorAll<HTMLElement>('[data-p3="remap-pick"]')].find((n) => n.dataset.key === key));
    (to ?? into.querySelector<HTMLElement>(`[data-p3="${s.phase === 'scanning' || s.phase === 'applying' ? 'remap-stop' : 'remap-title'}"]`))?.focus({ preventScroll: !!to });
  };
  cl.push(() => { draw = null; say = null; sayRun = null; sayChanged = null; book.settle(); keepLeft(); readThemed = null; short.removeEventListener('change', says); wide.removeEventListener('change', resized); for (const c of rowCleanups) c(); control.destroy(); lend.shown(); });
  draw();
  lend.shown();
  lend.readSaved();
};
