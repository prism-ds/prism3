/**
 * DOCS IN A FILE THAT ONLY USES THE LIBRARY (#4882, build brief PR 11; Q-DX11 A, owner decision 2026-12-23): Specs and the strip
 * for the selected component, and nothing else. Style guides, usage and the cover belong to the library's own file. It stands on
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
import { selectionStrip, sheetResult, unwrittenSwitch } from './selection-sheet';

export const LIBRARY_DOCS_COPY = {
  line: 'Style guides, usage and the cover are drawn in the library’s own file.',
  /** With nothing selected. */
  how: 'Select a component in Figma, or a copy of one placed from a library, and draw its specs on this page.',
  drawn: (n: number): string => `${n} component${n === 1 ? '' : 's'} drawn on this page.`,
  /** The status approved on #4365, in a sentence. */
  cantTell: 'Can’t tell from this file whether a library component matches its definition.',
} as const;

/** Mount the section into `root`. Its subscriptions, and the watch on the selection, go into `cleanups`. */
export const mountLibraryDocs = (root: HTMLElement, lend: DocumentationLend, cleanups: (() => void)[]): void => {
  const el = hook(h('section', 'p3-home-docs'), 'library-docs'), title = h('h2', 'p3-lsec-title', DOCS_COPY.heading);
  title.id = 'p3-library-docs-h';
  el.setAttribute('aria-labelledby', title.id);
  /** The switch's last press, until the file answers it. */
  let asked: boolean | null = null;
  const leaveOut = (): boolean => asked ?? !!lend.read()?.sheetLeaveOut;
  const card = hook(h('section', 'p3-docs-card'), 'library-docs-specs'), name = h('h3', 'p3-lsec-title', DOCS_ROW_COPY.name.specs);
  name.id = 'p3-library-specs-h';
  card.setAttribute('aria-labelledby', name.id);
  const state = hook(h('p', 'p3-sub', ''), 'library-docs-state'), result = sheetResult(lend.sheet);
  const gaps = unwrittenSwitch(leaveOut, () => (lend.read() ? lend.off() : ''), (v) => {
    asked = v;
    lend.save({ panels: lend.read()?.panels ?? false, cover: null, styleGuide: null, sheetLeaveOut: v });
    paint();
  });
  const err = hook(h('p', 'p3-sub p3-sg-error', ''), 'library-docs-error');
  err.setAttribute('role', 'alert');
  card.append(name, state, gaps.el, gaps.desc, err);
  const strip = selectionStrip(lend.sheet, leaveOut, () => (result.el.hidden ? title : result.el));
  el.append(title, h('p', 'p3-home-meta', LIBRARY_DOCS_COPY.line), strip.el, result.el, card);
  root.append(el);
  const paint = (): void => {
    result.paint();
    strip.paint();
    gaps.paint();
    const n = lend.sheet.pick()?.sheets ?? 0;
    const said = [n ? `${LIBRARY_DOCS_COPY.drawn(n)} ${LIBRARY_DOCS_COPY.cantTell}` : '', strip.el.hidden ? LIBRARY_DOCS_COPY.how : ''].filter(Boolean).join(' ') || DOCS_ROW_COPY.notDrawn;
    if (state.textContent !== said) state.textContent = said;
    const failed = lend.read()?.error ? DOCS_COPY.saveError : '';
    if (err.textContent !== failed) err.textContent = failed;
    err.hidden = !failed;
  };
  cleanups.push(subscribe('host:docs', () => { asked = null; paint(); }), subscribe('host', paint), subscribe('host:run', paint), () => { lend.sheet.watch(false); el.remove(); });
  paint();
  lend.sheet.watch(true);
};
