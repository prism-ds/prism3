/**
 * A setting's token name, one step behind its row (#5484, Q-CT3 A). On Color and Type a row leads with a plain name and
 * draws no token. A row that opens a step or value picker has it at the picker's foot, in mono with a Copy button
 * (`tokenLine`). A color row that opens nothing (a wash, a focus ring, an icon that follows its text) has it behind an ⓘ
 * beside its name (`tokenNote`). Every other row's token is in the preview's list, where a press copies it.
 */
import { h, hook } from '../shell/dom';
import { copyButton, liveRegion } from '../preview/sections/copy';
import { infoTip, plainLabel } from './lever-kit';

const copyOf = (token: string): HTMLElement => {
  liveRegion();   // in the page before the press, so the first "Copied" is announced too
  const b = copyButton(hook(h('button', 'p3-btn p3-btn-ghost p3-tokcopy'), 'token-copy'), token);
  b.append(h('span', 'p3-btn-label', 'Copy'));   // DRAFT (#5484)
  return b;
};
export const tokenLine = (token: string): HTMLElement => {
  const line = hook(h('div', 'p3-tokline'), 'token-line');
  const name = h('span', 'p3-tokline-name');
  // It wraps at its dots; a `<wbr>` adds nothing to the text that is read or selected.
  token.split('.').forEach((seg, i) => { if (i) name.append('.', h('wbr')); name.append(seg); });
  line.append(name, copyOf(token));
  return line;
};
/** The plain name of a color row that opens nothing, with its token behind an ⓘ. */
export const tokenNote = (role: string, label: string): HTMLElement => {
  const token = `color.${role}`;
  const name = plainLabel(role, label);
  const { button, tip } = infoTip(`p3-tok-${role.replace(/\./g, '-')}`, `${label}, ${token}`, token);
  // Drawn while the tip is open, as its × is, so a closed tip holds no control.
  button.addEventListener('click', () => { tip.querySelector('[data-p3="token-copy"]')?.remove(); tip.querySelector('[data-p3="tip-close"]')?.before(copyOf(token)); });
  const line = h('div', 'p3-fill-nameline');
  line.append(...name.childNodes, button);
  name.append(line, tip);
  return name;
};
