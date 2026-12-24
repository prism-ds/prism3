/**
 * THE PANEL'S TOAST (#5866, owner decision Q5866.10 A): one line at the foot of the window, gone by itself after six
 * seconds. It waits while the pointer is on it or focus is in it, and goes on with the time it had left. It says only what
 * asks nothing of anyone: a run that finished, or one the person stopped. It takes focus, so a keyboard can hold it, and
 * never moves focus to itself. The top bar's status line says the same words to a screen reader (`activity.ts`), so the
 * toast is no live region of its own.
 */
import { h, hook } from './dom';

export const TOAST_MS = 6000;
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
  const hide = (): void => { stop(); held.clear(); node.hidden = true; };
  const hold = (by: 'pointer' | 'focus', on: boolean): void => { if (on) { held.add(by); stop(); } else { held.delete(by); go(); } };
  // A move, not an enter: a toast that comes up under a pointer at rest is not being pointed at.
  node.addEventListener('pointermove', () => hold('pointer', true));
  node.addEventListener('pointerleave', () => hold('pointer', false));
  node.addEventListener('focus', () => hold('focus', true));
  node.addEventListener('blur', () => hold('focus', false));
  cleanups.push(hide);
  return { node, hide, say: (words) => { stop(); node.textContent = words; node.hidden = false; left = TOAST_MS; go(); } };
};
