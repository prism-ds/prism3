/**
 * ONE CHOICE OF A FEW, EACH A WHOLE SENTENCE ON A LINE OF ITS OWN (#7131): what each means is in its words, so no line has to explain the one
 * that is chosen. Docs › Specs uses it; it knows nothing of specs, so the page's other rows can take it (#7192).
 *
 * A radio group: one Tab stop, and the arrow keys move and pick, as `segment`'s do. `end`: a control that belongs to one line, at its end.
 */
import { h, hook } from './dom';

export type ChoiceList<T extends string> = { readonly el: HTMLElement; readonly paint: (cur: T | null, words: Readonly<Record<T, string>>, off: string | null) => void };
export const choiceList = <T extends string>(role: string, label: string, values: readonly T[], set: (v: T) => void, end: { readonly at: T; readonly el: HTMLElement } | null = null): ChoiceList<T> => {
  const el = hook(h('div', 'p3-pickline'), role);
  el.setAttribute('role', 'radiogroup');
  el.setAttribute('aria-label', label);
  let now: T | null = null;
  const btns = values.map((v) => {
    const b = hook(h('button', 'p3-btn p3-btn-page p3-pickline-one'), `${role}-${v}`), dot = h('span', 'p3-pickline-dot'), row = h('div', 'p3-pickline-row');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    dot.setAttribute('aria-hidden', 'true');
    b.append(dot, h('span', 'p3-pickline-words'));
    b.onclick = () => { if (now !== v) set(v); };
    row.append(b);
    if (end?.at === v) row.append(end.el);
    el.append(row);
    return b;
  });
  el.addEventListener('keydown', (e) => {
    const i = btns.indexOf(e.target as HTMLButtonElement);
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (i < 0 || !step) return;
    e.preventDefault();
    const to = btns[(i + step + btns.length) % btns.length];
    to.focus();
    to.click();
  });
  return { el, paint: (cur, words, off) => {
    now = cur;
    btns.forEach((b, i) => {
      const on = values[i] === cur, text = b.lastElementChild!;
      if (text.textContent !== words[values[i]]) text.textContent = words[values[i]];
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on || (cur === null && i === 0) ? 0 : -1;
      b.disabled = off !== null;
      if (off) b.title = off; else b.removeAttribute('title');
    });
  } };
};
