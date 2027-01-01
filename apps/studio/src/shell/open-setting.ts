/**
 * Find a setting in the settings pane and put the person on it (#5484, Q-CT9 A). It reads the page as it is drawn and presses
 * what a person would: a page's rows stay in the document while their group is closed, each names its token in `data-role`, and
 * the group's own button opens it. So no second list of settings is kept here.
 */
import { setSearch, searchQuery } from '../state/store';

/** The row a control or a token's name stands in. */
const rowOf = (n: HTMLElement): HTMLElement =>
  n.closest<HTMLElement>('.p3-fillrow, .p3-fillrow-wrap, .p3-gedit, .p3-glassrow, [data-variant]:not(button), .p3-titalic, .p3-tweight, .p3-field, .p3-lever') ?? (n.matches('.p3-fill-name') ? n.parentElement! : n);

const CONTROL = ':is(button, select, input):not(:disabled):not([data-p3="lever-info"]):not([aria-disabled="true"])';
const shows = (n: Element): boolean => n.getClientRects().length > 0;

/** The row of the setting at `sel`, or null while the page draws none. */
export const settingRow = (pane: HTMLElement, sel: string): HTMLElement | null => { const n = pane.querySelector<HTMLElement>(sel); return n && rowOf(n); };

/** Mark that row, and no other. `null` marks none. */
export const markSetting = (pane: HTMLElement, sel: string | null): void => {
  const row = sel === null ? null : settingRow(pane, sel);
  for (const was of pane.querySelectorAll<HTMLElement>('[data-hit]')) if (was !== row) delete was.dataset.hit;
  if (row) row.dataset.hit = 'true';
};

/** Show the setting at `sel` in `pane`, focus it and mark its row. False when the page has none. */
export const openSetting = (pane: HTMLElement, sel: string): boolean => {
  if (searchQuery.trim()) setSearch('');   // a search hides what it doesn't match
  const find = (): HTMLElement | null => pane.querySelector<HTMLElement>(sel);
  const press = (b: HTMLElement | null): void => b?.click();
  if (!find()) press(pane.querySelector<HTMLElement>('[data-p3="type-advanced"][aria-checked="false"]'));
  if (!find()) return false;
  for (let g = find()!.closest('.p3-lsec[data-open="false"]'); g; g = find()!.closest('.p3-lsec[data-open="false"]')) {
    const b = g.querySelector<HTMLElement>('.p3-secfold');
    press(b);
    if (!b || find()!.closest('.p3-lsec[data-open="false"]') === g) break;
  }
  if (!shows(find()!)) press(pane.querySelector<HTMLElement>('[data-p3="changed-filter-all"]'));   // Changed by you, or Below contrast
  const n = find()!, row = rowOf(n);
  markSetting(pane, sel);
  const to = n.matches(CONTROL) ? n : [...row.querySelectorAll<HTMLElement>(CONTROL)].find(shows) ?? row;
  if (to === row && !row.hasAttribute('tabindex')) row.tabIndex = -1;   // a value the engine sets, or one held in this mode: there is no control to land on
  to.focus({ preventScroll: true });
  showHit(pane);
  return true;
};

/** Bring the marked row to the middle of `pane`, or its focused control where the row is taller than the pane. */
export const showHit = (pane: HTMLElement): void => {
  const row = pane.querySelector<HTMLElement>('[data-hit]'), at = document.activeElement;
  (row && at && row.contains(at) && row.offsetHeight > pane.clientHeight / 2 ? at : row)?.scrollIntoView({ block: 'center', behavior: 'instant' });
};
