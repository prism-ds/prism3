/**
 * DOCS IN A FILE THAT ONLY USES THE LIBRARY (#4882, build brief PR 11; Q-DX11 A, owner decision 2026-12-23): Specs' part for the
 * component selected in Figma, and nothing else (#7131). Style guides, usage and the cover belong to the library's own file. It stands on
 * the library home (`home.ts`), where such a file opens.
 *
 * ONE PLACED COPY IS ENOUGH: the sheet reads the whole published set through it, and imports nothing. So there is no list to choose
 * from here, and no Update file: a sheet is drawn, and drawn again, from the selection.
 *
 * New strings are DRAFT until the owner has read them on the built page.
 */
import { subscribe } from '../state/store';
import { DOCS_ROW_COPY } from '../state/docs-page';
import { DOCS_COPY, type DocumentationLend } from './documentation';
import { h, hook } from './dom';
import { fitSpecs, notesLine, pickedBlock } from './selection-sheet';

export const LIBRARY_DOCS_COPY = {
  line: 'Style guides, usage and the cover are drawn in the library’s own file.',
  rest: 'Style guides, usage and the full set of specs are drawn in the library’s own file.',
} as const;

/** Mount the section into `root`. Its subscriptions, and the watch on the selection, go into `cleanups`. */
export const mountLibraryDocs = (root: HTMLElement, lend: DocumentationLend, cleanups: (() => void)[]): void => {
  const el = hook(h('section', 'p3-home-docs'), 'library-docs'), title = h('h2', 'p3-lsec-title', DOCS_COPY.heading);
  title.id = 'p3-library-docs-h';
  el.setAttribute('aria-labelledby', title.id);
  /** The switch's last press, until the file answers it. */
  let asked: boolean | null = null;
  const leaveOut = (): boolean => asked ?? !!lend.read()?.sheetLeaveOut;
  const card = hook(h('section', 'p3-docs-card p3-specs'), 'library-docs-specs'), name = h('h3', 'p3-lsec-title', DOCS_ROW_COPY.name.specs);
  name.id = 'p3-library-specs-h';
  card.setAttribute('aria-labelledby', name.id);
  // The second part alone: this file has no list, and no Update file.
  const block = pickedBlock(lend.sheet, () => ({ choice: null, row: null, using: true }), lend.canvas);
  const notes = notesLine(leaveOut, () => (lend.read() ? lend.off() : ''), (v) => {
    asked = v;
    lend.save({ panels: lend.read()?.panels ?? false, cover: null, styleGuide: null, sheetLeaveOut: v });
    paint();
  });
  const err = hook(h('p', 'p3-sub p3-sg-error', ''), 'library-docs-error');
  err.setAttribute('role', 'alert');
  card.append(name, h('p', 'p3-sub p3-lsec-desc', `${DOCS_COPY.desc.specs} ${LIBRARY_DOCS_COPY.rest}`), block.el, notes.el, err);
  el.append(title, h('p', 'p3-home-meta', LIBRARY_DOCS_COPY.line), card);
  root.append(el, block.layer);
  const paint = (): void => {
    block.paint();
    notes.paint();
    const failed = lend.read()?.error ? DOCS_COPY.saveError : '';
    if (err.textContent !== failed) err.textContent = failed;
    err.hidden = !failed;
  };
  cleanups.push(fitSpecs(card), subscribe('host:docs', () => { asked = null; paint(); }), subscribe('host', paint), subscribe('host:run', paint), () => { lend.sheet.watch(false); block.layer.remove(); el.remove(); });
  paint();
  lend.sheet.watch(true);
};
