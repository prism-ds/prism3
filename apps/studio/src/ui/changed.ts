/**
 * What a person changed on Surfaces & fills and Interactive (#5484, Q-CT4 A): a dot and the shade's name on a row set by
 * hand, where the others read "Automatic"; a count on its section; and the two filters, "Changed by you" and "Below
 * contrast". Every string here is DRAFT for the owner.
 *
 * A LEAF is anything a filter can keep or hide: a row, or a lever with no rows of its own. It says whether it is changed
 * and whether it is below its contrast floor. Read in the previewed mode, as the rows are.
 */
import { h, hook } from '../shell/dom';
import { leverManifest } from '@prism3/engine';
import { brandState, getPath } from '../state/store';
import { chipChoice, subLine } from './lever-kit';

const capWord = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export const AUTOMATIC = 'Automatic';
export const changedCount = (n: number): string => `${n} changed`;
export type Leaf = { readonly el: HTMLElement; readonly changed?: boolean; readonly below?: boolean;
  /** Its picker is open, so it stays while it is worked on, whatever the filter. */
  readonly open?: boolean };
export type Show = 'all' | 'changed' | 'below';

/** A shade by its plain name: "Primary 650", "White". */
export const shadeName = (s: { palette: string; step: string } | null | undefined): string =>
  !s ? '' : !s.palette || s.step === 'white' || s.step === 'black' ? capWord(s.step) : `${capWord(s.palette)} ${s.step}`;

/** The value a row's button says. Automatic keeps its shade in the button's tooltip and spoken name; the picker shows it. `note` is
 *  what the row must still say while automatic: the row it follows (#5428). */
export const rowValue = (changed: boolean, shade: string, note = ''): { text: string; full: string } =>
  changed ? { text: shade, full: `${shade}, changed by you` }
    : { text: [AUTOMATIC, note].filter(Boolean).join(', '), full: [AUTOMATIC, shade, note].filter(Boolean).join(', ') };

/** Whether the brand holds a value of its own for lever `key`, other than the one it has unset. */
export const leverChanged = (key: string): boolean => {
  const v = getPath(brandState, key);
  return v !== undefined && JSON.stringify(v) !== JSON.stringify(leverManifest.find((l) => l.key === key)?.default);
};

/** A section's count, beside its title and not in it, so the section keeps its name; nothing while nothing in it is changed. */
export const drawCount = (title: Element | null, n: number): void => {
  if (!title || !n) return;
  const count = hook(h('span', 'p3-changed-n', changedCount(n)), 'changed-count');
  if (title.parentElement?.matches('.p3-lsec-titlerow, .p3-icard-line')) { (title.nextElementSibling?.matches('.p3-info') ? title.nextElementSibling : title).after(count); return; }
  const row = h('div', 'p3-lsec-titlerow');
  title.replaceWith(row);
  row.append(title, count);
};

/** The filters, and what to say when one keeps nothing. */
export const filterBar = (leaves: readonly Leaf[], show: Show, mode: string, onShow: (s: Show) => void): HTMLElement => {
  const box = hook(h('div', 'p3-filters'), 'changed-filters');
  const n = (k: 'changed' | 'below'): number => leaves.filter((l) => l[k]).length;
  const c = chipChoice('Show', 'changed-filter', [{ v: 'all', l: 'All' }, { v: 'changed', l: `Changed by you · ${n('changed')}` }, { v: 'below', l: `Below contrast · ${n('below')}` }], onShow);
  c.set(show);
  c.el.classList.remove('p3-chips-one');   // three short filters wrap, as the drawing has them, rather than stack
  box.append(c.el);
  if (show !== 'all' && !n(show)) box.append(hook(subLine(show === 'changed' ? `Nothing here is changed in ${mode}. Every color is set for you.` : `Every color here has enough contrast in ${mode}.`), 'changed-none'));
  return box;
};

/** Hide every leaf the filter leaves out, then each box and sub-heading with none left in it. */
export const applyShow = (root: HTMLElement, leaves: readonly Leaf[], show: Show, boxes: string): void => {
  if (show === 'all') return;
  const kept = leaves.filter((l) => l[show] || l.open).map((l) => l.el);
  for (const l of leaves) l.el.hidden = !kept.includes(l.el);
  const holds = (n: Element): boolean => kept.some((k) => n.contains(k) || k.contains(n));
  for (const b of root.querySelectorAll<HTMLElement>(boxes)) b.hidden = !holds(b);
  for (const s of root.querySelectorAll<HTMLElement>('.p3-rows-sub')) {
    let any = false;
    for (let x = s.nextElementSibling; x && !x.classList.contains('p3-rows-sub'); x = x.nextElementSibling) any ||= holds(x);
    s.hidden = !any;
  }
};
