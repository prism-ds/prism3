/**
 * DOCS, the plugin rail's area for everything Prism3 draws in the file for people to read (#2909). One page with a row for
 * each output, Style guides, Usage, Specs and Cover (#4882, Q-DX1 A, owner decision 2026-12-23). It was four tabs, each with
 * its own way of choosing.
 *
 * A ROW IS THE SAME THINGS, ALWAYS: its name; its state in this file, from the host (`docs-state`, worded in
 * `state/docs-page.ts`); and the choice None, All or Chosen (#5410). Chosen opens one list with a search, the same for sheets
 * and for components. Style guides keeps its options behind Options. Two rows aren't there yet: Cover keeps its add and its
 * switch until build brief PR 7, and Specs keeps Draw specs, for the page open in Figma, until PR 4's one button.
 *
 * CHOOSING DRAWS NOTHING. Update file draws what the rows say is to draw or out of date, so the three "Add ... to file"
 * buttons are gone: choosing All did what they did. An option changed asks for the drawn sheets again (`withOption`).
 *
 * HOW IT TALKS TO THE REST. It reads the file's settings through `lend.read` and saves through `lend.save`; the state is
 * asked for as the page opens and after each recount (`lend.state.open`). It draws its elements once and paints them in
 * place, so a repaint keeps focus, the search's words and the scroll. It names no legacy repaint tier (`test-shell-imports.ts`).
 *
 * New strings are DRAFT until the owner has read them on the built page.
 */
import { subscribe } from '../state/store';
import type { ActionState, DocSettingsView } from '../state/host-session';
import type { DocsOutput, DocsState, StyleGuideCatalog } from '../../../plugin/src/messages';
import { DOCS_ROW_COPY, bySheet, docsLines, sheetChoice, sheetItems, sheetsBy, withOption, withSheetChoice, withSheetPicked, type DocsItem } from '../state/docs-page';
import { changedOf, addOf, guidesChoiceOf, guidesRunOf, readSaved, type SavedStyleGuide } from '../state/style-guides';
import { glyph, h, hook, marked, pageHead, pendingLabel, setBusy, switchEl, type Glyph } from './dom';
import { guideOptions, segment } from './style-guides';
import { keeps, usageOf, withPicked, type OutputChoice } from '../../../plugin/src/output-choice';

/** #4864: which Docs add a save is (`doc-settings-save`'s `add`): `new` changes what Update file has to draw, `again` re-adds what it holds. */
type AddKind = 'new' | 'again';

export type DocumentationLend = {
  /** The file's settings as the host last said them; `null` until it has. */
  readonly read: () => DocSettingsView | null;
  /** #4882: what each output is in the file, as last read, and whether this page is on screen, which asks for it. */
  readonly state: { readonly read: () => { readonly state: DocsState | null; readonly error: string | null } | null; readonly open: (on: boolean) => void };
  /** #3170 Q3170.3 A: why a save to the file is off now (Update file's run is out, or the brand did not restore), or null. */
  readonly off: () => string | null;
  /** Keep the record in the file. #4864: `add` marks a choice that gives Update file something to draw, which the plugin
   *  confirms with its add notice. */
  readonly save: (next: { readonly panels: boolean; readonly cover: boolean | null; readonly styleGuide: unknown; readonly specs?: OutputChoice; readonly usage?: OutputChoice; readonly sheetLeaveOut?: boolean; readonly guidesOver?: unknown }, add?: AddKind) => void;
  /** #5410: every component a usage or a specs sheet can be drawn for, by the name Components shows. */
  readonly leads: () => readonly DocsItem[];
  /** The style guides' tables in this file, and the ask for them. */
  readonly guides: { readonly read: () => { readonly catalog: StyleGuideCatalog; readonly error: string | null } | null; readonly ask: () => void };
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
};

export const DOCS_COPY = {
  heading: 'Docs',   // #3553 Q-UI9 A: the rail's word (`RAIL_AREAS`)
  desc: {
    guides: 'The file’s colors, type, sizes and styles, drawn from its own tokens.',
    usage: 'Usage notes beside each component.',
    specs: 'Measured drawings of a component. Update file draws them for the components you choose, or draw this page’s now.',
    cover: 'The brand’s name and Prism3 version, on the Cover page. Update file keeps it current, and makes it the thumbnail unless you set your own.',
  } as Record<DocsOutput, string>,
  /** The choice, for every output (#5410), and the line under All and Chosen. None's is in the row's state. */
  choice: { none: 'None', all: 'All', chosen: 'Chosen' } as Record<OutputChoice['choice'], string>,
  choiceName: (output: string): string => `${output} in this file`,
  all: (one: string): string => `Every ${one} in this file, and each one added later.`,
  chosenLine: 'Others already drawn stay, and are kept up to date.',
  one: { guides: 'sheet', usage: 'component', specs: 'component', cover: 'cover' } as Record<DocsOutput, string>,
  picked: (names: readonly string[]): string => (names.length ? `${names.length} chosen: ${names.slice(0, 3).join(', ')}${names.length > 3 ? '…' : ''}` : 'None chosen yet'),
  change: 'Change',
  done: 'Done',
  changeName: (output: string): string => `Change which ${output.toLowerCase()} this file keeps`,
  find: (one: string): string => `Find a ${one}`,
  noMatch: (one: string, q: string): string => `No ${one} matches “${q}”.`,
  options: 'Options',
  optionsName: (output: string): string => `Options for ${output}`,
  reading: 'Reading this file…',
  stateError: 'Couldn’t read what is drawn in this file.',
  /** A catalog the host could not read (owner decision SG4). */
  readError: "Couldn't read this file's variables. Close the page and open it again.",
  /** #4762 (owner decision, 2026-12-02: line B, approved as written). */
  notSetUp: 'This file isn’t set up yet. The first Update file sets it up.',
  /** #5414, DRAFT for the owner: the add, until Cover is a row like the others (build brief PR 7). */
  coverAdd: 'Add cover to file',
  specsDraw: 'Draw specs',
  /** #5416, DRAFT: beside Draw specs, on a page whose components the file keeps no specs for. */
  specsNotKept: 'The components on this page aren’t among the ones you chose above.',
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

/** What each line's tone draws beside it. The words carry the meaning, so the mark is hidden from a screen reader. */
const TONE: Record<'ok' | 'due' | 'bad' | 'none', Glyph> = { ok: 'check', due: 'updates', bad: 'error', none: 'info' };

/** Mount the area into `root`. Its subscriptions go into `cleanups`. */
export const mountDocumentation = (root: HTMLElement, lend: DocumentationLend, cleanups: (() => void)[]): void => {
  // Built here: a list made at the module's top level kept this whole plugin-only view in the web bundle.
  const CHOICES = (['none', 'all', 'chosen'] as const).map((v) => [v, DOCS_COPY.choice[v]] as const);
  const page = hook(h('div', 'p3-docs'), 'documentation');
  const head = pageHead(hook(h('h1', undefined, DOCS_COPY.heading), 'docs-heading'));
  const note = hook(h('p', 'p3-sg-note p3-sg-warn'), 'docs-setup');
  note.append(glyph('warn'), h('span', 'p3-sg-warn-text', DOCS_COPY.notSetUp));
  const err = hook(h('p', 'p3-sub p3-sg-error', ''), 'docs-error');
  err.setAttribute('role', 'alert');
  page.append(note, err);
  root.append(head, page);
  cleanups.push(() => { head.remove(); page.remove(); });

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
  const saveWith = (patch: Partial<DocRecord>, add?: AddKind, sent: unknown = patch.styleGuide, over?: unknown): void => {
    const record = { ...known(), ...patch };
    pending = { record, unanswered: (pending?.unanswered ?? 0) + 1 };
    lend.save({ panels: record.panels, cover: patch.cover ?? null, styleGuide: sent ?? null, ...(patch.specs ? { specs: patch.specs } : {}), ...(patch.usage ? { usage: patch.usage } : {}), ...(patch.sheetLeaveOut === undefined ? {} : { sheetLeaveOut: patch.sheetLeaveOut }), ...(over ? { guidesOver: over } : {}) }, add);
  };


  const catalog = (): StyleGuideCatalog | null => { const c = lend.guides.read(); return c && !c.error ? c.catalog : null; };
  /** The style guides' record as this page last knew it, the defaults with nothing saved, and the save of another. */
  const guideRec = (): SavedStyleGuide => readSaved(known().styleGuide) ?? readSaved({})!;
  const saveGuides = (next: SavedStyleGuide, chose = false, picked = false): void => {
    const cat = catalog(), was = readSaved(known().styleGuide);
    // The add notice, as the components' picks show it: a choice that gives Update file a table it did not have to draw.
    const had = cat && chose ? guidesRunOf(cat, was) : null;
    const add = had && [...guidesRunOf(cat!, next)].some((i) => !had.has(i)) ? 'new' as const : undefined;
    // #5948: a sheet picked under Chosen is laid over the file's own list by what this panel changed (`addOf`), so a panel that
    // hasn't heard of another's pick can't drop it. A change of choice says only what it changed.
    if (picked && cat && was && guidesChoiceOf(cat, was).choice === 'chosen' && next.choice === 'chosen') {
      const { sent, over } = addOf(was, next);
      saveWith({ styleGuide: next }, add, sent, over);
    } else saveWith({ styleGuide: next }, add, changedOf(was, next));
  };

  const paints: (() => void)[] = [];
  /** Set `el`'s words only when they change, so nothing is announced or redrawn twice. */
  const say = (el: HTMLElement, text: string): void => { if (el.textContent !== text) el.textContent = text; el.hidden = !text; };

  /** A row's card: its name, what it is, and its state in this file. */
  const row = (o: DocsOutput): { readonly card: HTMLElement; readonly headRow: HTMLElement } => {
    const card = hook(h('section', 'p3-docs-card'), `docs-${o}`);
    const title = h('h2', 'p3-lsec-title', DOCS_ROW_COPY.name[o]);
    title.id = `p3-docs-${o}-h`;
    card.setAttribute('aria-labelledby', title.id);
    const headRow = h('div', 'p3-docs-cardrow');
    headRow.append(title);
    const list = hook(h('ul', 'p3-docs-state'), `docs-${o}-state`);
    card.append(headRow, h('p', 'p3-sub p3-lsec-desc', DOCS_COPY.desc[o]), list);
    page.append(card);
    let said = '';
    paints.push(() => {
      const r = lend.state.read(), cat = catalog();
      const lines = !r ? [{ tone: 'none' as const, text: DOCS_COPY.reading }]
        : !r.state ? [{ tone: 'bad' as const, text: r.error ?? DOCS_COPY.stateError }]
        // A read that failed keeps the state before it, and says so.
        : [...docsLines(o, o === 'guides' && cat ? bySheet(r.state.guides, sheetsBy(cat.tables)) : r.state[o]), ...(r.error ? [{ tone: 'bad' as const, text: r.error }] : [])];
      const now = JSON.stringify(lines);
      if (now === said) return;
      said = now;
      list.replaceChildren(...lines.map((l) => {
        const li = h('li', 'p3-docs-line');
        li.dataset.tone = l.tone;
        const mark = glyph(TONE[l.tone]);
        mark.setAttribute('aria-hidden', 'true');
        li.append(mark, h('span', undefined, l.text));
        return li;
      }));
    });
    return { card, headRow };
  };

  /** #5410: the file's choice for one output, and under Chosen the one list, with a search. Saved as it changes. */
  const chooser = (o: DocsOutput, card: HTMLElement, items: () => readonly DocsItem[], get: () => OutputChoice | null, choose: (v: OutputChoice['choice']) => void, pick: (id: string, on: boolean) => void): void => {
    const name = DOCS_ROW_COPY.name[o], one = DOCS_COPY.one[o];
    let open = false, was: OutputChoice['choice'] | null = null;
    const seg = segment(`docs-${o}-choice`, DOCS_COPY.choiceName(name), CHOICES, null, (v) => { if (v === 'chosen') open = true; choose(v); paint(); });
    const line = hook(h('p', 'p3-sub', ''), `docs-${o}-choice-line`);
    const picker = hook(h('div', 'p3-docs-pick'), `docs-${o}-picker`);
    const sum = h('div', 'p3-docs-picksum');
    const names = hook(h('span', 'p3-docs-picknames', ''), `docs-${o}-picked`);
    const toggle = hook(h('button', 'p3-btn p3-btn-page'), `docs-${o}-change`);
    toggle.type = 'button';
    const list = h('div', 'p3-docs-picklist');
    list.id = `p3-docs-${o}-list`;
    toggle.setAttribute('aria-controls', list.id);
    toggle.setAttribute('aria-label', DOCS_COPY.changeName(name));
    toggle.onclick = () => { open = !open; paint(); if (open) find.focus(); };
    sum.append(names, toggle);
    const find = hook(h('input', 'p3-text-input'), `docs-${o}-find`);
    find.type = 'search';
    find.placeholder = DOCS_COPY.find(one);
    find.setAttribute('aria-label', DOCS_COPY.find(one));
    find.oninput = () => paint();
    const boxes = hook(h('div', 'p3-docs-boxes'), `docs-${o}-picks`);
    boxes.setAttribute('role', 'group');
    boxes.setAttribute('aria-label', DOCS_COPY.choiceName(name));
    const none = hook(h('p', 'p3-sub', ''), `docs-${o}-nomatch`);
    none.setAttribute('aria-live', 'polite');
    list.append(find, boxes, none);
    picker.append(sum, list);
    card.append(seg.el, line, picker);
    let drawn = '';
    const paint = (): void => {
      const c = get(), off = lend.off(), all = items();
      seg.paint(c?.choice ?? null, off ?? (c ? null : ''));
      say(line, c?.choice === 'all' ? DOCS_COPY.all(one) : c?.choice === 'chosen' ? DOCS_COPY.chosenLine : '');
      picker.hidden = c?.choice !== 'chosen';
      if (c && c.choice !== was) { was = c.choice; if (c.choice !== 'chosen') { open = false; find.value = ''; } }
      names.textContent = DOCS_COPY.picked(all.filter((x) => !!c && keeps(c, x.id)).map((x) => x.name));
      toggle.textContent = open ? DOCS_COPY.done : DOCS_COPY.change;
      toggle.setAttribute('aria-expanded', String(open));
      list.hidden = !open;
      const key = JSON.stringify(all);
      if (key !== drawn) {
        drawn = key;
        boxes.replaceChildren(...all.map(({ id, name: label }) => {
          const b = hook(h('button', 'p3-btn p3-btn-page p3-check p3-sg-check'), `docs-${o}-pick`);
          b.type = 'button';
          b.dataset.id = id;
          b.setAttribute('role', 'checkbox');
          const bx = h('span', 'p3-check-box');
          bx.setAttribute('aria-hidden', 'true');
          bx.append(glyph('check'));
          b.append(bx, h('span', undefined, label));
          b.onclick = () => { const k = get(); if (k) { pick(id, !keeps(k, id)); paint(); } };
          return b;
        }));
      }
      const q = find.value.trim().toLowerCase();
      let shown = 0;
      all.forEach((x, i) => {
        const b = boxes.children[i] as HTMLButtonElement, hit = x.name.toLowerCase().includes(q);
        b.hidden = !hit;
        if (hit) shown++;
        b.setAttribute('aria-checked', String(!!c && keeps(c, x.id)));
        b.disabled = off !== null;
        if (off) b.title = off; else b.removeAttribute('title');
      });
      say(none, open && q && !shown ? DOCS_COPY.noMatch(one, find.value.trim()) : '');
    };
    paints.push(paint);
  };

  // ── Style guides ──
  {
    const { card, headRow } = row('guides');
    const read = (): OutputChoice | null => { const cat = catalog(); return cat && lend.read() ? sheetChoice(cat, readSaved(known().styleGuide)) : null; };
    chooser('guides', card, () => { const cat = catalog(); return cat ? sheetItems(cat) : []; }, read,
      (v) => { const cat = catalog(); if (cat) saveGuides(withSheetChoice(cat, guideRec(), v), true); },
      (id, on) => { const cat = catalog(); if (cat) saveGuides(withSheetPicked(cat, guideRec(), id, on), true, true); });
    const more = hook(h('button', 'p3-btn p3-btn-ghost'), 'docs-guides-options');
    more.type = 'button';
    more.append(h('span', 'p3-btn-label', DOCS_COPY.options), glyph('chev'));
    more.setAttribute('aria-label', DOCS_COPY.optionsName(DOCS_ROW_COPY.name.guides));
    const box = h('div', 'p3-docs-options');
    box.id = 'p3-docs-guides-options';
    more.setAttribute('aria-controls', box.id);
    let open = false, drawn = '';
    more.onclick = () => { open = !open; paint(); };
    headRow.append(more);
    card.append(box);
    const paint = (): void => {
      const cat = catalog(), rec = guideRec(), off = lend.off();
      more.setAttribute('aria-expanded', String(open));
      box.hidden = !open;
      const key = open ? JSON.stringify([rec.opt, off, cat && guidesChoiceOf(cat, rec), cat?.tables.length]) : '';
      if (key === drawn) return;
      drawn = key;
      // Redrawn on a change, so focus goes back to the option that made it.
      const at = document.activeElement instanceof HTMLElement && box.contains(document.activeElement) ? document.activeElement.dataset.key : undefined;
      box.replaceChildren(...(open ? [guideOptions(cat, rec, off, (opt) => { const c = catalog(), now = guideRec(); saveGuides(c ? withOption(c, now, opt) : { ...now, opt }); paint(); })] : []));
      if (at) box.querySelector<HTMLElement>(`[data-key="${CSS.escape(at)}"]`)?.focus({ preventScroll: true });
    };
    paints.push(paint);
  }

  // ── Usage ──
  chooser('usage', row('usage').card, lend.leads, () => (lend.read() ? usageOf(known()) : null),
    (v) => saveComponents('usage', { choice: v, list: usageOf(known()).list }),
    (id, on) => saveComponents('usage', withPicked(usageOf(known()), [id], on, lend.leads().map((x) => x.id))));

  /** A choice of components, with the add notice when it keeps one that was not kept. */
  function saveComponents(o: 'usage' | 'specs', next: OutputChoice): void {
    const was = o === 'usage' ? usageOf(known()) : known().specs ?? null;
    const add = was && lend.leads().some((x) => keeps(next, x.id) && !keeps(was, x.id)) ? 'new' as const : undefined;
    saveWith(o === 'usage' ? { usage: next, panels: next.choice !== 'none' } : { specs: next }, add);
  }

  // ── Specs ──
  {
    const { card } = row('specs');
    chooser('specs', card, lend.leads, () => (lend.read() ? known().specs ?? null : null),
      (v) => saveComponents('specs', { choice: v, list: known().specs?.list ?? [] }),
      (id, on) => { const c = known().specs; if (c) saveComponents('specs', withPicked(c, [id], on, lend.leads().map((x) => x.id))); });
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
    // #4365 PR 3: any one component, by the selection. Its result is this row's one result line, as Draw specs' is.
    const sheet = hook(h('button', 'p3-btn p3-btn-page'), 'docs-sheet-draw');
    sheet.type = 'button';
    sheet.append(pendingLabel(DOCS_COPY.sheetDraw, DOCS_COPY.sheetBusy));
    sheet.onclick = () => { if (sheet.getAttribute('aria-disabled') !== 'true') lend.specs.drawSheet(); };
    // Q4365.4 A: whether a sheet shows the sections nobody has written. Kept in the file, as every choice on this page is.
    const gapsRow = h('div', 'p3-docs-cardrow');
    const gaps = switchEl('docs-sheet-unwritten', DOCS_COPY.sheetUnwritten, (on) => { saveWith({ sheetLeaveOut: !on }); paintAll(); });
    gapsRow.append(h('p', 'p3-sub', DOCS_COPY.sheetUnwritten), gaps.el);
    card.append(draw, where, h('p', 'p3-sub', DOCS_COPY.sheetDesc), gapsRow, h('p', 'p3-sub', DOCS_COPY.sheetUnwrittenDesc), sheet, result);
    paints.push(() => {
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
    });
  }

  // ── Cover ── (#5414: an add, then a switch, until it is a row like the others, build brief PR 7)
  {
    const { card, headRow } = row('cover');
    const set = (v: boolean): void => saveWith({ cover: v }, v ? 'new' : undefined);
    const sw = switchEl('docs-cover-switch', DOCS_ROW_COPY.name.cover, set);
    const add = hook(h('button', 'p3-btn p3-btn-page', DOCS_COPY.coverAdd), 'docs-cover-add');
    add.type = 'button';
    add.onclick = () => { if (!add.disabled) set(true); };
    headRow.append(sw.el);
    card.append(add);
    paints.push(() => {
      const on = known().cover, off = lend.off();
      sw.set(on === true);
      sw.el.hidden = on !== true;
      add.hidden = on === true;
      for (const b of [sw.el, add]) { b.disabled = lend.read() === null || on === null || off !== null; if (off) b.title = off; else b.removeAttribute('title'); }
    });
  }

  // The component manifest, until Export takes it (#4887).
  {
    // #4469: Export manifest, a read of the file, so never held by another write.
    const mCard = hook(h('section', 'p3-docs-card'), 'docs-manifest');
    const mGo = hook(h('button', 'p3-btn p3-btn-page'), 'docs-manifest-export');
    mGo.type = 'button';
    mGo.append(pendingLabel(DOCS_COPY.manifestExport, DOCS_COPY.manifestBusy));
    mGo.onclick = () => { if (lend.manifest.read() !== 'pending') lend.manifest.export(); };
    const mLine = hook(h('p', 'p3-upd-summary', ''), 'docs-manifest-result');
    mLine.setAttribute('aria-live', 'polite');
    mCard.append(h('h2', 'p3-lsec-title', DOCS_COPY.manifest), h('p', 'p3-sub p3-lsec-desc', DOCS_COPY.manifestDesc), mGo, mLine);
    page.append(mCard);
    paints.push(() => {
      const ms = lend.manifest.read();
      setBusy(mGo, ms === 'pending');
      mLine.textContent = ms === 'empty' ? DOCS_COPY.manifestEmpty : ms === 'error' ? DOCS_COPY.manifestError : '';
      mLine.hidden = !mLine.textContent;
    });
  }

  const paintAll = (): void => {
    note.hidden = catalog()?.setUp !== false;
    say(err, lend.read()?.error ? DOCS_COPY.saveError : lend.guides.read()?.error ? DOCS_COPY.readError : '');
    for (const p of paints) p();
  };
  paintAll();
  for (const t of ['host', 'host:docs', 'host:docstate', 'host:sgpage', 'host:run', 'host:update'] as const) cleanups.push(subscribe(t, paintAll));
  lend.state.open(true);
  cleanups.push(() => lend.state.open(false));
  lend.guides.ask();
  // The components by name, and which of them this page of the file holds (#4881); the host says again on each page change.
  lend.specs.ask();
};
