/**
 * Brand, the levers panel (UI redesign S3; concept v6's Brand page, IA-1, v5 answer 4, T2, Q3).
 *
 * WHAT IT DRAWS, in v6's order, from the page's sections in `shell/pages.ts`: the page intro; Identity, with
 * Brand name and Token namespace side by side at every width (v5 answer 4) and the namespace notes spanning
 * both; Modes, Light always on, a check per
 * mode the brand can turn on or off, and the brands in this file (#4472, `state/file-brands.ts`); Languages, Latin always on and a check for Arabic, whose font
 * follows (`domains/languages.ts`, #5510). Each schema input homed here draws its `lever-*`
 * block exactly once (`lever-name`, `lever-root`, `lever-modes`, `lever-custom-modes`).
 *
 * THE NAMESPACE (T2, F5, Q9). The field holds a draft. A reserved or placeholder namespace (`prism`, `pds3`)
 * warns before export, whether it is the brand's or the draft's. A draft that differs says what a rename
 * breaks and offers Rename namespace, which asks once more in place before it renames every token path.
 * Nothing reaches the brand until that confirm. The name writes per keystroke without a rebuild (#1196).
 *
 * MODES (Q3). High contrast dark follows dark, so turning dark off turns it off too: the confirm says so,
 * lists what each mode drops and gives the new verdict count, and high contrast dark stays off and locked
 * while dark is off. Concept v6 drew that confirm as a dialog; here it is drawn in place, under the modes.
 *
 * HOW IT REPAINTS: by store subscription only (plan §5), as Color › Palettes does. A control writes through
 * `state/brand-input.ts` and calls `rebuild()`; the `brand` topic tells this panel, the preview and the
 * chrome. The panel redraws whole only when its SHAPE changes (a brand added, removed or renamed, a
 * confirm opened or closed); otherwise each control updates in place and a focused field is left alone. It
 * never names a legacy repaint tier and never imports `main.ts` (`test-shell-imports.ts`).
 *
 * SEARCH (Q3) filters this panel in place, by each lever's label, description and key.
 */
import { dropTypedNames, brandState, currentMode, lastError, rebuild, rp, searchQuery, setCurrentMode, setPage, setSearchHits, subscribe, theme } from '../state/store';
import {
  MODE_NAME, MODE_ROWS, ROOT_RE, currentRoot, hcDarkLocked, modesOn, namespaceNote,
  planModeOff, renameNamespace, setModeOff, setModeOn, setName, shownName, takeIdFromName,
} from '../state/brand-input';
import { BRANDS_COPY, BRANDS_IN_FIGMA, addBrandCopy, addedBrands, brandRemovalLines, mainNameTaken, renameBrand, brandNameOf } from '../state/file-brands';
import { inSentence } from '../state/mode-label';
import { baseOf, isDerived, verdictOf } from '../state/verdict';
import { arabic, landOnLanguages, setLandOnLanguages } from '../state/languages-input';
import { languagesRow } from './languages';
import type { PageLends } from '../preview/brand';
import { scrollToStart } from '../preview/follow-edit';
import { afterFrame } from '../ui/next-task';
import { DOMAINS, LANGUAGES_TITLE, type PageData, type Section } from '../shell/pages';
import { glyph, h, hook } from '../shell/dom';
import { addRowButton, checkRow, inlineConfirm, leverBlock, setText, stateLine, textField, type LeverBlock, keepFocus } from '../ui/lever-kit';

const PAGE = DOMAINS.find((d) => d.id === 'brand') as PageData;
const plural = (n: number, one: string): string => `${n} ${n === 1 ? one : `${one}s`}`;

type Drawn = { block: LeverBlock; keys: readonly string[]; sync: () => void };
type Built = { nodes: HTMLElement[]; drawn: Drawn[] };
/** A confirm open in the panel: the namespace rename, a mode turned off, a brand removed, or Arabic turned off. */
type Confirm = { kind: 'rename' } | { kind: 'modeoff'; mode: (typeof MODE_ROWS)[number]['mode'] } | { kind: 'brandremove'; slug: string } | { kind: 'arabicoff' } | null;

/** Mount the Brand levers into `host`. Everything it subscribes to is released through `cleanups`, which
 *  the frame runs when the page goes. */
export const mountBrandLevers = (host: HTMLElement, cleanups: (() => void)[], lend: PageLends): void => {
  const root = hook(h('div', 'p3-levers-body'), 'brand-levers');
  host.replaceChildren(root);
  let drawn: Drawn[] = [];
  let shapeKey = '';
  /** The key the last edit wrote, so an engine refusal marks the lever that caused it. */
  let lastEdited: string | null = null;
  /** The namespace as typed, until it is renamed or the brand's own namespace moves under it. */
  let rootDraft: string | null = null;
  let rootSeen = currentRoot();
  let confirm: Confirm = null;
  /** Why a brand's new name was refused, under its field until the next edit to the list. */
  let nameNote: { slug: string; line: string } | null = null;

  /** A lever whose last edit the engine refused before it reached the brand (a Dark off with a custom mode
   *  still based on dark): the brand is untouched, and the lever says it was refused. */
  let refusedHere: string | null = null;
  const edit = (key: string, write: () => void): void => {
    lastEdited = key;
    refusedHere = null;
    write();
    rebuild();
    // A mode turned off may be the one the preview shows: the preview goes back to the first mode.
    if (!(rp.modes as readonly string[]).includes(currentMode)) setCurrentMode(rp.modes[0]);
  };
  const shape = (): string => JSON.stringify([confirm, nameNote, addedBrands().map((s) => [s, brandNameOf(s)]), !!arabic(), lend.fonts().hostFonts.length > 0]);
  const focusHook = (role: string): HTMLElement | null => root.querySelector<HTMLElement>(`[data-p3="${role}"]`);
  /** Turn a mode off, atomically (`setModeOff`): taken whole, or refused with the brand left as it was. */
  const turnOff = (mode: (typeof MODE_ROWS)[number]['mode']): void => {
    if (setModeOff(mode) === null) { edit('modes', () => {}); return; }
    lastEdited = 'modes';
    refusedHere = 'modes';
    render();
  };

  /** Mark the brand list refused: the engine would not take the change, and nothing moved. */
  const refuseBrands = (): void => { lastEdited = 'customModes'; refusedHere = 'customModes'; render(); };

  // ── Identity: name and namespace side by side, the notes under both ─────────────────────────────
  const identity = (): Built => {
    const nameB = leverBlock('name', { label: 'Brand name', forId: 'p3-brand-name' });
    // Q-AM3 A: a name an added brand shows is refused here too. The field saves as it is typed, so a taken name is not
    // written, and leaving the field on one puts back the name from before this edit, with the line a taken name has.
    let editing: { was: string | undefined } | null = null, refusedFor: unknown = null;
    const refused = hook(h('p', 'p3-sub p3-idrefused'), 'brand-name-refused');
    // Under both fields, in a row of its own: the row aligns its fields at their ends, so a line inside the name's column
    // would lift that field over the namespace's. In the document only while it has something to say.
    const unsay = (): void => { refusedFor = null; refused.remove(); };
    const name = textField('p3-brand-name', 'brand-name', {
      onInput: (v) => {
        lastEdited = 'name';
        editing ??= { was: brandState.name };
        unsay();
        if (!mainNameTaken(v, editing.was)) setName(v);
      },
      onCommit: (v, field) => {
        const was = editing;
        editing = null;
        if (was && mainNameTaken(v, was.was)) {
          setName(was.was ?? '');
          field.value = shownName();
          refused.replaceChildren(stateLine(BRANDS_COPY.taken(inSentence(v.trim()), inSentence(shownName())), 'warn'));
          nameB.el.parentElement!.append(refused);
          refusedFor = brandState;
          edit('name', () => {});
        } else if (takeIdFromName()) edit('name', () => {});
      },
    });
    refused.setAttribute('role', 'alert');
    nameB.ctl.append(name.el);
    const rootB = leverBlock('root', { label: 'Token namespace', forId: 'p3-brand-namespace', desc: 'The start of every token name. Renaming it renames them all.' });
    const ns = textField('p3-brand-namespace', 'brand-namespace', { mono: true, describedBy: 'p3-namespace-note', onInput: (v) => { rootDraft = v; paintNotes(); } });
    rootB.ctl.append(ns.el);
    const row = hook(h('div', 'p3-idrow'), 'identity-row');
    row.append(nameB.el, rootB.el);
    const notes = hook(h('div', 'p3-idnotes'), 'namespace-note');
    notes.id = 'p3-namespace-note';
    notes.setAttribute('aria-live', 'polite');
    let notesSig = '';
    function paintNotes(): void {
      const cur = currentRoot();
      const draft = rootDraft ?? cur;
      const next = draft.trim();
      const n = namespaceNote(draft);
      const renames = next !== cur && ROOT_RE.test(next);
      // Repainted only when what it says changes, so a keystroke that leaves the notes alone costs nothing.
      const sig = JSON.stringify([n, renames && next, cur, confirm?.kind === 'rename']);
      if (sig === notesSig) return;
      notesSig = sig;
      const parts: HTMLElement[] = [];
      const line = stateLine(n.text, n.kind === 'hint' ? 'hint' : 'warn');
      parts.push(hook(line, n.kind === 'warn' ? 'namespace-warning' : n.kind === 'bad' ? 'namespace-invalid' : 'namespace-path'));
      if (renames) {
        parts.push(hook(stateLine(`Renames every token path: ${cur}.color.text.primary becomes ${next}.color.text.primary. Consumers referencing the old names stop resolving.`, 'warn'), 'namespace-renames'));
        if (confirm?.kind === 'rename') {
          parts.push(inlineConfirm('namespace-confirm', {
            title: `Rename namespace to ${next}`,
            body: [`Every token path changes: ${cur}.color.text.primary becomes ${next}.color.text.primary.`,
              'Consumers referencing the old names stop resolving, with no error. The contract version tracks names, so plan the rename with the teams that consume these tokens.'],
            action: 'Rename every token path',
            onConfirm: () => { confirm = null; if (renameNamespace(next)) { rootDraft = null; edit('root', () => {}); } else paintNotes(); },
            onCancel: () => { confirm = null; paintNotes(); },
            back: () => focusHook('brand-namespace'),
          }));
        } else {
          const go = hook(h('button', 'p3-btn p3-btn-page'), 'namespace-rename');
          go.type = 'button';
          go.append(h('span', 'p3-btn-label', 'Rename namespace'));
          go.onclick = () => { confirm = { kind: 'rename' }; paintNotes(); };
          const wrap = h('div', 'p3-idnotes-row');
          wrap.append(go);
          parts.push(wrap);
        }
      } else if (confirm?.kind === 'rename') confirm = null;
      notes.replaceChildren(...parts);
    }
    return {
      nodes: [row, notes],
      drawn: [
        { block: nameB, keys: ['name'], sync: () => { name.set(shownName()); if (refusedFor !== null && refusedFor !== brandState) unsay(); } },
        { block: rootB, keys: ['root'], sync: () => {
          // The brand's namespace moved under the draft (a rename, a brand load): the draft goes.
          if (currentRoot() !== rootSeen) { rootSeen = currentRoot(); if (document.activeElement !== ns.el) rootDraft = null; }
          ns.set(rootDraft ?? currentRoot());
          paintNotes();
        } },
      ],
    };
  };

  // ── Modes: Light always, a check per mode, the dark-off confirm, the custom modes ──────────────────
  const modesRow = (): Built => {
    const b = leverBlock('modes', { label: 'Modes on', group: true });
    const list = h('div', 'p3-checks');
    const light = hook(h('div', 'p3-check p3-check-fixed'), 'mode-on-light');
    const lbox = h('span', 'p3-check-box');
    lbox.setAttribute('aria-hidden', 'true');
    lbox.append(glyph('check'));
    const ltext = h('span', 'p3-check-text');
    ltext.append(h('span', 'p3-check-name', 'Light'), h('span', 'p3-check-note', 'Always generated: it’s the base mode.'));
    light.append(lbox, ltext);
    list.append(light);
    const rows = MODE_ROWS.map((r) => {
      const c = checkRow(`p3-mode-on-${r.mode}`, `mode-on-${r.mode}`, r.name, (on) => {
        if (on) { edit('modes', () => setModeOn(r.mode)); return; }
        if (planModeOff(r.mode).confirm) { confirm = { kind: 'modeoff', mode: r.mode }; render(); return; }
        turnOff(r.mode);
      });
      list.append(c.el);
      return { r, c };
    });
    b.ctl.append(list);
    if (confirm?.kind === 'modeoff') b.ctl.append(modeOffConfirm(confirm.mode));

    const main = shownName();
    const cb = leverBlock('customModes', { label: BRANDS_COPY.label, group: true });
    const cl = h('div', 'p3-list');
    const syncs: (() => void)[] = [];
    // The main brand is named above, in Identity, and never removed: every other brand stands on it.
    const mainRow = hook(h('div', 'p3-brandrow'), 'file-brand-main');
    const mainName = h('span', 'p3-brandrow-name');
    mainRow.append(mainName, h('span', 'p3-sub', BRANDS_COPY.main));
    cl.append(mainRow);
    syncs.push(() => setText(mainName, shownName()));
    const addHint = h('span', 'p3-sub');
    syncs.push(() => setText(addHint, BRANDS_COPY.addHint(shownName())));
    addedBrands().forEach((slug, i) => {
      const name = brandNameOf(slug);
      const row = hook(h('div', 'p3-brandrow'), 'file-brand');
      const line = h('div', 'p3-list-row');
      const noteId = `p3-file-brand-note-${i}`;
      const nm = textField(`p3-file-brand-${i}`, 'file-brand-name', { label: BRANDS_COPY.nameOf(name), describedBy: noteId, onCommit: (v, f) => rename(slug, v, f) });
      const rm = hook(h('button', 'p3-btn p3-btn-page'), 'file-brand-remove');
      rm.type = 'button';
      rm.setAttribute('aria-label', `${BRANDS_COPY.remove} ${name}`);
      rm.append(h('span', 'p3-btn-label', BRANDS_COPY.remove));
      rm.onclick = () => { confirm = { kind: 'brandremove', slug }; render(); };
      line.append(nm.el, rm);
      const note = nameNote?.slug === slug ? stateLine(nameNote.line, 'warn') : h('span', 'p3-sub', BRANDS_COPY.slug(slug));
      note.id = noteId;
      if (nameNote?.slug === slug) note.setAttribute('role', 'alert');
      row.append(line, hook(note, 'file-brand-note'));
      if (confirm?.kind === 'brandremove' && confirm.slug === slug) row.append(brandRemoveConfirm(slug, inSentence(name)));
      cl.append(row);
      syncs.push(() => nm.set(name));
    });
    const addRow = h('div', 'p3-cmadd');
    // The full-width dashed add row every growing list ends on (the owner's QA-R1).
    const add = addRowButton('file-brand-add', BRANDS_COPY.add, () => {
      nameNote = null;
      dropTypedNames();
      const slug = addBrandCopy(main);
      if (slug === null) { refuseBrands(); return; }
      edit('customModes', () => {});
      const names = root.querySelectorAll<HTMLInputElement>('[data-p3="file-brand-name"]');
      const field = names[names.length - 1];
      field?.focus();
      field?.select();
    });
    addRow.append(add, addHint);
    cl.append(addRow);
    cb.ctl.append(cl);

    return {
      nodes: [b.el, cb.el],
      drawn: [
        { block: b, keys: ['modes'], sync: () => {
          const on = modesOn();
          for (const { r, c } of rows) {
            const locked = r.mode === 'hc-dark' && hcDarkLocked();
            c.set(on.includes(r.mode) && !locked, locked ? 'Off while dark is off: it follows dark.' : r.note, locked);
          }
        } },
        { block: cb, keys: ['customModes'], sync: () => syncs.forEach((f) => f()) },
      ],
    };
  };

  /** Q3's confirm: what turning a mode off takes with it, what it drops, and what the verdict becomes. */
  const modeOffConfirm = (mode: (typeof MODE_ROWS)[number]['mode']): HTMLElement => {
    const plan = planModeOff(mode);
    const v = verdictOf(theme, rp.modes);
    // An added brand's high contrast goes with the file's (#4472), so its pairs leave the check too.
    const pairs = v.per.reduce((n, p) => n + ((plan.off as readonly string[]).includes(isDerived(p.mode) ? baseOf(p.mode) : p.mode) ? p.n : 0), 0);
    const body: (string | HTMLElement)[] = [];
    if (plan.off.length > 1) body.push(`High contrast dark follows dark, so it turns off too. The two modes’ ${plural(pairs, 'pair')} leave the contrast check (${v.total} becomes ${v.total - pairs}).`);
    if (plan.drops.length) {
      const ul = hook(h('ul', 'p3-confirm-list'), 'mode-off-drops');
      for (const d of plan.drops) ul.append(h('li', undefined, d));
      body.push(ul);
    } else body.push(plan.off.length > 1 ? 'No overrides are set in either mode.' : 'No overrides are set in this mode.');
    // An added brand's own mode doesn't stop the change (#1946): it carries its own per-mode input, so the confirm has
    // nothing to say about it.
    body.push(`Turning ${MODE_NAME[mode]} on again starts from Automatic.`);
    return inlineConfirm('mode-off-confirm', {
      // Every item the list names counts: role overrides, per-mode settings, anchors and surfaces.
      title: `Turn off ${MODE_NAME[mode]}${plan.off.length > 1 ? ' and high contrast dark' : ''}${plan.drops.length ? `: drops ${plural(plan.drops.length, 'setting')}` : ''}`,
      body,
      action: plan.off.length > 1 ? 'Turn off both modes' : `Turn off ${MODE_NAME[mode]}`,
      onConfirm: () => { confirm = null; turnOff(mode); },
      onCancel: () => { confirm = null; render(); },
      back: () => focusHook(`mode-on-${mode}`),
    });
  };

  /** Rename a brand from its field. A refused name says why under the field, which shows the name it keeps. A brand in view
   *  stays in view: its mode has a new name, so the preview follows it by appearance. */
  const rename = (slug: string, typed: string, field: HTMLInputElement): void => {
    const was = theme.customModes?.find((c) => c.name === currentMode);
    const named = brandNameOf(slug);
    const r = renameBrand(slug, typed, shownName());
    field.value = brandNameOf(r.slug);
    const had = nameNote;
    nameNote = r.line ? { slug: r.slug, line: r.line } : null;
    if (r.slug === slug && brandNameOf(slug) === named) { if (had || nameNote) render(); return; }
    lastEdited = 'customModes';
    refusedHere = null;
    rebuild();
    const now = was?.brand === slug ? theme.customModes?.find((c) => c.brand === r.slug && c.base === was.base)?.name : undefined;
    if (now) setCurrentMode(now); else if (!(rp.modes as readonly string[]).includes(currentMode)) setCurrentMode(rp.modes[0]);
  };

  /** Q-AM1 A: Remove takes the whole brand, so it always asks: what goes, how to get it back, and, for a brand the
   *  Figma file holds, that the file is untouched until Update file. */
  const brandRemoveConfirm = (slug: string, name: string): HTMLElement => {
    const ul = h('ul', 'p3-confirm-list');
    for (const l of brandRemovalLines(slug)) ul.append(h('li', undefined, l));
    let gone = false;
    return inlineConfirm('file-brand-confirm', {
      title: BRANDS_COPY.removeTitle(name),
      body: [ul, BRANDS_COPY.back(name), ...(PRISM3_HOST === 'figma' && lend.fileHolds(slug) ? [BRANDS_IN_FIGMA.inFile(name)] : [])],
      action: `${BRANDS_COPY.remove} ${name}`,
      onConfirm: () => {
        confirm = null;
        nameNote = null;
        lastEdited = 'customModes';
        refusedHere = null;
        gone = lend.removeBrand(slug, name);
        if (!gone) { refuseBrands(); return; }
        if (!(rp.modes as readonly string[]).includes(currentMode)) setCurrentMode(rp.modes[0]);
      },
      onCancel: () => { confirm = null; render(); },
      back: () => (gone ? focusHook('file-brand-add') : root.querySelectorAll<HTMLElement>('[data-p3="file-brand-remove"]')[addedBrands().indexOf(slug)] ?? null),
    });
  };

  // ── Languages (#5510): `domains/languages.ts` draws them ──────────────────────────────────────────
  const languages = (): Built => languagesRow({
    fonts: lend.fonts,
    sets: lend.sets,
    notes: () => theme.notes,
    commit: (key, write) => {
      if (write() === null) { edit(key, () => {}); return; }
      lastEdited = key;
      refusedHere = key;
      render();
    },
    asking: confirm?.kind === 'arabicoff',
    ask: (open) => { confirm = open ? { kind: 'arabicoff' } : null; render(); },
    back: () => focusHook('language-arabic'),
  });

  const ROWS: Record<string, () => Built> = { identity, modes: modesRow, languages };

  // ── the page ──────────────────────────────────────────────────────────────────────────────────
  const section = (s: Section, i: number): { el: HTMLElement; drawn: Drawn[] } => {
    const el = hook(h('section', 'p3-lsec'), 'lever-section');
    el.id = `p3-lsec-brand-${i}`;
    const head = h('div', 'p3-lsec-head');
    const title = h('h2', 'p3-lsec-title', s.title);
    title.id = `${el.id}-t`;
    // No name, so not a landmark: only Inspect and Activity carry landmark names (Q197, #2487).
    head.append(title);
    if (s.desc) head.append(h('p', 'p3-lsec-desc', s.desc));
    el.append(head);
    const out: Drawn[] = [];
    for (const r of s.rows) {
      const x = ROWS[r.ctl]?.();
      if (!x) continue;
      el.append(...x.nodes);
      out.push(...x.drawn);
    }
    return { el, drawn: out };
  };

  function render(): void {
    // What had focus, found again after the redraw (`keepFocus`, #2487 B5).
    const { key: focusKey, again } = keepFocus(root);
    shapeKey = shape();
    drawn = [];
    const parts: HTMLElement[] = [h('p', 'p3-intro', PAGE.intro)];
    PAGE.sections.forEach((s, i) => { const x = section(s, i); parts.push(x.el); drawn.push(...x.drawn); });
    // The way on to the next tab, as concept v6 ends the page: Color opens on Palettes.
    const next = hook(h('button', 'p3-btn p3-btn-page p3-next'), 'brand-continue');
    next.type = 'button';
    next.append(h('span', 'p3-btn-label', 'Continue to Color › Palettes'), glyph('chevr'));
    next.onclick = () => setPage('palettes');
    const nextRow = h('div', 'p3-nextrow');
    nextRow.append(next);
    parts.push(nextRow);
    root.replaceChildren(...parts);
    sync();
    filter();
    if (focusKey && !root.querySelector('.p3-confirm')) again()?.focus({ preventScroll: true });
    // Arrived from Type's line to Languages, the last section: open on it, a frame later, once the pane holds the page.
    // On the task after that frame, as Interactive's disabled colors land: no frame callback scrolls (#4465).
    if (landOnLanguages) {
      setLandOnLanguages(false);
      afterFrame(() => {
        const title = root.querySelector<HTMLElement>(`#p3-lsec-brand-${PAGE.sections.findIndex((s) => s.title === LANGUAGES_TITLE)}-t`);
        if (!title) return;
        title.tabIndex = -1;
        scrollToStart(title.closest('.p3-lsec')!);
        title.focus({ preventScroll: true });
      });
    }
  }

  const sync = (): void => {
    for (const d of drawn) {
      d.sync();
      d.block.setRefused((!!lastError && !!lastEdited && d.keys.includes(lastEdited)) || (!!refusedHere && d.keys.includes(refusedHere)));
    }
  };

  /** Search (Q3): hide what does not match, report the count. */
  const filter = (): void => {
    const q = searchQuery.trim().toLowerCase();
    for (const d of drawn) d.block.el.hidden = !!q && !d.block.said.includes(q);
    for (const s of root.querySelectorAll<HTMLElement>('.p3-lsec')) s.hidden = !!q && !s.querySelector('.p3-lever:not([hidden])');
    for (const n of root.querySelectorAll<HTMLElement>('.p3-intro, .p3-idnotes, .p3-nextrow')) n.hidden = !!q;
    setSearchHits(q ? drawn.filter((d) => !d.block.el.hidden).length : null);
  };

  cleanups.push(subscribe('brand', () => { if (shape() !== shapeKey) render(); else sync(); }));
  // The file's sets and its queue, which the right-to-left components' rows read (#5510).
  cleanups.push(subscribe('host', sync), subscribe('host:components', sync));
  // The host's font list decides whether the Arabic font is here, and whether its field lists fonts.
  cleanups.push(subscribe('fonts', () => { if (shape() !== shapeKey) render(); else sync(); }));
  // The brand list names the main brand, whose name is typed above without a rebuild (#1196).
  cleanups.push(subscribe('identity', sync));
  cleanups.push(subscribe('search', filter));
  // Leaving the page clears its count, so the next page's search starts from its own.
  cleanups.push(() => { if (searchQuery.trim()) setSearchHits(null); });
  render();
};
