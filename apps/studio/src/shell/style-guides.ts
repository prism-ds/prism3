/**
 * Documentation › Style guides (plugin only): which tables the file keeps, and how each is drawn. Update file draws them,
 * Activity shows the run, and Updates › Clean up removes a table Prism3 no longer draws, so this page starts no run and
 * lists none (Q2909.23 A; the page's own run UI, built for UI redesign S11.2, went with #4497).
 *
 * WHAT IT READS AND WRITES, and how. The page's model (the tree, the selection, what the add queues) is
 * `state/style-guides.ts`, pure. What the host said (the catalog, a run's verdict) is the host session, read through
 * `lend.read`; every write goes through the lend too: ask for the catalog, save the settings, show the result in Activity.
 * So this file names no legacy repaint tier (`test-shell-imports.ts`). It subscribes to the host topics it reads, on
 * mount, and drops them on unmount.
 *
 * Copy: every string here is the mockup's, approved by the owner (P12, H4–H10), or shipped. Shipped UI text: US
 * English and `docs/voice-standard.md`. Classes take the `p3-` scope; state is in ARIA attributes.
 */
import { subscribe } from '../state/store';
import type { ActionState, SgRunTable } from '../state/host-session';
import type { StyleGuideCatalog, StyleGuideKind } from '../../../plugin/src/messages';
import {
  treesOf, defaultOpen, boxOf, countsOf, summaryText, kindsOf, hasLengths, DEFAULT_OPTIONS,
  keepSelection, savedOf, readSaved, selectionOf, drawnOf, withAdded, withChoice, addKindOf, addOf, changedOf, guidesChoiceOf, type GuidesChoice, type SavedStyleGuide, type SgNode, type PageOptions,
} from '../state/style-guides';
import { glyph, h, hook, marked, switchEl, type P3Class } from './dom';

/** What `main.ts` lends the page: the host's facts, and the writes. */
export type StyleGuidesLend = {
  readonly read: () => {
    readonly catalog: { readonly catalog: StyleGuideCatalog; readonly error: string | null } | null;
    /** The panel's last run, table by table. */
    readonly run: { readonly tables: readonly SgRunTable[]; readonly stopped: { done: number; total: number } | null } | null;
    /** The panel's own style-guide slot: pending while its run is out, else its last verdict. */
    readonly state: ActionState;
    /** A style guide is running, the panel's or an agent's: the choices wait (owner decision #4 on #1956). */
    readonly busy: boolean;
    /** The panel's run's reading, "done of total", while it runs. */
    readonly progress: { readonly done: number; readonly total: number } | null;
    /** #3170 Q3170.3 A: why the page's writes are off now (Update file's run is out, or the brand did not restore), or
     *  null. Its settings save to the file, so they wait too. */
    readonly off: string | null;
    /** The writes that change what the catalog holds (Apply Theme's and Set up file's slots): when one lands, the page
     *  asks for the catalog again. */
    readonly writes: readonly unknown[];
  };
  readonly request: () => void;
  /** Open Activity on the style guide's result (the verdict pill). */
  readonly showResult: () => void;
};
/** What Documentation adds: the choices are kept in the file, and Update file draws with them. `saved` is the file's record
 *  as the host last said it, `undefined` until the host has answered. `sent` is what a save sends when it is not all of
 *  `rec`: the file keeps its own for the rest (#5817). */
export type StyleGuidesPageLend = StyleGuidesLend & {
  readonly settings: { readonly saved: () => unknown; readonly save: (rec: unknown, add?: 'new' | 'again', sent?: unknown, over?: unknown) => void };
};

// ── the approved words (P12, H4–H10) ──────────────────────────────────────────────────────────────
/** #2909, Documentation › Style guides (Q2909.10 A). #4762 (owner decision on the re-review, finding 1 a): Update file
 *  draws the tables the add queued, not every table, so the first sentence names the add (approved, comment 7357523305). */
const DOCS_INTRO = 'Update file draws the tables you add here, with these settings. A rerun updates each table in place.';
/** #4762 (owner decision, 2026-12-02: line B, approved as written). */
const DOCS_NOT_SET_UP = 'This file isn’t set up yet. The first Update file sets it up.';
/** #4762 (owner decision, 2026-12-02): Docs' add action, which queues the tables the page draws for Update file, as
 *  Components' boxes queue sets: Components' "Add {set} to file" pattern, counted as Draw is (approved, comment 7351965380). */
const addLabel = (n: number): string => (n ? `Add ${n} table${n === 1 ? '' : 's'} to file` : 'Add to file');
/** #5410, DRAFT for the owner: the file's choice, its three answers (owner decision 2026-12-22: Chosen picks tables, All
 *  covers tables added later) and the line under each. */
const CHOICE_LABEL = 'Tables in this file';
const CHOICES: readonly (readonly [GuidesChoice, string, string])[] = [
  ['none', 'None', 'Update file draws no tables. Any already drawn stay until you remove them in Updates › Clean up.'],
  ['all', 'All tables', 'Update file keeps every table in this file, and draws new ones as tokens are added.'],
  ['chosen', 'Chosen tables', 'Update file keeps the tables you add here. One deleted by hand is drawn again.'],
];
/** A catalog the host could not read (owner decision SG4). */
const READ_ERROR = "Couldn't read this file's variables. Close the page and open it again.";
const KIND_LABEL: Record<StyleGuideKind, string> = { color: 'Color', dimension: 'Spacing and size', font: 'Font variables', text: 'Text styles', effect: 'Effect styles', gradient: 'Gradient styles', grid: 'Grid styles', animation: 'Animation styles' };
const KINDS: readonly StyleGuideKind[] = ['color', 'dimension', 'font', 'text', 'effect', 'gradient', 'grid', 'animation'];
/** The page's own state, kept for the session (not persisted): the selection survives leaving and coming back. */
const S = {
  /** The catalog the selection was made against, so a new one maps it across by table key. */
  catalog: null as StyleGuideCatalog | null,
  sel: new Set<number>(),
  view: null as string | null,
  open: new Set<string>(),
  opt: { ...DEFAULT_OPTIONS } as PageOptions,
  /** #2909: the file's saved record has been read into the page (Documentation), so a change from here on is saved. */
  restored: false,
  /** #2909: the record last saved, as JSON, so a repaint that changes nothing saves nothing. */
  savedJson: '',
  /** #5948: the tables the file keeps, as this page last knew them; null until it has. */
  list: null as readonly string[] | null,
};
/** The run line (approved, P12, and #1784's): the table being drawn, counted from 1. */
const runLine = (at: number, n: number): string => `Drawing table ${at} of ${n}…`;

/** Mount the page into `root`. Returns nothing; its subscriptions go into `cleanups`. */
export const mountStyleGuides = (root: HTMLElement, lend: StyleGuidesPageLend, narrow: () => boolean, cleanups: (() => void)[]): void => {
  const page = hook(h('div', 'p3-sg'), 'style-guides');

  const settings = lend.settings;
  /** Adopt the host's catalog: the first one selects every table; a later one keeps the selection by key. */
  const adopt = (): StyleGuideCatalog | null => {
    const c = lend.read().catalog?.catalog ?? null;
    // #2909: in Documentation the file's record decides the first selection, once the host has said what it holds.
    const raw = settings.saved();
    if (c && !S.restored && raw !== undefined) {
      const rec = readSaved(raw);
      S.sel = selectionOf(c, rec);
      S.view = rec?.view && c.collections.some((x) => x.id === rec.view) ? rec.view : null;
      S.open = defaultOpen(treesOf(c), S.view === null);
      S.opt = { ...(rec?.opt ?? DEFAULT_OPTIONS) };
      S.catalog = c;
      S.restored = true;
      S.savedJson = JSON.stringify(savedOf(c, S.sel, S.view, S.opt));
      return c;
    }
    if (c && c !== S.catalog) {
      S.sel = S.catalog ? keepSelection(S.catalog, S.sel, c) : new Set(c.tables.map((_, i) => i));
      if (!S.catalog || (S.view && !c.collections.some((x) => x.id === S.view))) { S.view = S.view && c.collections.some((x) => x.id === S.view) ? S.view : null; S.open = defaultOpen(treesOf(c), S.view === null); }
      S.catalog = c;
    }
    return S.catalog;
  };

  /** #5410: the file's record with the page's own selection and options over it. */
  const own = (cat: StyleGuideCatalog): SavedStyleGuide => savedOf(cat, S.sel, S.view, S.opt, readSaved(settings.saved()));
  /** Keep the record `next` makes of it: the add's or a choice's, with the notice either shows (#4864). */
  const keep = (cat: StyleGuideCatalog, next: SavedStyleGuide, add: boolean): void => {
    S.savedJson = JSON.stringify(savedOf(cat, S.sel, S.view, S.opt));
    const was = readSaved(settings.saved()), kind = addKindOf(cat, was, next, add);
    S.list = next.list ?? null;
    if (!add) { settings.save(next, kind, changedOf(was, next)); return; }
    const { sent, over } = addOf(was, next);
    settings.save(next, kind, sent, over);
  };
  /** #5410: the file's choice as the page shows it; null until the host has said what the file holds. */
  const choiceNow = (cat: StyleGuideCatalog | null): GuidesChoice | null =>
    cat && settings.saved() !== undefined ? guidesChoiceOf(cat, readSaved(settings.saved())).choice : null;
  /** The tables the page's add queues: every one under All, else the selected ones in view. */
  const shown = (cat: StyleGuideCatalog): Set<number> => (choiceNow(cat) === 'all' ? new Set(cat.tables.map((_, i) => i)) : drawnOf(cat, S.sel, S.view));

  // Ask again when a write that changes the file lands, and when a run ends.
  let seen = lend.read();
  const refresh = (): void => {
    const r = lend.read();
    const landed = r.writes.some((w, i) => w !== seen.writes[i] && w !== 'pending') || (seen.state === 'pending' && r.state !== 'pending');
    seen = r;
    if (landed) lend.request();
  };
  // THE ONE LIVE REGION (review of #2171): a node of its own, outside the content `paint` replaces, that holds the run
  // line alone ("Drawing table 3 of 32…") and has its text changed in place, so a screen reader hears each table and
  // nothing else. Empty between runs.
  const live = hook(h('p', 'p3-sr'), 'sg-live');
  live.setAttribute('aria-live', 'polite');
  const paint = (): void => {
    refresh();
    const cat = adopt();
    // #5948: a table the file keeps that this page had not heard of was added in another panel: it is ticked here too, or the
    // next add would read it as one taken off.
    const list = settings && cat && S.restored ? readSaved(settings.saved())?.list : undefined;
    if (cat && list) {
      const news = S.list ? list.filter((k) => !S.list!.includes(k)) : [];
      S.list = list;
      if (news.length) { cat.tables.forEach((t, i) => { if (news.includes(t.key)) S.sel.add(i); }); S.savedJson = JSON.stringify(savedOf(cat, S.sel, S.view, S.opt)); }
    }
    const r = lend.read();
    const inPage = document.activeElement instanceof HTMLElement && page.contains(document.activeElement);
    const f = inPage ? keyOf(document.activeElement as HTMLElement) : null;
    page.replaceChildren(...compose(cat));
    // #2909: Documentation keeps every change in the file, once the file's own record has been read in.
    // #4762: a settings change keeps Update file's queue as the file holds it (`added`): only the add action writes it.
    if (cat && S.restored) {
      const json = JSON.stringify(savedOf(cat, S.sel, S.view, S.opt));
      if (json !== S.savedJson) {
        S.savedJson = json;
        settings.save(own(cat), undefined, changedOf(readSaved(settings.saved()), own(cat)));
      }
    }
    const line = r.state === 'pending' && r.run ? runLine(r.progress ? Math.min(r.progress.done + 1, r.progress.total) : 1, r.run.tables.length) : '';
    if (live.textContent !== line) live.textContent = line;
    const back = f ? page.querySelector<HTMLElement>(f) : null;
    if (back && !(back as HTMLButtonElement).disabled) back.focus({ preventScroll: true });
  };

  // ── pieces ──────────────────────────────────────────────────────────────────────────────────
  const btn = (cls: P3Class, role: string, label: string, onClick: () => void): HTMLButtonElement => {
    const b = hook(h('button', cls), role);
    b.type = 'button';
    b.append(h('span', 'p3-btn-label', label));
    b.onclick = onClick;
    return b;
  };
  /** A checkbox in the chrome's pattern (a button with `role="checkbox"`), mixed included. */
  const box = (role: string, key: string, state: 'on' | 'mixed' | 'off', disabled: boolean, label: Node[], onToggle: () => void): HTMLButtonElement => {
    const b = hook(h('button', 'p3-btn p3-btn-page p3-check p3-sg-check'), role);
    b.type = 'button';
    b.dataset.key = key;
    b.setAttribute('role', 'checkbox');
    b.setAttribute('aria-checked', state === 'on' ? 'true' : state === 'mixed' ? 'mixed' : 'false');
    if (disabled) b.setAttribute('aria-disabled', 'true');
    const bx = h('span', 'p3-check-box');
    bx.setAttribute('aria-hidden', 'true');
    bx.append(glyph(state === 'mixed' ? 'dash' : 'check'));
    b.append(bx, ...label);
    b.onclick = () => { if (!disabled) onToggle(); };
    return b;
  };
  /** The switch (SG5 A): the chrome's one track-and-knob switch (`switchEl`, #2183), so its focus ring is its own
   *  outline, on the chrome's focus color (FR1 A), where the ring audit reads it. */
  const sw = (key: keyof PageOptions, label: string): HTMLElement => {
    const s = switchEl(`sg-opt-${kebab(String(key))}`, label, (on) => { (S.opt as Record<string, unknown>)[key] = on; paint(); });
    s.el.dataset.key = String(key);
    s.set(S.opt[key] === true);
    return s.el;
  };
  const select = (role: string, label: string, opts: readonly (readonly [string, string])[], cur: string, onChange: (v: string) => void, disabled = false): HTMLElement => {
    const wrap = h('div', 'p3-selwrap');
    const s = hook(h('select', 'p3-select'), role);
    s.setAttribute('aria-label', label);
    s.dataset.key = role;
    for (const [v, l] of opts) { const o = h('option', undefined, l); o.value = v; s.append(o); }
    s.value = cur;
    s.disabled = disabled;
    s.onchange = () => onChange(s.value);
    wrap.append(s, glyph('chev'));
    return wrap;
  };
  const seg = (key: keyof PageOptions, opts: readonly (readonly [string, string])[], label: string): HTMLElement => {
    return choiceSeg(`sg-opt-${kebab(String(key))}`, label, opts, String(S.opt[key]), (v) => { (S.opt as Record<string, unknown>)[key] = v; paint(); }, String(key));
  };
  /** A segmented choice: one of `opts`, each its value and its label. */
  const choiceSeg = <T extends string>(role: string, label: string, opts: readonly (readonly [T, string, ...string[]])[], cur: string, set: (v: T) => void, key: string = role): HTMLElement => {
    const g = hook(h('div', 'p3-seg p3-choice'), role);
    g.setAttribute('role', 'radiogroup');
    g.setAttribute('aria-label', label);
    const btns = opts.map(([v, l]) => {
      const b = hook(h('button', 'p3-seg-tab', l), `${role}-${v}`);
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.dataset.key = `${key}=${v}`;
      b.dataset.label = l;   // the bold width every option reserves (#3115)
      const on = cur === v;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
      b.onclick = () => { if (!on) set(v); };
      return b;
    });
    g.addEventListener('keydown', (e) => {
      const i = btns.indexOf(e.target as HTMLButtonElement);
      const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (i < 0 || !step) return;
      e.preventDefault();
      btns[(i + step + btns.length) % btns.length].click();
    });
    g.append(...btns);
    return g;
  };
  const lever = (label: string, ctl: HTMLElement, hint = '', wide = false): HTMLElement => {
    const el = h('div', wide ? 'p3-sg-lever p3-sg-lever-wide' : 'p3-sg-lever');
    el.append(h('span', 'p3-sg-lever-name', label), ctl);
    if (hint) el.append(h('p', 'p3-sub p3-sg-hint', hint));
    return el;
  };

  // ── the header ──────────────────────────────────────────────────────────────────────────────
  /** #2909: Documentation's header for the tab: no heading (the tab names it), no Close and no Set up file button. DRAFT
   *  wording (Q2909.10 A). */
  const header = (setUp: boolean): HTMLElement => {
    const head = hook(h('header', 'p3-sg-head'), 'sg-head');
    head.append(h('p', 'p3-sg-intro', DOCS_INTRO));
    if (!setUp) {
      const n = hook(h('p', 'p3-sg-note p3-sg-warn'), 'sg-setup-warning');
      n.append(glyph('warn'), h('span', 'p3-sg-warn-text', DOCS_NOT_SET_UP));
      head.append(n);
    }
    if (lend.read().catalog?.error) head.append(hook(h('p', 'p3-sub p3-sg-error', READ_ERROR), 'sg-read-error'));
    return head;
  };

  // ── what to draw ────────────────────────────────────────────────────────────────────────────
  const selection = (cat: StyleGuideCatalog | null, busy: boolean): HTMLElement => {
    const sec = hook(h('section', 'p3-sg-sec'), 'sg-what');
    sec.setAttribute('aria-labelledby', 'p3-sg-what-h');
    const h2 = h('h2', 'p3-sg-sec-title', 'What to draw');
    h2.id = 'p3-sg-what-h';
    sec.append(h2);
    const body = h('fieldset', 'p3-sg-plain');
    body.disabled = busy;
    if (lend.read().off) body.title = lend.read().off!;
    // #5410: the file's choice, over the tree. Under All there is nothing to pick, so the tree goes.
    const choice = choiceNow(cat);
    if (choice && cat) {
      body.append(choiceSeg('sg-choice', CHOICE_LABEL, CHOICES, choice, (c) => { keep(cat, withChoice(cat, own(cat), c), false); paint(); }),
        hook(h('p', 'p3-sub p3-sg-hint', CHOICES.find(([c]) => c === choice)![2]), 'sg-choice-line'));
      if (choice === 'all') { sec.append(body); return sec; }
    }
    const trees = cat ? treesOf(cat) : [];
    const inView = (i: number): boolean => S.view === null || cat!.collections[i].id === S.view;
    const viewTables = [...new Set(trees.filter((_, i) => inView(i)).flatMap((t) => t.tables))].sort((a, b) => a - b);

    // Collection and Mode (P4 A: every mode, the select fixed).
    const selrow = h('div', 'p3-sg-selrow');
    const colField = h('label', 'p3-sg-field');
    colField.append(h('span', 'p3-sg-field-name', 'Collection'), select('sg-collection', 'Collection',
      [['', 'Every collection'], ...(cat?.collections ?? []).map((c) => [c.id, c.name] as const)], S.view ?? '', (v) => {
        S.view = v || null;
        S.open = defaultOpen(trees.filter((_, i) => S.view === null || cat!.collections[i].id === S.view), S.view === null);
        paint();
      }));
    const modeField = h('label', 'p3-sg-field');
    modeField.append(h('span', 'p3-sg-field-name', 'Mode'), select('sg-mode', 'Mode', [['', 'Every mode']], '', () => {}, true));
    selrow.append(colField, modeField);
    body.append(selrow);

    // The kind boxes (P2 A): shortcuts over the tree.
    const kinds = hook(h('fieldset', 'p3-sg-kinds'), 'sg-kinds');
    kinds.append(h('legend', 'p3-sg-field-name', 'Kinds'));
    const chips = h('div', 'p3-sg-chips');
    for (const k of KINDS) {
      const ts = viewTables.filter((t) => cat!.tables[t].kind === k);
      const n = cat ? cat.collections.filter((_, i) => inView(i)).flatMap((c) => c.items).filter((it) => it.table >= 0 && cat.tables[it.table].kind === k).length : 0;
      const st = boxOf(ts, S.sel);
      chips.append(box(`sg-kind-${k}`, `kind=${k}`, st, ts.length === 0, [h('span', undefined, KIND_LABEL[k]), h('span', 'p3-sg-n', String(n))], () => {
        if (st === 'on') for (const t of ts) S.sel.delete(t); else for (const t of ts) S.sel.add(t);
        paint();
      }));
    }
    kinds.append(chips);
    body.append(kinds);

    // The tree.
    const bar = h('div', 'p3-sg-treebar');
    const any = viewTables.some((t) => S.sel.has(t));
    bar.append(h('span', 'p3-sub p3-sg-grow', S.view === null ? 'Open a collection to pick its groups.' : 'Groups and variables in this collection.'),
      btn('p3-btn p3-btn-page p3-sg-all', 'sg-select-all', any ? 'Deselect all' : 'Select all', () => {
        for (const t of viewTables) if (any) S.sel.delete(t); else S.sel.add(t);
        paint();
      }));
    bar.lastElementChild!.setAttribute('data-key', 'all');
    body.append(bar);
    const ul = hook(h('ul', 'p3-sg-tree'), 'sg-tree');
    ul.setAttribute('aria-label', 'Variables and text styles');
    trees.forEach((t, i) => { if (inView(i)) ul.append(row(t, 0)); });
    body.append(ul);

    sec.append(body);
    return sec;
  };

  /** One tree row: a group, with its fold and box, or a variable. */
  const row = (n: SgNode, depth: number): HTMLElement => {
    const li = h('li', 'p3-sg-li');
    const r = hook(h('div', 'p3-sg-row'), n.item ? 'sg-leaf' : 'sg-group');
    r.dataset.depth = String(Math.min(depth, 8));
    r.dataset.id = n.id;
    const later = n.drawable === 0;
    if (later) r.dataset.later = 'true';
    const open = S.open.has(n.id);
    if (!n.item && n.kids.length) {
      const tw = hook(h('button', 'p3-btn p3-btn-ghost p3-btn-icon p3-sg-fold'), 'sg-fold');
      tw.type = 'button';
      tw.dataset.key = `fold=${n.id}`;
      tw.setAttribute('aria-expanded', String(open));
      tw.setAttribute('aria-label', `${open ? 'Collapse' : 'Expand'} ${n.label}`);
      tw.append(glyph('chevr'));
      tw.onclick = () => { if (S.open.has(n.id)) S.open.delete(n.id); else S.open.add(n.id); paint(); };
      r.append(tw);
    } else r.append(h('span', 'p3-sg-fold-space'));
    const st = boxOf(n.tables, S.sel);
    const on = n.item ? (n.item.table >= 0 && S.sel.has(n.item.table) ? 1 : 0) : 0;
    const meta = h('span', 'p3-sg-meta');
    if (n.item) {
      if (n.item.value) {
        if (/^#[0-9A-F]{6}/i.test(n.item.value)) {
          const chip = h('span', 'p3-sg-swatch');
          chip.setAttribute('aria-hidden', 'true');
          const fill = h('span');
          fill.setAttribute('data-content', '');
          fill.style.background = cssColorOf(n.item.value);
          chip.append(fill);
          meta.append(chip);
        }
        meta.append(h('span', 'p3-sg-mono', n.item.value));
      }
    } else {
      // A group's count: its variables, or "62 of 245" while part of it is selected (the mockup's call 16).
      const sel = countSelected(n, S.sel);
      meta.append(later ? String(n.leaves) : sel === n.drawable ? String(n.drawable) : `${sel} of ${n.drawable}`);
    }
    const nameNodes: Node[] = [h('span', 'p3-sg-name', n.label)];
    if (later) nameNodes.push(hook(h('span', 'p3-sg-tag', 'Later phase'), 'sg-later'));
    nameNodes.push(meta);
    if (n.box || (n.item && later)) {
      // A box: at or above the table level (P3 B). A later-phase row's box is off and cannot be checked (P5 A).
      r.append(box('sg-box', `box=${n.id}`, later ? 'off' : st, later, nameNodes, () => {
        if (st === 'on') for (const t of n.tables) S.sel.delete(t); else for (const t of n.tables) S.sel.add(t);
        paint();
      }));
    } else {
      const lab = h('span', 'p3-sg-label');
      lab.append(...nameNodes);
      r.append(lab);
      void on;
    }
    li.append(r);
    if (!n.item && open && n.kids.length) {
      const ul = h('ul', 'p3-sg-sub');
      ul.setAttribute('role', 'group');
      for (const k of n.kids) ul.append(row(k, depth + 1));
      li.append(ul);
    }
    return li;
  };

  // ── the summary and the add ─────────────────────────────────────────────────────────────────
  const runbar = (cat: StyleGuideCatalog | null): HTMLElement => {
    const r = lend.read();
    const bar = hook(h('div', 'p3-sg-runbar'), 'sg-runbar');
    // #4480 (Q1 A): what you see is drawn. The summary counts, and the add queues, the selected tables in the collection in view.
    const drawn = cat ? shown(cat) : new Set<number>();
    const c = cat ? countsOf(cat, drawn) : { tables: 0, variables: 0, textStyles: 0, effectStyles: 0, gradientStyles: 0, gridStyles: 0, patterns: 0 };
    const verdict = r.state && r.state !== 'pending' && r.run ? r.state : null;
    if (verdict) {
      const pill = hook(h('button', verdict.ok ? 'p3-pill' : 'p3-pill p3-pill-bad'), 'sg-verdict');
      pill.type = 'button';
      pill.dataset.key = 'verdict';
      pill.append(...marked(verdict.headline));
      pill.onclick = lend.showResult;
      const s = h('span', 'p3-sg-sum');
      s.append(pill);
      bar.append(s);
    } else {
      const t = summaryText(c);
      const s = hook(h('span', 'p3-sg-sum'), 'sg-summary');
      if (t) { s.append(h('b', undefined, t.lead)); if (t.rest) s.append(` · ${t.rest}`); }
      // #3553 Q-UI5 A; #4762 (finding 1 a): Update file draws only what is added, so the line names the add (approved, comment 7357523305).
      else s.textContent = 'Pick a collection or a kind to see the tables you can add to Update file.';
      bar.append(s);
    }
    // #4762 (owner decision, 2026-12-02): the add action queues what the page draws for Update file, which lists the
    // queued tables ticked. A saved setting alone queues nothing.
    const a = hook(h('button', 'p3-btn p3-btn-primary p3-sg-draw'), 'sg-add');
    a.type = 'button';
    a.dataset.key = 'add';
    a.textContent = addLabel(c.tables);
    a.disabled = c.tables === 0 || !cat || r.off !== null;
    if (r.off) a.title = r.off;
    a.onclick = () => {
      if (!cat || a.disabled) return;
      // #4762 (finding 2 a): the add replaces the queue with exactly the tables in view, and (#5410) keeps them.
      // #4864 (the owner's decisions on #4926): a re-add, the queue already holding exactly these tables, says so.
      keep(cat, withAdded(cat, own(cat), S.sel, S.view), true);
    };
    bar.append(a);
    return bar;
  };

  // ── the options (H4–H9), grouped by kind and shown only for the kinds selected ────────────────
  const options = (cat: StyleGuideCatalog | null, busy: boolean): HTMLElement => {
    const sec = hook(h('section', 'p3-sg-sec'), 'sg-options');
    sec.setAttribute('aria-labelledby', 'p3-sg-opt-h');
    const h2 = h('h2', 'p3-sg-sec-title', 'Options');
    h2.id = 'p3-sg-opt-h';
    const body = h('fieldset', 'p3-sg-plain');
    body.disabled = busy;
    if (lend.read().off) body.title = lend.read().off!;
    const k = cat ? kindsOf(cat, shown(cat)) : new Set<StyleGuideKind>();
    const grp = (role: string, title: string, levers: HTMLElement[]): HTMLElement => {
      const g = hook(h('div', 'p3-sg-ogroup'), role);
      g.append(h('h3', 'p3-sg-ogroup-title', title), ...levers);
      return g;
    };
    body.append(grp('sg-group-all', 'All tables', [
      lever('Table header', seg('header', [['dark', 'Dark'], ['light', 'Light']], 'Table header'), 'The header row’s fill.'),
      lever('Aliases', sw('aliases', 'Aliases'), 'Show the variable each value aliases, as a chip beside it.'),
      lever('Description', sw('description', 'Description'), 'Adds each variable’s description to its row.'),
      // DRAFT for the owner (#2372): the label, the two choices' wording and the placement.
      lever('Token names', seg('tokenNames', [['full', 'Full path'], ['short', 'Short']], 'Token names'), 'Full path prints each variable’s whole name, as its alias chips do. Short drops the part the table’s title already names.'),
      lever('Name cell', sw('nameCell', 'Name cell'), 'Adds a name you can edit to each row, such as “Text Primary”. A rerun keeps your edits.'),
      ...(hasLengths(k) ? [lever('REM', sw('rem', 'REM'), 'Shows each length in REM too, in its own cell, at a 16px base.')] : []),
    ]));
    if (k.has('color')) body.append(grp('sg-group-color', 'Color', [
      lever('Color value', select('sg-opt-value-format', 'Color value', [['hex', 'Hex'], ['rgba', 'RGB-A'], ['hsl', 'HSL'], ['hsb', 'HSB']], S.opt.valueFormat, (v) => { S.opt.valueFormat = v as PageOptions['valueFormat']; }),
        'How each value cell prints the color. A translucent hex adds its alpha as a percentage.', true),
      lever('Color sample', select('sg-opt-color-sample', 'Color sample', [['auto', 'From each token’s role'], ['default', 'Generic'], ['text', 'Text'], ['border', 'Border'], ['icon', 'Icon'], ['transparency', 'Transparency']], S.opt.colorSample, (v) => { S.opt.colorSample = v as PageOptions['colorSample']; }),
        'By default a text role draws “Aa”, a border role an outline, an icon role a diamond, and a translucent value a checkerboard.', true),
    ]));
    if (k.has('dimension')) body.append(grp('sg-group-dimension', 'Spacing and size', [
      lever('Dimension display', seg('dimensionDisplay', [['filled', 'Filled bar'], ['line', 'Bracket']], 'Dimension display'), 'One style for every dimension row, drawn at its value. A radius draws a rounded corner either way.'),
    ]));
    if (k.has('font')) body.append(grp('sg-group-font', 'Font variables', [
      lever('Font sample', select('sg-opt-font-sample', 'Font sample', [['auto', 'From each variable’s kind'], ['generic', 'Generic'], ['family', 'Family'], ['size', 'Size'], ['weight', 'Weight'], ['letterSpacing', 'Letter spacing'], ['lineHeight', 'Line height']], S.opt.fontSample, (v) => { S.opt.fontSample = v as PageOptions['fontSample']; }),
        '“Abc 123” with one property bound to the variable. By default each variable binds the property it is for.', true),
    ]));
    if (k.has('text')) body.append(grp('sg-group-text', 'Text styles', [
      lever('Paragraph spacing', sw('paragraphSpacing', 'Paragraph spacing')),
      lever('Text decoration', sw('textDecoration', 'Text decoration')),
    ]));
    sec.append(h2, body);
    return sec;
  };

  const compose = (cat: StyleGuideCatalog | null): HTMLElement[] => {
    const r = lend.read();
    const setUp = cat?.setUp ?? true;
    const busy = r.busy || r.off !== null;
    if (narrow()) {
      const cols = h('div', 'p3-sg-cols');
      cols.append(selection(cat, busy), options(cat, busy));
      const act = hook(h('div', 'p3-sg-actbar'), 'sg-actbar');
      act.append(runbar(cat));
      return [header(setUp), cols, act];
    }
    const cols = h('div', 'p3-sg-cols');
    const right = h('div', 'p3-sg-right');
    const run = hook(h('section', 'p3-sg-sec p3-sg-runsec'), 'sg-run');
    run.setAttribute('aria-label', 'Draw');
    run.append(runbar(cat));
    right.append(run, options(cat, busy));
    cols.append(selection(cat, busy), right);
    return [header(setUp), cols];
  };

  root.append(page, live);
  lend.request();
  paint();
  for (const t of ['host', 'host:styleguide', 'host:sgpage', 'host:progress', 'host:filesetup'] as const) cleanups.push(subscribe(t, paint));
  // #2909: in Documentation, the file's record can arrive after the page mounts; the next paint reads it in.
  cleanups.push(subscribe('host:docs', paint));
  // A repaint follows the width tier: the two layouts differ in structure, not only in style.
  const ro = new ResizeObserver(() => { const n = narrow(); if (n !== (page.dataset.narrow === 'true')) { page.dataset.narrow = String(n); paint(); } });
  ro.observe(root);
  page.dataset.narrow = String(narrow());
  cleanups.push(() => ro.disconnect(), () => page.remove(), () => live.remove());
};

/** A hook's spelling of an option key: `nameCell` → `name-cell`. */
const kebab = (k: string): string => k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
/** A focused control's selector, so a repaint puts focus back on the same one. */
const keyOf = (el: HTMLElement): string | null => {
  const k = el.dataset.key;
  return k ? `[data-key="${CSS.escape(k)}"]` : null;
};
/** How many drawable variables under `n` are in a selected table. */
const countSelected = (n: SgNode, sel: ReadonlySet<number>): number =>
  n.item ? (n.item.table >= 0 && sel.has(n.item.table) ? 1 : 0) : n.kids.reduce((a, k) => a + countSelected(k, sel), 0);
/** A catalog value ("#RRGGBB", or "#RRGGBB · 50%") as a CSS color for its swatch. */
const cssColorOf = (v: string): string => {
  const hex = v.slice(0, 7);
  const pct = /·\s*(\d+(?:\.\d+)?)%/.exec(v);
  if (!pct) return hex;
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${Number(pct[1]) / 100})`;
};
