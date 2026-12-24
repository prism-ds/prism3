/**
 * THE PANEL'S TOAST (#5866, owner decision Q5866.10 A): one line at the foot of the window, gone by itself after six
 * seconds. It waits while the pointer is on it or focus is in it, and goes on with the time it had left. It says only what
 * asks nothing of anyone: a run that finished, or one the person stopped. It takes focus, so a keyboard can hold it, and
 * never moves focus to itself. The top bar's status line says the same words to a screen reader (`activity.ts`), so the
 * toast is no live region of its own.
 *
 * WHERE IT SITS: at the foot of the page, or just above the page's own foot, so it never lies on that foot's buttons. It
 * stands in that foot while there is one, since the chrome sets no measured value on a node, and moves as pages change.
 */
import { h, hook } from './dom';

export const TOAST_MS = 6000;
/** The bars a page keeps at its foot, with buttons in them: Start's review, Export's, Components' and Draw's. */
const FEET = '.p3-review-foot, .p3-export-page > .p3-bardlg-foot, .p3-cp-bar, .p3-sg-actbar';
export type Toast = { readonly node: HTMLElement; readonly say: (words: string) => void; readonly hide: () => void };

export const mountToast = (role: string, cleanups: (() => void)[]): Toast => {
  const node = hook(h('div', 'p3-toast'), role);
  node.setAttribute('role', 'note');
  node.tabIndex = 0;
  node.hidden = true;
  let left = 0, since = 0, timer: ReturnType<typeof setTimeout> | null = null;
  const held = new Set<'pointer' | 'focus'>();
  const stop = (): void => { if (timer !== null) { clearTimeout(timer); timer = null; left -= Date.now() - since; } };
  const go = (): void => { if (timer === null && !held.size && !node.hidden) { since = Date.now(); timer = setTimeout(hide, Math.max(left, 0)); } };
  let home: HTMLElement | null = null;
  const place = (): void => {
    if (node.hidden) return;
    home ??= node.parentElement;
    // Not a foot the Updates drawer holds inert: the toast is then over the drawer.
    const foot = [...document.querySelectorAll<HTMLElement>(FEET)].find((f) => f.checkVisibility() && !f.closest('[inert]')) ?? home;
    if (!foot || node.parentElement === foot) return;
    const focused = document.activeElement === node;
    foot.append(node);
    if (focused) node.focus({ preventScroll: true });
    // It moved from under the pointer, whose leaving is then never heard. One still on it holds it again as it moves.
    hold('pointer', false);
  };
  const moved = new MutationObserver(place);
  const hide = (): void => { moved.disconnect(); stop(); held.clear(); node.hidden = true; if (home && node.parentElement !== home) home.append(node); };
  const hold = (by: 'pointer' | 'focus', on: boolean): void => { if (on) { held.add(by); stop(); } else { held.delete(by); go(); } };
  // A move, not an enter: a toast that comes up under a pointer at rest is not being pointed at.
  node.addEventListener('pointermove', () => hold('pointer', true));
  node.addEventListener('pointerleave', () => hold('pointer', false));
  node.addEventListener('focus', () => hold('focus', true));
  node.addEventListener('blur', () => hold('focus', false));
  cleanups.push(hide);
  return { node, hide, say: (words) => { stop(); node.textContent = words; node.hidden = false; left = TOAST_MS; place(); go();
    moved.observe(document.body, { subtree: true, childList: true, attributeFilter: ['hidden', 'inert'] }); } };
};
