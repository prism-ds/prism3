/**
 * A setting's token name, one step behind its row (#5484, Q-CT3 A, Q-CT19 A). On Color, Type, Motion and Layout a row
 * leads with a plain name and draws no token. A row that opens a step or value picker has it at the picker's foot, in mono with a Copy button
 * (`tokenLine`). A color row that opens nothing (a wash, a focus ring, an icon that follows its text) has it behind an ⓘ
 * beside its name (`tokenNote`). Every other row's token is in the preview's list: a color's copies on a press there, and a
 * Type token is text there (Q-CT23 is open).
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
/** The plain name of a row that opens nothing, with its token behind an ⓘ. */
export const nameNote = (token: string, label: string, role = token, forId?: string): HTMLElement => {
  const name = plainLabel(role, label);
  const { button, tip } = infoTip(`p3-tok-${role.replace(/\./g, '-')}`, `${label}, ${token}`, token, () => copyOf(token));
  const line = h('div', 'p3-fill-nameline');
  // A field's `<label>` holds the words only: a press inside a label goes to its field, which closed an ⓘ kept in one.
  if (forId) {
    const lab = h('label');
    lab.htmlFor = forId;
    lab.append(...name.childNodes);
    line.append(lab, button);
  } else line.append(...name.childNodes, button);
  name.append(line, tip);
  return name;
};
/** A color role's, whose row is marked by the role and whose token is the color's. */
export const tokenNote = (role: string, label: string): HTMLElement => nameNote(`color.${role}`, label, role);
