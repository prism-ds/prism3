/**
 * Click-to-copy for the color identity on Surfaces & fills and Interactive (#5585): the hex copies with its `#`, the
 * semantic token path copies as written. Each control is a real `<button>` (so Enter and Space work), named for what it
 * copies, with a visible and announced "Copied" state that resets after a beat.
 *
 * THE CLIPBOARD, IN TWO HOSTS. The web Studio has `navigator.clipboard`. The Figma plugin's panel is an iframe, where the
 * async API can be blocked by permissions policy, so `copyText` tries it, then falls back to a hidden textarea and
 * `document.execCommand('copy')`. Where neither works the control's own text is SELECTED instead and the status line
 * says so: the value is on screen and one key press from the clipboard, never lost.
 */
import { el } from './kit';

/** How long the "Copied" state shows (ms). */
export const COPIED_MS = 1500;
export const COPIED = 'Copied';
export const COPY_BLOCKED = 'Copy is blocked here. The value is selected: copy it from the keyboard.';

const fallbackCopy = (text: string): boolean => {
  const prev = document.activeElement as HTMLElement | null;
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none';
  document.body.append(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  ta.remove();
  prev?.focus?.();
  return ok;
};

/** Write `text` to the clipboard by the first route that works; false when none does. */
export const copyText = async (text: string): Promise<boolean> => {
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return true; }
  } catch { /* blocked: take the fallback */ }
  return fallbackCopy(text);
};

/** One polite live region for the whole page, so an announcement is made by an element that was already there. */
const liveRegion = (): HTMLElement => {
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

/** Make `btn` copy `text` on click (and so on Enter and Space), with its accessible name and its Copied state. */
export const copyButton = (btn: HTMLElement, text: string): HTMLElement => {
  btn.setAttribute('type', 'button');
  btn.setAttribute('aria-label', `Copy ${text}`);
  btn.dataset.copy = text;
  btn.dataset.copiedText = COPIED;   // what the visible Copied state draws (`styles.css`)
  btn.addEventListener('click', () => {
    void copyText(text).then((ok) => {
      const old = timers.get(btn);
      if (old !== undefined) clearTimeout(old);
      if (ok) {
        btn.dataset.copied = 'true';
        announce(COPIED);
        timers.set(btn, window.setTimeout(() => { delete btn.dataset.copied; timers.delete(btn); }, COPIED_MS));
      } else {
        const sel = window.getSelection();
        if (sel) { const rg = document.createRange(); rg.selectNodeContents(btn); sel.removeAllRanges(); sel.addRange(rg); }
        announce(COPY_BLOCKED);
      }
    });
  });
  return btn;
};
