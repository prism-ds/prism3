/**
 * The technical text behind a plain sentence (#5484 step 6; Q-MS2 A): closed Details, with Copy, as a message card has it. For a
 * message beside a field or a row, which stands on the page and not on a card. The words are the card's.
 */
import { copyText } from './copy-text';
import { h, hook } from '../shell/dom';

/** `Details` over `why`, or nothing to add. */
export const whyBox = (why: string | null): HTMLElement[] => {
  if (!why) return [];
  const box = hook(h('details', 'p3-msgcard-detail'), 'why');
  const copy = hook(h('button', 'p3-btn p3-msgcard-btn', 'Copy'), 'why-copy');
  copy.type = 'button';
  // The copy may select a hidden box elsewhere (`copyText`'s fallback), so focus comes back to the button.
  copy.onclick = () => void copyText(why).then((done) => { copy.textContent = done ? 'Copied' : 'Select the text to copy'; copy.focus({ preventScroll: true }); });
  box.append(h('summary', undefined, 'Details'), hook(h('pre', 'p3-msgcard-pre', why), 'why-text'), copy);
  return [box];
};
