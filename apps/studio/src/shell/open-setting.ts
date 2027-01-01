/**
 * Find a setting in the settings pane and put the person on it (#5484, Q-CT9 A). It reads the page as it is drawn and presses
 * what a person would: a page's rows stay in the document while their group is closed, each names its token in `data-role`, and
 * the group's own button opens it. So no second list of settings is kept here.
 */

/** The row a control or a token's name stands in. */
const rowOf = (n: HTMLElement): HTMLElement =>
  n.closest<HTMLElement>('.p3-fillrow, .p3-fillrow-wrap, .p3-gedit, .p3-glassrow, [data-variant]:not(button), .p3-titalic, .p3-wtile, .p3-field, .p3-lever') ?? (n.matches('.p3-fill-name') ? n.parentElement! : n);

/** What a press may land on: a control that sets the value. Never one that takes the row away, resets it or adds another, since a
 *  second Enter there would act. */
const CONTROL = ':is(button, select, input):not(:disabled, [aria-disabled="true"], [data-p3="lever-info"], [data-p3$="-remove"], [data-p3$="-reset"], .p3-addrow)';
const shows = (n: Element): boolean => n.getClientRects().length > 0;

/** The row of the setting at `sel`, or null while the page draws none. */
export const settingRow = (pane: HTMLElement, sel: string): HTMLElement | null => { const n = pane.querySelector<HTMLElement>(sel); return n && rowOf(n); };

/** Mark that row, and no other. `null` marks none. */
export const markSetting = (pane: HTMLElement, sel: string | null): void => {
  const row = sel === null ? null : settingRow(pane, sel);
  for (const was of pane.querySelectorAll<HTMLElement>('[data-hit]')) if (was !== row) delete was.dataset.hit;
  if (row) row.dataset.hit = 'true';
};

/** Show the setting at `sel` in `pane`, focus it and mark its row. False when the page has none. `hold` holds what a press here
 *  has just drawn, in a mode whose settings are held, so that focus isn't put on a control about to be disabled. */
export const openSetting = (pane: HTMLElement, sel: string, hold: () => void): boolean => {
  const find = (): HTMLElement | null => pane.querySelector<HTMLElement>(sel);
  const press = (b: HTMLElement | null): void => b?.click();
  if (!find()) return false;
  // Every closed fold it sits in: a section's, or a line over a lever block (a text type's, on Type).
  for (let g = find()!.closest('[data-fold][data-open="false"]'); g; g = find()!.closest('[data-fold][data-open="false"]')) {
    const b = g.querySelector<HTMLElement>('.p3-secfold');
    press(b);
    if (!b || find()!.closest('[data-fold][data-open="false"]') === g) break;
  }
  if (!shows(find()!)) press(pane.querySelector<HTMLElement>('[data-p3="changed-filter-all"]'));   // Changed by you, or Below contrast
  hold();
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
