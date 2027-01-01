/**
 * Click-to-copy for the color identity on Surfaces & fills and Interactive (#5585): the hex copies with its `#`, the
 * semantic token path copies as written. Each control is a real `<button>` (so Enter and Space work), named for what it
 * copies, with a visible and announced "Copied" state that resets after a beat.
 *
 * THE CLIPBOARD is `ui/copy-text.ts`'s, which has a fallback for the plugin's iframe. Where neither route works the
 * value is SELECTED on the control instead and the status line says so: the value is one key press from the clipboard.
 */
import { copyText } from '../../ui/copy-text';
import { el } from './kit';

/** How long the "Copied" state shows (ms). */
export const COPIED_MS = 1500;
export const COPIED = 'Copied';
export const COPY_BLOCKED = 'Copy is blocked here. The value is selected: copy it from the keyboard.';

/** One polite live region for the whole page. A preview that draws copy buttons calls this as it mounts, so the first
 *  announcement too is made by an element that was already there. */
export const liveRegion = (): HTMLElement => {
  let r = document.getElementById('sg-copy-status');
  if (!r) {
    r = el('div', 'sg-sr');
    r.id = 'sg-copy-status';
    r.setAttribute('role', 'status');
    r.setAttribute('aria-live', 'polite');
    document.body.append(r);
  }
  return r;
};
const announce = (msg: string): void => {
  const r = liveRegion();
  r.textContent = '';
  // A second write of the same words still reads: clear first, then set on the next task.
  setTimeout(() => { r.textContent = msg; }, 20);
};

const timers = new WeakMap<HTMLElement, number>();

/** Make `btn` copy `text` on click (and so on Enter and Space), with its accessible name and its Copied state. What it copies is
 *  its `data-copy` at the press, so a button whose value moves is changed in place. Where copying is blocked, `part` of it is
 *  selected, for a button that shows more than its value. */
export const copyButton = (btn: HTMLElement, text: string, part: HTMLElement = btn): HTMLElement => {
  btn.setAttribute('type', 'button');
  btn.setAttribute('aria-label', `Copy ${text}`);
  btn.dataset.copy = text;
  btn.dataset.copiedText = COPIED;   // what the visible Copied state draws (`styles.css`)
  btn.addEventListener('click', () => {
    const text = btn.dataset.copy!;
    void copyText(text).then((ok) => {
      const old = timers.get(btn);
      if (old !== undefined) clearTimeout(old);
      delete btn.dataset.copied;
      if (ok) {
        btn.dataset.copied = 'true';
        announce(COPIED);
        timers.set(btn, window.setTimeout(() => { delete btn.dataset.copied; timers.delete(btn); }, COPIED_MS));
      } else {
        // A pill can show a short label (`fill.rest`): it shows the whole value now, so what is selected is what was asked for.
        if (part.textContent !== text) part.textContent = text;
        const sel = window.getSelection();
        if (sel) { const rg = document.createRange(); rg.selectNodeContents(part); sel.removeAllRanges(); sel.addRange(rg); }
        announce(COPY_BLOCKED);
      }
    });
  });
  return btn;
};
