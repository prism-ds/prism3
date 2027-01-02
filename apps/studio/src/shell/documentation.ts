/**
 * DOCS, the plugin rail's area for everything Prism3 draws in the file for people to read (#2909). One page with a row for
 * each output, Style guides, Usage, Specs and Cover (#4882, Q-DX1 A, owner decision 2026-12-23). It was four tabs, each with
 * its own way of choosing.
 *
 * A ROW IS THE SAME THINGS, ALWAYS: its name; its state in this file, from the host (`docs-state`, worded in
 * `state/docs-page.ts`); and the choice None, All or Chosen (#5410). Chosen opens one list with a search, the same for sheets
 * and for components. Style guides keep theirs behind Options. Cover is one frame, so its choice is None or Cover
 * (Q-DX9 A); Clean up offers the drawn one while it is None.
 *
 * A FILE WITH NO DOCS is offered the recommended ones (Q-DX3 A): one press chooses All style guides, All usage and the cover,
 * and leaves specs at None (`offersRecommended`). Nothing is chosen until then.
 *
 * CHOOSING DRAWS NOTHING. The one button at the foot, Update file, draws what the rows say is to draw or out of date (Q-DX2 A):
 * it opens Updates on a run of the Docs rows alone (`openUpdateFile`), so there is still one write. The components, Theme and
 * the add queue are left to Updates. An option changed asks for the drawn sheets again (`withOption`).
 *
 * SPECS HAS TWO PARTS, BOTH ALWAYS IN VIEW (#7131, owner's pick 2027-01-01): "Prism3's components", the file's choice, in whole sentences
 * (`choice-list.ts`), and "A component you select in Figma", whoever made it, with Draw specs now (`selection-sheet.ts`). Its one option is a
 * line under both. That button and the foot's hold each other. The other rows keep None, All and Chosen until #7192.
 *
 * PEOPLE'S OWN WORK (build brief PR 9): under a row's state, how many of its drawings hold hand edits or notes, and Show on canvas
 * for each. The host reads them after the state, so the lines arrive a moment later. Showing one moves the view and the
 * selection, and writes nothing; one deleted since the read says so in its place.
 *
 * HOW IT TALKS TO THE REST. It reads the file's settings through `lend.read` and saves through `lend.save`; the state is
 * asked for as the page opens and after each recount (`lend.state.open`). It draws its elements once and paints them in
 * place, so a repaint keeps focus, the search's words and the scroll. It names no legacy repaint tier (`test-shell-imports.ts`).
 *
 * New strings are DRAFT until the owner has read them on the built page.
 */
import { subscribe } from '../state/store';
import type { DocSettingsView } from '../state/host-session';
import type { DocsOutput, DocsState, StyleGuideCatalog } from '../../../plugin/src/messages';
import { DOCS_EDIT_COPY, DOCS_FOOT_COPY, DOCS_ROW_COPY, bySheet, docsEdits, docsFoot, docsLines, offersRecommended, type DocsLast, sheetChoice, sheetItems, sheetsBy, withOption, withSheetChoice, withSheetPicked, type DocsItem } from '../state/docs-page';
import { changedOf, addOf, guidesChoiceOf, guidesRunOf, readSaved, type SavedStyleGuide } from '../state/style-guides';
import { glyph, h, hook, pageHead, pendingLabel, setBusy, type Glyph } from './dom';
import { guideOptions, segment } from './style-guides';
import { choiceList } from './choice-list';
import { SHEET_COPY, fitSpecs, notesLine, pickedBlock, type SheetLend } from './selection-sheet';
import { keeps, usageOf, withPicked, type OutputChoice } from '../../../plugin/src/output-choice';

/** #4864: which Docs add a save is (`doc-settings-save`'s `add`): `new` changes what Update file has to draw, `again` re-adds what it holds. */
type AddKind = 'new' | 'again';

export type DocumentationLend = {
  /** The file's settings as the host last said them; `null` until it has. */
  readonly read: () => DocSettingsView | null;
  /** #4882: what each output is in the file, as last read, and whether this page is on screen, which asks for it. */
  readonly state: { readonly read: () => { readonly state: DocsState | null; readonly error: string | null } | null; readonly open: (on: boolean) => void };
  /** #4882 (build brief PR 9): go to one drawing on the canvas, and the ones found deleted when somebody did. */
  readonly canvas: { readonly show: (layer: string) => void; readonly gone: () => readonly string[] };
  /** #3170 Q3170.3 A: why a save to the file is off now (Update file's run is out, or the brand did not restore), or null. */
  readonly off: () => string | null;
  /** Keep the record in the file. #4864: `add` marks a choice that gives Update file something to draw, which the plugin
   *  confirms with its add notice. */
  readonly save: (next: { readonly panels: boolean; readonly cover: boolean | null; readonly styleGuide: unknown; readonly specs?: OutputChoice; readonly usage?: OutputChoice; readonly sheetLeaveOut?: boolean; readonly guidesOver?: unknown }, add?: AddKind) => void;
  /** #5410: every component a usage or a specs sheet can be drawn for, by the name Components shows. */
  readonly leads: () => readonly DocsItem[];
  /** The style guides' tables in this file, and the ask for them. */
  readonly guides: { readonly read: () => { readonly catalog: StyleGuideCatalog; readonly error: string | null } | null; readonly ask: () => void };
  /** #4365 PR 3, #7131: Draw specs now, one sheet for the component selected in Figma, whoever made it. Its own state and
   *  result, apart from Update file's: `busy`, a write holds the file, this one's or another's. */
  readonly sheet: SheetLend;
  /** Ask the host for `leads`. */
  readonly askLeads: () => void;
  /** #4882 (Q-DX2 A): the button at the foot. `open` starts Update file on the Docs rows, in Updates; `run` is that write while
   *  it goes, or any run of it, with its Stop; `busy`: another write holds the file. `themeDue`: the theme on screen isn't in
   *  the file. */
  readonly update: {
    readonly open: () => void;
    readonly busy: () => boolean;
    readonly run: () => { readonly what: string; readonly stop: { readonly label: string; readonly disabled: boolean; readonly last: string | null }; /** #6801: what each row of Docs' own run is doing. */ readonly rows?: Readonly<Partial<Record<DocsOutput, string>>> } | null;
    /** #4882 (Q-DX7 A): how Docs' last run went, when it ended short. */
    readonly last: () => DocsLast | null;
    readonly stop: () => void;
    readonly themeDue: () => boolean;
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
    usage: 'Usage notes under each component.',
    specs: 'A sheet that shows a component with its measurements.',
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
  readError: "Couldn’t read this file’s variables. Close the page and open it again.",
  /** #4882 (Q-DX3 A): the offer in a file with no docs, in the words the design drew. DRAFT for the owner. */
  offerTitle: 'No docs in this file yet',
  offerDesc: 'Style guides and usage for every component, and a cover. Specs stay off until you choose components.',
  offer: 'Add recommended docs',
  /** #4762 (owner decision, 2026-12-02: line B, approved as written). */
  notSetUp: 'This file isn’t set up yet. The first Update file sets it up.',
  /** #4882 (Q-DX9 A), DRAFT for the owner: the Cover row's two choices, and what it says on None. About this library is
   *  drawn on that page whatever the choice (#5414, 2026-12-22), so the line says so. */
  coverChoice: { none: 'None', all: 'Cover' },
  coverNone: 'Update file draws no cover, and leaves the file thumbnail alone. It still draws “About this library” on the Cover page.',
  saveError: 'Couldn’t save the setting in this file. Check you can edit this file, then try again.',
  /** #4469 (owner decision A). DRAFT, for owner approval, except `manifestDesc` (approved by the owner, 2027-01-01). */
  manifest: 'Component manifest',
  manifestDesc: 'This file’s component sets and their properties, for agents to read. Update file keeps it current. The export fits this file only.',
  manifestExport: 'Export manifest',
  manifestBusy: 'Exporting manifest',
  manifestEmpty: 'No manifest in this file yet. Building or updating a set writes it.',
  manifestError: 'Couldn’t read the manifest in this file.',
} as const;

/** Specs' own words (#7131). DRAFT for the owner. */
export const SPECS_COPY = {
  ours: 'Prism3’s components',
  oursDesc: 'Press Update file to draw their sheets, and to redraw any that Prism3 or your theme changed. Each goes under its component.',
  choice: 'Which of Prism3’s components have a specs sheet',
  none: 'None, and drawn sheets stay',
  /** `n`: how many the file has; 0 until it is read. */
  all: (n: number): string => `All${n ? ` ${n}` : ''}, and Prism3 ones added later`,
  some: (names: readonly string[]): string => (names.length ? `Only some: ${names.slice(0, 3).join(', ')}${names.length > 3 ? ` and ${names.length - 3} more` : ''}` : 'Only some'),
  edit: 'Edit list',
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
  const scroll = h('div', 'p3-review-scroll');
  scroll.append(page);
  root.append(head, scroll);
  cleanups.push(() => { head.remove(); scroll.remove(); });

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

  /** #4882 (build brief PR 9): the lines for people's own work on a row, after its state. One drawing is named on the line; more
   *  open as a list. */
  const edits = (o: DocsOutput, after: HTMLElement): (() => void) => {
    const list = hook(h('ul', 'p3-docs-state'), `docs-${o}-edits`), open = new Set<string>();
    after.after(list);
    let said = '';
    const show = (e: { readonly layer: string; readonly name: string }): HTMLElement => {
      if (lend.canvas.gone().includes(e.layer)) {
        const gone = h('span', 'p3-docs-gone', DOCS_EDIT_COPY.gone);
        gone.dataset.key = e.layer;
        gone.tabIndex = -1;   // takes the focus of the button it replaces, so the words are read
        return gone;
      }
      const b = hook(h('button', 'p3-btn p3-btn-ghost p3-docs-retry', DOCS_EDIT_COPY.show), `docs-${o}-show`);
      b.type = 'button';
      b.dataset.key = b.dataset.show = e.layer;
      b.setAttribute('aria-label', DOCS_EDIT_COPY.showName(e.name));
      b.onclick = () => lend.canvas.show(e.layer);
      return b;
    };
    const paint = (): void => {
      const r = lend.state.read()?.state?.[o], groups = r && !lend.update.run()?.rows?.[o] ? docsEdits(o, r) : [];
      // The host refuses to move the view while a write holds the file.
      const off = (): void => { const held = !!lend.update.run() || lend.sheet.read().busy; for (const b of list.querySelectorAll<HTMLButtonElement>('[data-show]')) b.disabled = held; };
      const now = JSON.stringify([groups, lend.canvas.gone(), [...open]]);
      if (now === said) { off(); return; }
      said = now;
      list.hidden = !groups.length;
      const at = document.activeElement instanceof HTMLElement && list.contains(document.activeElement) ? document.activeElement.dataset.key : undefined;
      list.replaceChildren(...groups.map((g) => {
        const li = h('li', 'p3-docs-line'), mark = glyph(TONE.none), words = h('div', 'p3-docs-linetext'), one = g.items.length === 1;
        li.dataset.tone = 'none';
        mark.setAttribute('aria-hidden', 'true');
        li.append(mark, words);
        const line = h('div', 'p3-docs-edit');
        line.append(h('span', undefined, g.text));
        words.append(line);
        if (one) { line.append(show(g.items[0])); return li; }
        const more = hook(h('button', 'p3-btn p3-btn-ghost p3-docs-retry', open.has(g.key) ? DOCS_EDIT_COPY.hide : DOCS_EDIT_COPY.list), `docs-${o}-edits-list`);
        more.type = 'button';
        more.dataset.key = g.key;
        more.setAttribute('aria-expanded', String(open.has(g.key)));
        more.setAttribute('aria-label', DOCS_EDIT_COPY.listName(DOCS_ROW_COPY.name[o], g.text));
        more.onclick = () => { if (!open.delete(g.key)) open.add(g.key); paint(); };
        line.append(more);
        if (open.has(g.key)) {
          const ul = h('ul', 'p3-docs-edits');
          ul.append(...g.items.map((e) => { const x = h('li', 'p3-docs-edit'); x.append(h('span', undefined, e.name), show(e)); return x; }));
          words.append(ul);
        }
        return li;
      }));
      off();
      if (at) list.querySelector<HTMLElement>(`[data-key="${CSS.escape(at)}"]`)?.focus({ preventScroll: true });
    };
    return paint;
  };

  /** A row's card: its name, what it is, and its state in this file. */
  const row = (o: DocsOutput): { readonly card: HTMLElement; readonly headRow: HTMLElement; readonly desc: HTMLElement; /** Its state's lines, and its people's own work's. */ readonly lines: readonly HTMLElement[] } => {
    const card = hook(h('section', 'p3-docs-card'), `docs-${o}`);
    const title = h('h2', 'p3-lsec-title', DOCS_ROW_COPY.name[o]);
    title.id = `p3-docs-${o}-h`;
    card.setAttribute('aria-labelledby', title.id);
    const headRow = h('div', 'p3-docs-cardrow');
    headRow.append(title);
    const list = hook(h('ul', 'p3-docs-state'), `docs-${o}-state`);
    const desc = h('p', 'p3-sub p3-lsec-desc', DOCS_COPY.desc[o]);
    card.append(headRow, desc, list);
    page.append(card);
    let said = '';
    paints.push(() => {
      const r = lend.state.read(), cat = catalog(), going = lend.update.run()?.rows?.[o];
      // #6801: while Docs' run goes, a row it draws says what it is doing, in place of what the file held before it.
      const lines = going ? [{ tone: 'due' as const, text: going }] : !r ? [{ tone: 'none' as const, text: DOCS_COPY.reading }]
        : !r.state ? [{ tone: 'bad' as const, text: r.error ?? DOCS_COPY.stateError }]
        // A read that failed keeps the state before it, and says so.
        : [...docsLines(o, o === 'guides' && cat ? bySheet(r.state.guides, sheetsBy(cat.tables)) : r.state[o], lend.update.run() ? null : lend.update.last()), ...(r.error ? [{ tone: 'bad' as const, text: r.error }] : [])];
      // #4882: Try again is Update file, so it is off whenever the foot's button is for another write.
      const off = (): void => { for (const b of list.querySelectorAll('button')) b.disabled = !!lend.off() || !!lend.update.run() || lend.update.busy(); };
      const now = JSON.stringify(lines);
      if (now === said) { off(); return; }
      said = now;
      list.replaceChildren(...lines.map((l) => {
        const li = h('li', 'p3-docs-line');
        li.dataset.tone = l.tone;
        const mark = glyph(TONE[l.tone]);
        mark.setAttribute('aria-hidden', 'true');
        const words = h('div', 'p3-docs-linetext');
        words.append(h('span', undefined, l.text));
        li.append(mark, words);
        // #4882 (Q-DX7 A): Try again is the foot's own button, Update file, beside what it is about.
        if ('retry' in l && l.retry) {
          const again = hook(h('button', 'p3-btn p3-btn-ghost p3-docs-retry', DOCS_ROW_COPY.retry), `docs-${o}-retry`);
          again.type = 'button';
          again.setAttribute('aria-label', DOCS_ROW_COPY.retryName(DOCS_ROW_COPY.name[o]));
          again.onclick = () => lend.update.open();
          words.append(again);
        }
        return li;
      }));
      off();
    });
    paints.push(edits(o, list));
    return { card, headRow, desc, lines: [list, list.nextElementSibling as HTMLElement] };
  };

  /** The one list behind a choice: a search, and a box for each thing that can be kept. Drawn by each row that has one. */
  const pickList = (o: DocsOutput, items: () => readonly DocsItem[], get: () => OutputChoice | null, pick: (id: string, on: boolean) => void, again: () => void): { readonly list: HTMLElement; readonly find: HTMLInputElement; readonly paint: (open: boolean) => void } => {
    const name = DOCS_ROW_COPY.name[o], one = DOCS_COPY.one[o];
    const list = h('div', 'p3-docs-picklist');
    list.id = `p3-docs-${o}-list`;
    const find = hook(h('input', 'p3-text-input'), `docs-${o}-find`);
    find.type = 'search';
    find.placeholder = DOCS_COPY.find(one);
    find.setAttribute('aria-label', DOCS_COPY.find(one));
    find.oninput = () => again();
    const boxes = hook(h('div', 'p3-docs-boxes'), `docs-${o}-picks`);
    boxes.setAttribute('role', 'group');
    boxes.setAttribute('aria-label', DOCS_COPY.choiceName(name));
    const none = hook(h('p', 'p3-sub', ''), `docs-${o}-nomatch`);
    none.setAttribute('aria-live', 'polite');
    list.append(find, boxes, none);
    let drawn = '';
    return { list, find, paint: (open) => {
      const c = get(), off = lend.off(), all = items();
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
          b.onclick = () => { const k = get(); if (k) { pick(id, !keeps(k, id)); again(); } };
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
    } };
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
    const { list, find, paint: paintList } = pickList(o, items, get, pick, () => paint());
    toggle.setAttribute('aria-controls', list.id);
    toggle.setAttribute('aria-label', DOCS_COPY.changeName(name));
    toggle.onclick = () => { open = !open; paint(); if (open) find.focus(); };
    sum.append(names, toggle);
    picker.append(sum, list);
    card.append(seg.el, line, picker);
    const paint = (): void => {
      const c = get(), off = lend.off(), all = items();
      seg.paint(c?.choice ?? null, off ?? (c ? null : ''));
      say(line, c?.choice === 'all' ? DOCS_COPY.all(one) : c?.choice === 'chosen' ? DOCS_COPY.chosenLine : '');
      picker.hidden = c?.choice !== 'chosen';
      if (c && c.choice !== was) { was = c.choice; if (c.choice !== 'chosen') { open = false; find.value = ''; } }
      names.textContent = DOCS_COPY.picked(all.filter((x) => !!c && keeps(c, x.id)).map((x) => x.name));
      toggle.textContent = open ? DOCS_COPY.done : DOCS_COPY.change;
      toggle.setAttribute('aria-expanded', String(open));
      paintList(open);
    };
    paints.push(paint);
  };

  // ── The offer (#4882, Q-DX3 A): a file with no docs ──
  /** Set by the offer's press, which takes its own card away: focus goes on to Update file as soon as it can be pressed. */
  let follow = false;
  const offer = hook(h('div', 'p3-docs-card'), 'docs-offer');
  offer.setAttribute('role', 'group');
  const offerTitle = h('h2', 'p3-lsec-title', DOCS_COPY.offerTitle);
  offerTitle.id = 'p3-docs-offer-h';
  offer.setAttribute('aria-labelledby', offerTitle.id);
  const offerGo = hook(h('button', 'p3-btn p3-btn-primary', DOCS_COPY.offer), 'docs-offer-add');
  offerGo.type = 'button';
  offer.append(offerTitle, h('p', 'p3-sub p3-lsec-desc', DOCS_COPY.offerDesc), offerGo);
  // In the page only while it is offered: a hidden card would still be one of the page's cards.
  const offerAt = document.createComment('');
  page.append(offerAt);
  paints.push(() => {
    const cat = catalog(), rec = known(), off = lend.off();
    const offered = !!cat && !!lend.read() && offersRecommended(lend.state.read()?.state ?? null, { cover: rec.cover, usage: usageOf(rec), specs: rec.specs }, guidesChoiceOf(cat, readSaved(rec.styleGuide)).choice);
    if (offered && !offer.isConnected) offerAt.before(offer); else if (!offered) offer.remove();
    offerGo.disabled = off !== null;
    if (off) offerGo.title = off; else offerGo.removeAttribute('title');
  });

  /** Options on a row (#4882): the button by its name, and the box it opens. `paint` draws the box when it opens and with the page. */
  const optionsOf = (o: DocsOutput, card: HTMLElement, headRow: HTMLElement, paint: (box: HTMLElement, open: boolean) => void): void => {
    const more = hook(h('button', 'p3-btn p3-btn-ghost'), `docs-${o}-options`), box = h('div', 'p3-docs-options');
    more.type = 'button';
    more.append(h('span', 'p3-btn-label', DOCS_COPY.options), glyph('chev'));
    more.setAttribute('aria-label', DOCS_COPY.optionsName(DOCS_ROW_COPY.name[o]));
    box.id = `p3-docs-${o}-options`;
    more.setAttribute('aria-controls', box.id);
    let open = false;
    const all = (): void => { more.setAttribute('aria-expanded', String(open)); box.hidden = !open; paint(box, open); };
    more.onclick = () => { open = !open; all(); };
    headRow.append(more);
    card.append(box);
    paints.push(all);
  };

  // ── Style guides ──
  {
    const { card, headRow } = row('guides');
    const read = (): OutputChoice | null => { const cat = catalog(); return cat && lend.read() ? sheetChoice(cat, readSaved(known().styleGuide)) : null; };
    chooser('guides', card, () => { const cat = catalog(); return cat ? sheetItems(cat) : []; }, read,
      (v) => { const cat = catalog(); if (cat) saveGuides(withSheetChoice(cat, guideRec(), v), true); },
      (id, on) => { const cat = catalog(); if (cat) saveGuides(withSheetPicked(cat, guideRec(), id, on), true, true); });
    let drawn = '';
    const paint = (box: HTMLElement, open: boolean): void => {
      const cat = catalog(), rec = guideRec(), off = lend.off();
      const key = open ? JSON.stringify([rec.opt, off, cat && guidesChoiceOf(cat, rec), cat?.tables.length]) : '';
      if (key === drawn) return;
      drawn = key;
      // Redrawn on a change, so focus goes back to the option that made it.
      const at = document.activeElement instanceof HTMLElement && box.contains(document.activeElement) ? document.activeElement.dataset.key : undefined;
      box.replaceChildren(...(open ? [guideOptions(cat, rec, off, (opt) => { const c = catalog(), now = guideRec(); saveGuides(c ? withOption(c, now, opt) : { ...now, opt }); paint(box, open); })] : []));
      if (at) box.querySelector<HTMLElement>(`[data-key="${CSS.escape(at)}"]`)?.focus({ preventScroll: true });
    };
    optionsOf('guides', card, headRow, paint);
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

  // ── Specs ── (#7131, owner's pick 2027-01-01): two parts, each under what it is for, and the one line that covers both.
  {
    const { card, lines } = row('specs'), C = SPECS_COPY, { part: pickTitle, partDesc } = SHEET_COPY;
    const get = (): OutputChoice | null => (lend.read() ? known().specs ?? null : null);
    const choose = (next: OutputChoice): void => { saveComponents('specs', next); };
    const part = (role: string, title: string, desc: string, ...kids: HTMLElement[]): HTMLElement => {
      const el = hook(h('section', 'p3-specs-part'), role), t = h('h3', 'p3-specs-title', title);
      t.id = `p3-${role}-h`;
      el.setAttribute('aria-labelledby', t.id);
      el.append(t, h('p', 'p3-sub', desc), ...kids);
      return el;
    };
    let open = false, was: OutputChoice['choice'] | null = null;
    const edit = hook(h('button', 'p3-btn p3-btn-page', C.edit), 'docs-specs-change');
    edit.type = 'button';
    const picks = pickList('specs', lend.leads, get, (id, on) => { const c = get(); if (c) choose(withPicked(c, [id], on, lend.leads().map((x) => x.id))); }, () => paint());
    edit.setAttribute('aria-controls', picks.list.id);
    edit.onclick = () => { open = !open; paint(); if (open) picks.find.focus(); };
    const choice = choiceList('docs-specs-choice', C.choice, ['none', 'all', 'chosen'] as const, (v) => { if (v === 'chosen' && !get()?.list.length) open = true; choose({ choice: v, list: get()?.list ?? [] }); paint(); }, { at: 'chosen', el: edit });
    const block = pickedBlock(lend.sheet, () => { const r = lend.state.read(); return { choice: get(), row: r?.state?.specs ?? null, unread: !!r && !r.state }; }, lend.canvas);
    const notes = notesLine(() => !!known().sheetLeaveOut, () => (lend.read() ? lend.off() : ''), (leaveOut) => { saveWith({ sheetLeaveOut: leaveOut }); paintAll(); });
    const parts = h('div', 'p3-specs-parts');
    parts.append(part('docs-specs-ours', C.ours, C.oursDesc, choice.el, picks.list, ...lines), part('docs-specs-selected', pickTitle, partDesc, block.el));
    card.classList.add('p3-specs');
    card.append(parts, notes.el);
    root.append(block.layer);
    cleanups.push(fitSpecs(card), () => block.layer.remove());
    const paint = (): void => {
      const c = get(), all = lend.leads();
      if (c && c.choice !== was) { was = c.choice; if (c.choice !== 'chosen') { open = false; picks.find.value = ''; } }
      choice.paint(c?.choice ?? null, { none: C.none, all: C.all(lend.state.read()?.state?.specs.of ?? 0), chosen: C.some(all.filter((x) => c?.choice === 'chosen' && c.list.includes(x.id)).map((x) => x.name)) }, lend.off() ?? (c ? null : ''));
      edit.hidden = c?.choice !== 'chosen';
      edit.textContent = open ? DOCS_COPY.done : C.edit;
      edit.setAttribute('aria-expanded', String(open));
      picks.paint(open);
    };
    paints.push(paint, block.paint, notes.paint);
  }

  // ── Cover ── (Q-DX9 A: the same choice as the other rows, of one thing)
  {
    const { card, desc } = row('cover');
    const seg = segment('docs-cover-choice', DOCS_COPY.choiceName(DOCS_ROW_COPY.name.cover), (['none', 'all'] as const).map((v) => [v, DOCS_COPY.coverChoice[v]] as const), null,
      (v) => { saveWith({ cover: v === 'all' }, v === 'all' ? 'new' : undefined); paintAll(); });
    card.append(seg.el);
    paints.push(() => {
      const on = lend.read() ? known().cover : null;
      seg.paint(on === null ? null : on ? 'all' : 'none', lend.off() ?? (on === null ? '' : null));
      say(desc, on === false ? DOCS_COPY.coverNone : DOCS_COPY.desc.cover);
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

  // ── The foot: the one button (#4882, Q-DX2 A) ──
  {
    const foot = hook(h('div', 'p3-review-foot p3-docs-foot'), 'docs-foot');
    const text = h('div', 'p3-docs-foottext');
    const line = hook(h('p', undefined, ''), 'docs-foot-line');
    line.id = 'p3-docs-foot-line';
    line.setAttribute('aria-live', 'polite');
    const more = hook(h('p', 'p3-sub', ''), 'docs-foot-more');
    more.id = 'p3-docs-foot-more';
    text.append(line, more);
    const go = hook(h('button', 'p3-btn p3-btn-primary', DOCS_FOOT_COPY.go), 'docs-update');
    go.type = 'button';
    go.setAttribute('aria-describedby', `${line.id} ${more.id}`);
    go.onclick = () => lend.update.open();
    // One save of the three choices, specs left as the file has them. It writes no sheet: Update file, next, draws them.
    offerGo.onclick = () => {
      const cat = catalog();
      if (!cat || offerGo.disabled) return;
      const was = readSaved(known().styleGuide), next = withSheetChoice(cat, guideRec(), 'all');
      line.tabIndex = -1;
      follow = true;
      line.focus({ preventScroll: true });
      saveWith({ styleGuide: next, usage: { choice: 'all', list: usageOf(known()).list }, panels: true, cover: true }, 'new', changedOf(was, next));
      paintAll();
    };
    const stop = hook(h('button', 'p3-btn p3-btn-page', ''), 'docs-stop');
    stop.type = 'button';
    stop.onclick = () => { if (!lend.update.run()?.stop.disabled) lend.update.stop(); };
    foot.append(text, go, stop);
    root.append(foot);
    cleanups.push(() => foot.remove());
    paints.push(() => {
      const run = lend.update.run(), r = lend.state.read(), f = docsFoot(r?.state ?? null, catalog()?.setUp !== false, lend.update.last()), busy = !run && lend.update.busy();
      const off = run ? null : lend.off();
      say(line, run ? run.what : off ?? (busy ? DOCS_FOOT_COPY.busy : r && !r.state && !f.opens ? DOCS_COPY.stateError : f.text));
      // #6714: on the last item, why Stop is unavailable.
      say(more, run ? run.stop.last ?? '' : off || busy ? '' : [f.waits, lend.update.themeDue() ? DOCS_FOOT_COPY.theme : null].filter(Boolean).join(' '));
      const had = document.activeElement === go || document.activeElement === stop;
      go.hidden = !!run;
      go.disabled = !!off || busy || !(f.runs.length || f.opens);
      stop.hidden = !run;
      // Unavailable, it keeps focus (`aria-disabled`, #6714), as the drawer's Stop does.
      if (run) { stop.textContent = run.stop.label; stop.setAttribute('aria-disabled', String(run.stop.disabled)); }
      if (run?.stop.last) stop.setAttribute('aria-describedby', more.id); else stop.removeAttribute('aria-describedby');
      if (had && document.activeElement !== go && document.activeElement !== stop) (run ? stop : go).focus({ preventScroll: true });
      // The offer's press left focus on the line while the file was read again. Moved elsewhere since, it stays there.
      if (follow && document.activeElement !== line) follow = false;
      if (follow && !go.hidden && !go.disabled) { follow = false; go.focus({ preventScroll: true }); }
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
  lend.sheet.watch(true);
  cleanups.push(() => { lend.state.open(false); lend.sheet.watch(false); });
  lend.guides.ask();
  lend.askLeads();
};
