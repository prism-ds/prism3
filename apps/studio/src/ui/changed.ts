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
import { brandState, currentMode, getPath } from '../state/store';
import { isDerived } from '../state/verdict';
import { stepOfPath } from '../state/fills-input';
import { chipChoice, subLine } from './lever-kit';

const capWord = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export const AUTOMATIC = 'Automatic';
/** DRAFT (#5484), was "Return to Auto": the picker's button, and Italic styles' under its choices. */
export const RESET_AUTOMATIC = 'Reset to automatic';
export const changedCount = (n: number): string => `${n} changed`;
export type Leaf = { readonly el: HTMLElement; readonly changed?: boolean; readonly below?: boolean;
  /** Its picker is open, so it stays while it is worked on, whatever the filter. */
  readonly open?: boolean;
  /** Takes a changed lever with no rows of its own back (#5484, Q-CT25 A). `resetUnder` is the part of the lever the
   *  button sits under, where that isn't the lever's end. */
  readonly reset?: () => void; readonly resetUnder?: Element | null };
export type Show = 'all' | 'changed' | 'below';

/** A shade by its plain name: "Primary 650", "White". */
export const shadeName = (s: { palette: string; step: string } | null | undefined): string =>
  !s ? '' : !s.palette || s.step === 'white' || s.step === 'black' ? capWord(s.step) : `${capWord(s.palette)} ${s.step}`;

/** The shade a resolved role is, by the palette and step ITS OWN path names (a fixed primitive has no step: "White",
 *  "Transparent"), with its opacity when it is see-through. */
export const resolvedShade = (r: { path?: string; alpha?: number } | undefined): string => {
  const wash = r?.alpha !== undefined && r.alpha > 0 && r.alpha < 1;
  return shadeName(stepOfPath(r?.path) ?? { palette: '', step: r?.path?.split('.').pop() ?? '' }) + (wash ? ` · ${Math.round(r.alpha! * 100)}%` : '');
};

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

/** Said where a changed setting's dot is not seen. */
export const CHANGED_SAID = 'changed by you';

/** Say a lever's change to a screen reader as a description, so its name and its legend read as before. The group takes
 *  it, or a lever that is no group gives it to its first control. */
const describeChanged = (lever: HTMLElement): void => {
  const on = lever instanceof HTMLFieldSetElement ? lever : lever.querySelector<HTMLElement>('select, input, button:not(.p3-info), [role="radiogroup"], [role="group"]') ?? lever;
  const by = on.getAttribute('aria-describedby');
  if (!by) { on.setAttribute('aria-description', CHANGED_SAID); return; }
  // A control that already points at a line of its own keeps it, and takes this one too.
  const said = h('span', undefined, CHANGED_SAID);
  said.id = `${lever.id}-changed`;
  said.hidden = true;
  lever.append(said);
  on.setAttribute('aria-describedby', `${by} ${said.id}`);
};

/** "Reset to automatic" under a changed lever (#5484, Q-CT25 A), named by the lever. A mode that is read only offers
 *  none. A Reset that asks first leaves focus to its confirm; otherwise focus goes to what the lever now has picked,
 *  since the button is gone. */
const addReset = (lever: HTMLElement, name: string, reset: () => void, under?: Element | null): void => {
  if (isDerived(currentMode)) return;
  const b = hook(h('button', 'p3-btn p3-btn-page p3-lever-reset'), 'lever-reset');
  b.type = 'button';
  b.append(h('span', 'p3-btn-label', RESET_AUTOMATIC));
  b.setAttribute('aria-label', `${name}: ${RESET_AUTOMATIC}`);
  const id = `#${CSS.escape(lever.id)}`;
  b.onclick = () => {
    reset();
    if (document.querySelector(`${id} [data-p3$="-confirm"]`)) return;
    const at = [`[aria-pressed="true"]`, `[aria-checked="true"]`, 'select', '[role="switch"]', 'input', 'button:not(.p3-info)'];
    at.map((s) => document.querySelector<HTMLElement>(`${id} ${s}`)).find(Boolean)?.focus({ preventScroll: true });
  };
  if (under) under.after(b); else lever.append(b);
};

/** A changed lever with no rows of its own takes the rows' dot beside its name (`chrome.css`), so every setting a count
 *  counts is marked. Where the section's title is the lever's name (`promoteLever` hides the lever's own head), the
 *  title takes it. A row draws its own mark. */
export const markLevers = (leaves: readonly Leaf[]): void => {
  for (const l of leaves) {
    if (!l.changed || !l.el.matches('.p3-lever')) continue;
    l.el.dataset.changed = 'true';
    const head = l.el.querySelector<HTMLElement>(':scope > .p3-lever-head');
    const name = head?.hidden ? l.el.closest('.p3-lsec')?.querySelector<HTMLElement>('.p3-lsec-title') : head?.querySelector<HTMLElement>(':scope > .p3-lever-name');
    if (name) {
      name.dataset.changed = 'true';
      describeChanged(l.el);
    }
    if (l.reset) addReset(l.el, name?.textContent ?? '', l.reset, l.resetUnder);
  }
};

/** What to find again after a redraw so a filter doesn't hide what has focus: the focused row's picker, or the focused
 *  lever. Null when focus is in neither. */
export const focusAnchor = (root: HTMLElement, had: Element | null): string | null => {
  if (!had || !root.contains(had)) return null;
  const id = had.closest('.p3-fillrow-wrap')?.querySelector('.p3-pick[id]')?.id ?? had.closest('.p3-lever[id]')?.id;
  return id ? `#${CSS.escape(id)}` : null;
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

/** Hide every leaf the filter leaves out, then each box and sub-heading with none left in it. A leaf that is open, or
 *  holds `held` (what has focus, or is about to get it back), stays. What it hides it marks, and it unhides that first, so
 *  a search, which passes `all`, looks through every row. */
export const applyShow = (root: HTMLElement, leaves: readonly Leaf[], show: Show, boxes: string, held: Element | null): void => {
  for (const n of root.querySelectorAll<HTMLElement>('[data-filtered]')) { n.hidden = false; delete n.dataset.filtered; }
  if (show === 'all') return;
  const kept = leaves.filter((l) => l[show] || l.open || (!!held && l.el.contains(held))).map((l) => l.el);
  const set = (n: HTMLElement, out: boolean): void => { if (out) { n.hidden = true; n.dataset.filtered = 'true'; } };
  // "Nothing here is changed" is untrue beside a row still shown.
  const none = root.querySelector<HTMLElement>('[data-p3="changed-none"]');
  if (none) none.hidden = kept.length > 0;
  for (const l of leaves) set(l.el, !kept.includes(l.el));
  const holds = (n: Element): boolean => kept.some((k) => n.contains(k) || k.contains(n));
  for (const b of root.querySelectorAll<HTMLElement>(boxes)) set(b, !holds(b));
  for (const s of root.querySelectorAll<HTMLElement>('.p3-rows-sub')) {
    let any = false;
    for (let x = s.nextElementSibling; x && !x.classList.contains('p3-rows-sub'); x = x.nextElementSibling) any ||= holds(x);
    set(s, !any);
  }
};
