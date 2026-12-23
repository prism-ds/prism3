/**
 * Documentation, the plugin rail's third area (#2909 IA v2 phase 1; owner decisions Q667 A, Q2909.21 A, Q2909.23 A, and
 * #2977 for the cover's switch): everything Prism3 writes into the file for people to read, as settings. Update file
 * draws the style guides, the usage panels and the cover with these settings, which are kept in the file
 * (`apps/plugin/src/doc-settings.ts`) so they outlast the session and travel with the file. The one Draw here is Specs':
 * spec panels are drawn on request only, never by Build or Update (Q2830.3 A).
 *
 * Its tabs (`DOC_TABS`, `pages.ts`), a select at the narrow tier as Theme's pages are:
 *   · Style guides: every setting the old Build style guides page had, mounted from `shell/style-guides.ts` in its
 *     settings-only mode;
 *   · Usage panels: an add, no switch (#4809, owner decisions 2026-12-02 and 2026-12-03, the add-then-update model of
 *     Style guides and Components). A new file has none added. "Add N panels to file" adds them, and Update file then
 *     draws a panel beside each set that has none, ticked; from then on a build or an update draws a set's panel with
 *     it (#846). Added, with sets that have no panel, it says how many (#3137 Q3137.6 A); Update file lists them. Not
 *     added, with panels drawn (a file whose panels were turned off before #4809), its line says how many stay and that
 *     Update file › Clean up can remove them (Q3137.7 A);
 *     Its None, All components and Chosen components, and Specs', are one control (`chooser`, #5410);
 *   · Cover: an add, as Usage panels' (#5414, owner decision 2026-12-22): a new file has none. Added, its switch turns it
 *     off again: the library cover and the file thumbnail (#2977);
 *   · Specs: the same choice (#4876), then Draw specs (#2830), for the chosen components whose set is on the current page,
 *     through the agent's `draw-specs` action, with its result line under it. Under it, Export manifest (#4469, owner
 *     decision A): the file's component manifest, which Build and Update file keep in the file for agents, downloaded.
 *
 * HOW IT TALKS TO THE REST: it reads the file's settings through `lend.read` and saves the whole record through
 * `lend.save`; it repaints on `host:docs`. It names no legacy repaint tier (`test-shell-imports.ts`).
 *
 * Every string here is a DRAFT placeholder, to be replaced with the owner's wording before merge (Q2909.10 A).
 */
import { subscribe } from '../state/store';
import type { ActionState, DocSettingsView } from '../state/host-session';
import { DOC_TABS, type DocTabId } from './pages';
import { glyph, h, hook, marked, pendingLabel, setBusy, switchEl } from './dom';
import { mountStyleGuides, type StyleGuidesLend } from './style-guides';
import { keeps, usageOf, withPicked, type OutputChoice } from '../../../plugin/src/output-choice';

/** #4864: which Docs add a save is (`doc-settings-save`'s `add`): `new` changes the queue, `again` re-adds what it holds. */
type AddKind = 'new' | 'again';

export type DocumentationLend = {
  /** The file's settings as the host last said them; `null` until it has. */
  readonly read: () => DocSettingsView | null;
  /** #3170 Q3170.3 A: why a save to the file is off now (Update file's run is out, or the brand did not restore), or null. */
  readonly off: () => string | null;
  /** Keep the whole record in the file. #4864: `add` marks a Docs add (the tables' or the panels'), `new` when it changes
   *  the queue and `again` when the queue already holds it, which the plugin confirms with its add notice; a setting
   *  changed is not one. */
  readonly save: (next: { readonly panels: boolean; readonly cover: boolean | null; readonly styleGuide: unknown; readonly specs?: OutputChoice; readonly usage?: OutputChoice; readonly sheetLeaveOut?: boolean }, add?: AddKind) => void;
  /** #5410: every component a usage panel or a spec can be drawn for, by the name Components shows. */
  readonly leads: () => readonly { readonly id: string; readonly name: string }[];
  /** The style-guides page's reads and writes (`shell/style-guides.ts`), without its `settings`, which this adds. */
  readonly styleGuides: StyleGuidesLend;
  /** Specs' Draw specs (Q2830.3 A): its last state, whether another write holds the canvas, why it cannot run now (the
   *  file's brand did not restore) or null, and the draw itself, for the current page (`draw-specs`). #4881 (owner
   *  decision A): `sets`, the names of the family leads whose set is on the current page, what the draw would draw:
   *  empty on a page with none, where Draw specs is off; null until the host has said. `ask` asks the host for them. */
  readonly specs: {
    readonly read: () => { readonly state: ActionState; readonly busy: boolean; readonly off: string | null; readonly sets: readonly string[] | null;
      /** #5416: how many components the page holds, kept or not: `sets` names the kept ones, which are what it draws. */ readonly here: number };
    readonly ask: () => void;
    readonly draw: () => void;
    /** #4365 PR 3: one sheet for the component selected in Figma, whoever made it. */
    readonly drawSheet: () => void;
  };
  /** #4469: Export manifest: its last state, and the request, which the host answers with the file's manifest. */
  readonly manifest: {
    readonly read: () => 'pending' | 'done' | 'empty' | 'error' | null;
    readonly export: () => void;
  };
  /** #3137, #4809: Usage panels' reads. `missing`: with panels added, how many sets in the file have no usage panel, and
   *  whether that is every set that leads one (null before the host has said, or with panels not added). `addable`: with
   *  panels not added, how many sets that lead a family have no panel, the add's count (null before the host has said).
   *  `drawn`: with panels not added, how many live panels the file holds (null before the count has answered). `count`
   *  asks for that count. */
  readonly panels: {
    readonly missing: () => { readonly n: number; readonly all: boolean } | null;
    readonly addable: () => number | null;
    readonly drawn: () => number | null;
    readonly count: () => void;
  };
};

export const DOCS_COPY = {
  heading: 'Docs',   // #3553 Q-UI9 A: the rail's word (`RAIL_AREAS`)
  panels: 'Usage panels',
  /** #4805, approved by the owner 2026-12-18 (U1, comment 7839582586): the panels are added here, then drawn by Update file. */
  panelsDesc: 'Usage notes beside each component set, drawn by Update file once you add them.',
  /** #3137 (Q3137.6 A, Q3137.7 A). DRAFT, the wireframe's words. */
  panelsMissing: (n: number): string => `${n} set${n === 1 ? ' in this file has' : 's in this file have'} no usage panel yet.`,
  panelsMissingAll: 'No set in this file has its usage panel yet.',
  /** #4809 (owner decision 2026-12-02): the add, after Style guides' approved "Add N tables to file". DRAFT words, the
   *  decision's example; with no set to count, "Add panels to file". */
  panelsAdd: (n: number): string => (n ? `Add ${n} panel${n === 1 ? '' : 's'} to file` : 'Add panels to file'),
  /** #4809; #4805, approved by the owner 2026-12-18 (U2, comment 7839582586). Not added, with panels drawn (a file whose
   *  panels were off before #4809): they stay. */
  panelsNotAddedDrawn: (n: number): string => `Update file draws no new panels until you add them. The ${n} already drawn stay.`,
  cover: 'Cover',
  coverDesc: 'The brand’s name and Prism3 version, on the Cover page. Update file keeps it current, and makes it the thumbnail unless you set your own.',
  /** #5414, DRAFT for the owner: the add, and the line while no cover is added. */
  coverAdd: 'Add cover to file',
  coverOff: 'Update file draws no cover, and leaves the file thumbnail alone, until you add one.',
  specs: 'Specs',  // #5417 (owner decision 2026-12-04, item 11). Export's download keeps "Component specs".
  /** #4876, DRAFT for the owner. */
  specsDesc: 'Measured drawings of a component, beside its usage panel. Update file draws them for the components you choose, or draw this page’s now.',
  /** #5410, DRAFT for the owner: the file's choice for usage panels and for specs, its three answers and the line under each. */
  choice: { none: 'None', all: 'All components', chosen: 'Chosen components' } as Record<OutputChoice['choice'], string>,
  choiceLine: {
    none: 'Update file draws none. Any already drawn stay until you remove them in Updates › Clean up.',
    all: 'Update file draws one for every component in this file, and for each one you build later.',
    chosen: 'Update file draws one for each component you choose here. Others already drawn stay, and are kept up to date.',
  } as Record<OutputChoice['choice'], string>,
  choiceName: (output: string): string => `Components with ${output.toLowerCase()}`,
  /** #5416, DRAFT: beside Draw specs, on a page whose components the file keeps no specs for. */
  specsNotKept: 'The components on this page aren’t among the ones you chose above.',
  specsDraw: 'Draw specs',
  specsBusy: 'Drawing specs',
  /** #4365 PR 3, DRAFT for the owner: the sheet for any one component, under Draw specs. */
  sheetDesc: 'Or select any component in Figma, even one Prism3 didn’t make, and draw one sheet with its status, properties and specs.',
  sheetDraw: 'Draw sheet for selection',
  sheetBusy: 'Drawing the sheet',
  /** #4365, Q4365.4 A: on by default. DRAFT wording. */
  sheetUnwritten: 'Show sections that need an author',
  sheetUnwrittenDesc: 'Turned off, the sheet says how many it leaves out. Anything somebody wrote stays.',
  /** #4881 (owner decision A). DRAFT, for owner approval. Beside Draw specs: on a page with no lead set, where to go; on
   *  a component page, what will be drawn. Up to three names in full; past three, the first two and how many more. */
  specsNoPage: 'Open a component page to draw its specs.',
  specsWill: (names: readonly string[]): string => `Draws specs for ${names.length > 3 ? `${names.slice(0, 2).join(', ')} and ${names.length - 2} more` : names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]}.`,
  saveError: 'Couldn’t save the setting in this file. Check you can edit this file, then try again.',
  /** #4469 (owner decision A). DRAFT, for owner approval. */
  manifest: 'Component manifest',
  manifestDesc: 'This file’s component sets and their properties, for agents to read. Build and Update file keep it current; nothing is drawn. The export fits this file only.',
  manifestExport: 'Export manifest',
  manifestBusy: 'Exporting manifest',
  manifestEmpty: 'No manifest in this file yet. Building or updating a set writes it.',
  manifestError: 'Couldn’t read the manifest in this file.',
} as const;

/** The tab open, kept for the session: leaving the area and coming back returns to it. */
let current: DocTabId = 'guides';

/** Mount the area into `root`. Its subscriptions and the style-guides page's go into `cleanups`. */
export const mountDocumentation = (root: HTMLElement, lend: DocumentationLend, narrow: () => boolean, cleanups: (() => void)[]): void => {
  const page = hook(h('div', 'p3-docs'), 'documentation');
  const head = hook(h('header', 'p3-docs-head'), 'docs-head');
  head.append(hook(h('h1', 'p3-sg-title', DOCS_COPY.heading), 'docs-heading'));
  const tabList = hook(h('div', 'p3-tabs p3-docs-tabs'), 'docs-tabs');
  tabList.setAttribute('role', 'tablist');
  tabList.setAttribute('aria-label', DOCS_COPY.heading);
  const tabs = DOC_TABS.map((t) => {
    const b = hook(h('button', 'p3-tab', t.label), `docs-tab-${t.id}`);
    b.type = 'button';
    b.id = `p3-docs-tab-${t.id}`;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-controls', 'p3-docs-body');
    b.onclick = () => show(t.id, false);
    return b;
  });
  tabList.append(...tabs);
  tabList.addEventListener('keydown', (e) => {
    const i = tabs.indexOf(e.target as HTMLButtonElement);
    const to = i < 0 ? -1 : e.key === 'ArrowRight' ? (i + 1) % tabs.length : e.key === 'ArrowLeft' ? (i - 1 + tabs.length) % tabs.length
      : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    show(DOC_TABS[to].id, true);
  });
  const selWrap = h('div', 'p3-selwrap p3-docs-select');
  const sel = hook(h('select', 'p3-select'), 'docs-select');
  sel.setAttribute('aria-label', DOCS_COPY.heading);
  for (const t of DOC_TABS) { const o = h('option', undefined, t.label); o.value = t.id; sel.append(o); }
  sel.onchange = () => show(sel.value as DocTabId, false);
  selWrap.append(sel, glyph('chev'));
  head.append(tabList, selWrap);
  const body = hook(h('div', 'p3-docs-body'), 'docs-body');
  body.id = 'p3-docs-body';
  body.setAttribute('role', 'tabpanel');
  page.append(head, body);
  root.append(page);

  let tabCleanups: (() => void)[] = [];
  const release = (): void => { for (const c of tabCleanups) c(); tabCleanups = []; body.replaceChildren(); };
  cleanups.push(release, () => page.remove());

  /** The last record this page saved, while the host has yet to answer every save (#2995, nit 6). Each save is
   *  answered once (`doc-settings`); until the last answer lands, the record is built and painted from this, not the
   *  host's echo of an earlier save, so a second switch flipped before the first is answered keeps the first. */
  type DocRecord = { readonly panels: boolean; readonly cover: boolean | null; readonly styleGuide: unknown; readonly specs?: OutputChoice; readonly usage?: OutputChoice; readonly sheetLeaveOut?: boolean };
  let pending: { record: DocRecord; unanswered: number } | null = null;
  cleanups.push(subscribe('host:docs', () => { if (pending && --pending.unanswered <= 0) pending = null; }));
  /** The record as this page last knew it: its own unanswered save, else what the host last said. */
  const known = (): DocRecord => {
    if (pending) return pending.record;
    const d = lend.read();
    return { panels: d?.panels ?? false, cover: d?.cover ?? null, styleGuide: d?.styleGuide ?? null, ...(d?.specs ? { specs: d.specs } : {}), ...(d?.usage ? { usage: d.usage } : {}), ...(d?.sheetLeaveOut ? { sheetLeaveOut: true } : {}) };
  };

  /** The whole record, with one field changed. The choices, the cover's answer and the style guides' settings (#5817) are sent
   *  only when they are what changed (a null cover, or style guide, leaves the file's): this panel's may be out of date, and a save of anything else must leave the file's as they
   *  are, never turning an added cover off (#5799 review). */
  const saveWith = (patch: Partial<DocRecord>, add?: AddKind, sent: unknown = patch.styleGuide): void => {
    const record = { ...known(), ...patch };
    pending = { record, unanswered: (pending?.unanswered ?? 0) + 1 };
    lend.save({ panels: record.panels, cover: patch.cover ?? null, styleGuide: sent ?? null, ...(patch.specs ? { specs: patch.specs } : {}), ...(patch.usage ? { usage: patch.usage } : {}), ...(patch.sheetLeaveOut === undefined ? {} : { sheetLeaveOut: patch.sheetLeaveOut }) }, add);
  };

  /** A switch card: its title and switch on one row, its description, the line for off, and the add that turns it on:
   *  the switch shows once it is added (#5414). `on` is null while the file has not said. */
  const switchCard = (role: string, title: string, desc: string, offLine: string, addLabel: string, on: () => boolean | null, set: (on: boolean) => void): (() => void) => {
    const card = hook(h('section', 'p3-docs-card'), `docs-${role}`);
    const row = h('div', 'p3-docs-cardrow');
    const sw = switchEl(`docs-${role}-switch`, title, (v) => set(v));
    row.append(h('h2', 'p3-docs-cardtitle', title));
    const off = hook(h('p', 'p3-sub', offLine), `docs-${role}-off`);
    const err = hook(h('p', 'p3-sg-error', ''), `docs-${role}-error`);
    const add = hook(h('button', 'p3-btn p3-btn-primary', addLabel), `docs-${role}-add`);
    add.type = 'button';
    add.onclick = () => { if (!add.disabled) set(true); };
    card.append(row, h('p', 'p3-sub', desc), off, add, err);
    body.append(card);
    const paint = (): void => {
      const d = lend.read();
      const now = on();
      sw.set(now === true);
      if (now === true) row.append(sw.el); else sw.el.remove();
      add.hidden = now === true;
      // Q3170.3 A: a save writes to the file, so it waits while a run is out, and says why on hover.
      const why = lend.off();
      for (const b of [sw.el, add]) {
        b.disabled = d === null || now === null || why !== null;
        if (why) b.title = why; else b.removeAttribute('title');
      }
      off.hidden = now !== false;
      err.textContent = d?.error ? DOCS_COPY.saveError : '';
      err.hidden = !d?.error;
    };
    paint();
    return paint;
  };

  /** #5410: the file's choice of components for one output: None, All components, Chosen components, and under Chosen the
   *  components by name. Drawn once and set in place, so a repaint keeps focus. A pick is saved at once, as Components' boxes. */
  const chooser = (role: string, output: string, get: () => OutputChoice | null, save: (next: OutputChoice, add?: AddKind) => void): { readonly nodes: HTMLElement[]; readonly paint: () => void } => {
    const seg = hook(h('div', 'p3-seg p3-choice'), `docs-${role}-choice`);
    seg.setAttribute('role', 'radiogroup');
    seg.setAttribute('aria-label', DOCS_COPY.choiceName(output));
    const line = hook(h('p', 'p3-sub', ''), `docs-${role}-choice-line`);
    const picks = hook(h('div', 'p3-sg-chips'), `docs-${role}-picks`);
    picks.setAttribute('role', 'group');
    picks.setAttribute('aria-label', DOCS_COPY.choice.chosen);
    const VALUES = ['none', 'all', 'chosen'] as const;
    const set = (next: OutputChoice): void => {
      const was = get();
      save(next, was && lend.leads().some((x) => keeps(next, x.id) && !keeps(was, x.id)) ? 'new' : undefined);
      paint();
    };
    const radios = VALUES.map((v) => {
      const b = hook(h('button', 'p3-seg-tab', DOCS_COPY.choice[v]), `docs-${role}-choice-${v}`);
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.dataset.label = DOCS_COPY.choice[v];
      b.onclick = () => { const was = get(); if (was && was.choice !== v) set({ choice: v, list: was.list }); };
      return b;
    });
    seg.addEventListener('keydown', (e) => {
      const i = radios.indexOf(e.target as HTMLButtonElement);
      const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (i < 0 || !step) return;
      e.preventDefault();
      const to = radios[(i + step + radios.length) % radios.length];
      to.focus();
      to.click();
    });
    seg.append(...radios);
    const paint = (): void => {
      const c = get(), why = lend.off();
      radios.forEach((b, i) => {
        const on = c?.choice === VALUES[i];
        b.setAttribute('aria-checked', String(on));
        b.tabIndex = on || (!c && i === 0) ? 0 : -1;
        b.disabled = !c || why !== null;
        if (why) b.title = why; else b.removeAttribute('title');
      });
      line.textContent = c ? DOCS_COPY.choiceLine[c.choice] : '';
      line.hidden = !c;
      picks.hidden = c?.choice !== 'chosen';
      const leads = lend.leads();
      if (picks.children.length !== leads.length) picks.replaceChildren(...leads.map(({ id, name }) => {
        const b = hook(h('button', 'p3-btn p3-btn-page p3-check p3-sg-check'), `docs-${role}-pick`);
        b.type = 'button';
        b.dataset.id = id;
        b.setAttribute('role', 'checkbox');
        const bx = h('span', 'p3-check-box');
        bx.setAttribute('aria-hidden', 'true');
        bx.append(glyph('check'));
        b.append(bx, h('span', undefined, name));
        b.onclick = () => { const was = get(); if (was) set(withPicked(was, [id], !keeps(was, id), lend.leads().map((x) => x.id))); };
        return b;
      }));
      for (const b of picks.children as unknown as Iterable<HTMLButtonElement>) {
        b.setAttribute('aria-checked', String(!!c && keeps(c, b.dataset.id!)));
        b.disabled = why !== null;
      }
    };
    return { nodes: [seg, line, picks], paint };
  };

  const mountTab = (id: DocTabId): void => {
    release();
    if (id === 'guides') {
      // #4762: `saved` reads this page's own unanswered save first, so a settings change right after the add keeps its queue.
      mountStyleGuides(body, { ...lend.styleGuides, settings: { saved: () => { const d = lend.read(); return d ? (pending ? pending.record.styleGuide : d.styleGuide) : undefined; }, save: (rec, add, sent) => saveWith({ styleGuide: rec }, add, sent) } }, narrow, tabCleanups);
      return;
    }
    if (id === 'panels') {
      // #4809 (owner decisions 2026-12-02, 2026-12-03): no switch. Not added, the add (Style guides' and Components' model:
      // add here, and Update file draws them, ticked); added, with sets that have no panel, the count (#3137 Q3137.6 A),
      // which Update file lists. Not added with panels drawn, how many stay (Q3137.7 A), counted once as the tab opens.
      const card = hook(h('section', 'p3-docs-card'), 'docs-panels');
      const add = hook(h('button', 'p3-btn p3-btn-primary'), 'docs-panels-add');
      add.type = 'button';
      // #4864 (the owner's decisions on #4926): the guard that kept a second add from saving now tells it apart: already
      // added (a press before the answer hides the button), the record is kept as it is and the notice says so.
      add.onclick = () => { if (!add.disabled) saveWith({ panels: true, usage: { choice: 'all', list: known().usage?.list ?? [] } }, known().panels ? 'again' : 'new'); };
      // #5410: which components they are kept for, None included (#5411).
      const pick = chooser('panels', DOCS_COPY.panels, () => (lend.read() ? usageOf(known()) : null), (usage, a) => saveWith({ usage, panels: usage.choice !== 'none' }, a));
      const line = hook(h('p', 'p3-sub', ''), 'docs-panels-missing-line');
      const drawnLine = hook(h('p', 'p3-sub', ''), 'docs-panels-drawn');
      const err = hook(h('p', 'p3-sg-error', ''), 'docs-panels-error');
      card.append(h('h2', 'p3-docs-cardtitle', DOCS_COPY.panels), h('p', 'p3-sub', DOCS_COPY.panelsDesc), ...pick.nodes, line, drawnLine, add, err);
      body.append(card);
      let counted = false;
      const paint = (): void => {
        const d = lend.read();
        pick.paint();
        const added = known().panels;
        add.hidden = added;
        add.textContent = DOCS_COPY.panelsAdd(lend.panels.addable() ?? 0);
        // Q3170.3 A: the add writes to the file, so it waits while a run is out, and says why on hover.
        const why = lend.off();
        add.disabled = d === null || why !== null;
        if (why) add.title = why; else add.removeAttribute('title');
        const m = added ? lend.panels.missing() : null;
        line.hidden = !m || m.n === 0;
        line.textContent = m && m.n ? (m.all ? DOCS_COPY.panelsMissingAll : DOCS_COPY.panelsMissing(m.n)) : '';
        const n = added ? null : lend.panels.drawn();
        drawnLine.hidden = !n;
        drawnLine.textContent = n ? DOCS_COPY.panelsNotAddedDrawn(n) : '';
        if (!added && d !== null && !counted) { counted = true; lend.panels.count(); }
        err.textContent = d?.error ? DOCS_COPY.saveError : '';
        err.hidden = !d?.error;
      };
      paint();
      tabCleanups.push(subscribe('host:docs', paint), subscribe('host:run', paint), subscribe('host:update', paint), subscribe('host', paint));
      // The components by name ride the page's answer.
      if (!lend.leads().length) lend.specs.ask();
      return;
    }
    if (id === 'cover') {
      const paint = switchCard('cover', DOCS_COPY.cover, DOCS_COPY.coverDesc, DOCS_COPY.coverOff, DOCS_COPY.coverAdd, () => known().cover, (v) => saveWith({ cover: v }, v ? 'new' : undefined));
      tabCleanups.push(subscribe('host:docs', paint), subscribe('host:run', paint));
      return;
    }
    // Specs (Q2830.3 A): Draw specs for the current page, and its result line under it.
    const card = hook(h('section', 'p3-docs-card'), 'docs-specs');
    const draw = hook(h('button', 'p3-btn p3-btn-page'), 'docs-specs-draw');
    draw.type = 'button';
    draw.append(pendingLabel(DOCS_COPY.specsDraw, DOCS_COPY.specsBusy));
    draw.onclick = () => { if (draw.getAttribute('aria-disabled') !== 'true') lend.specs.draw(); };
    // #4881 (owner decision A): beside the button, what it will draw on this page, or where to go on a page with nothing.
    const where = hook(h('p', 'p3-sub', ''), 'docs-specs-where');
    where.id = 'p3-docs-specs-where';
    draw.setAttribute('aria-describedby', where.id);
    const result = hook(h('p', 'p3-upd-summary', ''), 'docs-specs-result');
    result.setAttribute('aria-live', 'polite');
    const pick = chooser('specs', DOCS_COPY.specs, () => (lend.read() ? known().specs ?? null : null), (specs, a) => saveWith({ specs }, a));
    // #4365 PR 3: any one component, by the selection. Its result is this card's one result line, as Draw specs' is.
    const sheet = hook(h('button', 'p3-btn p3-btn-page'), 'docs-sheet-draw');
    sheet.type = 'button';
    sheet.append(pendingLabel(DOCS_COPY.sheetDraw, DOCS_COPY.sheetBusy));
    sheet.onclick = () => { if (sheet.getAttribute('aria-disabled') !== 'true') lend.specs.drawSheet(); };
    // Q4365.4 A: whether a sheet shows the sections nobody has written. Kept in the file, as every choice on this page is.
    const gapsRow = h('div', 'p3-docs-cardrow');
    const gaps = switchEl('docs-sheet-unwritten', DOCS_COPY.sheetUnwritten, (on) => { saveWith({ sheetLeaveOut: !on }); paint(); });
    gapsRow.append(h('p', 'p3-sub', DOCS_COPY.sheetUnwritten), gaps.el);
    card.append(h('h2', 'p3-docs-cardtitle', DOCS_COPY.specs), h('p', 'p3-sub', DOCS_COPY.specsDesc), ...pick.nodes, draw, where, h('p', 'p3-sub', DOCS_COPY.sheetDesc), gapsRow, h('p', 'p3-sub', DOCS_COPY.sheetUnwrittenDesc), sheet, result);
    // #4469: Export manifest, a read of the file, so never held by another write.
    const mCard = hook(h('section', 'p3-docs-card'), 'docs-manifest');
    const mGo = hook(h('button', 'p3-btn p3-btn-page'), 'docs-manifest-export');
    mGo.type = 'button';
    mGo.append(pendingLabel(DOCS_COPY.manifestExport, DOCS_COPY.manifestBusy));
    mGo.onclick = () => { if (lend.manifest.read() !== 'pending') lend.manifest.export(); };
    const mLine = hook(h('p', 'p3-upd-summary', ''), 'docs-manifest-result');
    mLine.setAttribute('aria-live', 'polite');
    mCard.append(h('h2', 'p3-docs-cardtitle', DOCS_COPY.manifest), h('p', 'p3-sub', DOCS_COPY.manifestDesc), mGo, mLine);
    body.append(card, mCard);
    const paint = (): void => {
      pick.paint();
      const { state, busy, off, sets, here } = lend.specs.read();
      const pending = state === 'pending';
      setBusy(draw, pending);
      // #4881: on a page with no lead set the draw could only fail, so it is off, and the line says where to go.
      const nothing = sets !== null && sets.length === 0;
      where.textContent = sets === null ? '' : nothing ? (here ? DOCS_COPY.specsNotKept : DOCS_COPY.specsNoPage) : DOCS_COPY.specsWill(sets);
      where.hidden = sets === null;
      // Another write out, no brand, or nothing on this page: unavailable, and named so; drawing, it says so in its own label.
      if (!pending && (busy || off || nothing)) draw.setAttribute('aria-disabled', 'true');
      else draw.removeAttribute('aria-disabled');
      draw.title = off ?? '';
      setBusy(sheet, pending);
      gaps.set(!known().sheetLeaveOut);
      const held = lend.off();   // a save writes to the file, so it waits as the page's other switches do
      gaps.el.disabled = lend.read() === null || held !== null;
      if (held) gaps.el.title = held; else gaps.el.removeAttribute('title');
      if (!pending && busy) sheet.setAttribute('aria-disabled', 'true'); else sheet.removeAttribute('aria-disabled');
      const v = state && state !== 'pending' ? state : null;
      const said = v ? `${v.headline}. ${v.summary}` : '';
      if (result.dataset.said !== said) { result.dataset.said = said; result.replaceChildren(...marked(said)); }   // unchanged words are not announced again
      result.hidden = !v;
      const ms = lend.manifest.read();
      setBusy(mGo, ms === 'pending');
      mLine.textContent = ms === 'empty' ? DOCS_COPY.manifestEmpty : ms === 'error' ? DOCS_COPY.manifestError : '';
      mLine.hidden = !mLine.textContent;
    };
    paint();
    tabCleanups.push(subscribe('host', paint), subscribe('host:docs', paint), subscribe('host:run', paint));
    // #4881: ask which lead sets this page holds; the host says again on each page change in Figma.
    lend.specs.ask();
  };

  const show = (id: DocTabId, focus: boolean): void => {
    current = id;
    tabs.forEach((b, i) => {
      const on = DOC_TABS[i].id === id;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    sel.value = id;
    body.setAttribute('aria-labelledby', `p3-docs-tab-${id}`);
    mountTab(id);
    if (focus) tabs[DOC_TABS.findIndex((t) => t.id === id)].focus();
  };
  show(current, false);
};
