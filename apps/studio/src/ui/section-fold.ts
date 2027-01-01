/**
 * Closed, counted sections on Surfaces & fills and Interactive (#5484, Q-CT1 A): the few choices a person makes stay
 * open at the top, and every other section is one line that says how many settings it holds, how many were changed and how
 * many are below contrast. Every string here is DRAFT for the owner.
 *
 * NOTHING IS TAKEN OUT OF THE PAGE. A closed section keeps its rows, hidden by its `data-open` (`chrome.css`), so a search, a
 * filter and a way in from another page find them, and open what they find. What is open lasts as long as the session.
 */
import { h, hook, glyph } from '../shell/dom';
import type { Leaf } from './changed';

export const FOLD_COPY = {
  name: (title: string, n: number): string => `${title}, ${n} ${n === 1 ? 'setting' : 'settings'}`,
  below: (n: number): string => `${n} below contrast`,
  all: 'All colors',
  buttons: 'All button and link colors',
} as const;

/** The sections open now, by key. A page's sections are keyed by its own prefix. */
const opened = new Set<string>();
export const openSection = (key: string): void => { opened.add(key); };

const setOpen = (sec: HTMLElement, open: boolean): void => {
  sec.dataset.open = String(open);
  sec.querySelector('.p3-secfold')?.setAttribute('aria-expanded', String(open));
};

/** Make `sec` a fold. `force` opens it whatever was pressed: a filter kept something in it, a picker in it is open, or its
 *  last edit was refused. */
export const foldSection = (sec: HTMLElement, key: string, leaves: readonly Leaf[], force: boolean): void => {
  const head = sec.querySelector<HTMLElement>(':scope > .p3-lsec-head')!, title = head.querySelector('.p3-lsec-title')!;
  const mine = leaves.filter((l) => sec.contains(l.el)), below = mine.filter((l) => l.below).length;
  const name = title.firstChild!.textContent!.trim();
  const b = hook(h('button', 'p3-btn p3-btn-ghost p3-secfold'), 'section-fold');
  b.type = 'button';
  b.id = `${sec.id}-fold`;
  b.dataset.key = key;
  b.setAttribute('aria-controls', sec.id);
  b.setAttribute('aria-label', FOLD_COPY.name(name, mine.length) + (below ? `, ${FOLD_COPY.below(below)}` : ''));
  if (below) { const bad = h('span', 'p3-secfold-bad'); bad.append(glyph('x'), FOLD_COPY.below(below)); b.append(bad); }
  if (mine.length > 1) b.append(h('span', 'p3-secfold-n', String(mine.length)));   // one setting is its own line
  b.append(glyph('chev'));
  b.onclick = () => { const open = sec.dataset.open !== 'true'; if (open) opened.add(key); else opened.delete(key); setOpen(sec, open); };
  let row = title.parentElement!.matches('.p3-lsec-titlerow, .p3-icard-line') ? title.parentElement! : null;
  if (!row) { row = h('div', 'p3-lsec-titlerow'); title.replaceWith(row); row.append(title); }
  row.insertBefore(b, row.querySelector(':scope > .p3-lsec-end'));
  sec.dataset.fold = key;
  sec.dataset.forced = String(force);
  setOpen(sec, force || opened.has(key));
};

/** #5484 (Q-CT1 A, Type): a fold that is one line of its own over a lever block, for a text type's card and for Sizes on
 *  phones. The line is the title, so the block's own legend is drawn only for a screen reader (`chrome.css`). */
export const foldBox = (box: HTMLElement, key: string, title: string, holds: string): void => {
  const b = hook(h('button', 'p3-btn p3-btn-ghost p3-secfold p3-boxfold'), 'box-fold');
  b.type = 'button';
  b.dataset.key = key;
  b.setAttribute('aria-label', holds ? `${title}, ${holds}` : title);
  b.append(h('span', 'p3-boxfold-title', title), h('span', 'p3-secfold-n', holds), glyph('chev'));
  b.onclick = () => { const open = box.dataset.open !== 'true'; if (open) opened.add(key); else opened.delete(key); setOpen(box, open); };
  box.classList.add('p3-foldbox');
  box.dataset.fold = key;
  box.prepend(b);
  setOpen(box, opened.has(key));
};

/** Open what holds a picker or a refused edit, whatever was pressed. Run after a redraw. */
export const forceFolds = (root: HTMLElement): void => {
  for (const box of root.querySelectorAll<HTMLElement>('[data-fold]')) {
    const force = !!box.querySelector('.p3-picker, [data-refused="true"]');
    box.dataset.forced = String(force);
    setOpen(box, force || opened.has(box.dataset.fold!));
  }
};

/** A search shows what it matches: while a query is in, every group it leaves in view is open, and clearing it puts each
 *  back as it was. */
export const searchFolds = (root: HTMLElement, query: string): void => {
  for (const sec of root.querySelectorAll<HTMLElement>('[data-fold]')) {
    setOpen(sec, query ? !sec.hidden : sec.dataset.forced === 'true' || opened.has(sec.dataset.fold!));
  }
};

/** The line over the folds: what they are, and how many settings they hold together. */
export const allHead = (title: string, leaves: readonly Leaf[]): HTMLElement => {
  const head = hook(h('h2', 'p3-lsec-title p3-allhead', title), 'all-colors');
  head.append(' ', h('small', undefined, String(leaves.length)));
  return head;
};
