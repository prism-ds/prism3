/**
 * ONE FLOATING TIP (#4872; owner decisions 2026-12-03: option B, a close button, the tiles' dark bubble). A press on its
 * button opens the tip over the page, in the top layer, so it moves nothing and no scrolling pane clips it. A second
 * press on the button, Escape, a press outside, focus moving on or the × close it. Only one is open at a time.
 *
 * It follows the engine's own catalog where its rules reach (Studio chrome uses the pattern it ships):
 *  · Popover (#4251), the toggletip case. Its text is a polite live region (`role="status"`, S1 A) that sits right after
 *    the button in reading order (the caller places the tip there), so it is said on open and is also the next thing a
 *    screen reader reads. Focus stays on the button (K5 B). Escape returns focus to the button; a press outside leaves
 *    it where the press put it. The button keeps `aria-expanded` and `aria-controls`.
 *  · Tooltip (#4009) K8 A: the platform's top layer (`popover="manual"`, Baseline 2024) and a small owned positioner, no
 *    library. CSS anchor positioning is not used: it is missing in some of the browsers Figma runs a plugin in, and it
 *    fails silently in a clipping container (the engine Popover def's own warning).
 *
 * THE POSITIONER. Below the button, `space-100` from it, centered on it; flipped above when the room below is short and
 * the room above is not; shifted along its side to stay `space-100` inside the window. Placed again on a scroll or a
 * resize, so it stays on its button (a scroll does not close it: clicking a part-hidden button scrolls it into view,
 * and that scroll lands after the tip has opened). Once no part of the button is left inside its scrolling panes'
 * visible rect, the tip closes, so it never floats loose over the bar or the tabs above the pane (owner, 2026-12-03, on
 * #4880). A part-hidden button keeps its tip, so the click-into-view scroll above is still safe. Its width is CSS's
 * (`chrome.css`, `.p3-tip`), never wider than the window less those margins, so it fits a 380px plugin.
 *
 * WHY THE TEXT IS PUT BACK ON OPEN. A live region announces a change, not a region that appears with its words already
 * in it. So once the tip is drawn, its text node is replaced by an equal one on the next frame: the region is then in
 * the accessibility tree, and the words arriving are said. The words never leave the DOM, so the tip measures the same.
 *
 * A REBUILT PANE. A pane rebuilt while a tip is open takes the tip out of the page, and the platform hides it without an
 * event. So each window listener first asks whether the tip is still in the page; if not, it closes the tip (which
 * removes the listeners) and lets the event go on, so the next Escape still reaches an enclosing dialog.
 */
import { glyph, h, hook } from '../shell/dom';

let shut: (() => void) | null = null;

/** Wires `button` to open `tip`, whose text is `say`. The × is drawn only while the tip is open, so a closed tip holds no
 *  control for a sweep of the page's controls to meet. Its name, "Close", is the owner's (on #4880, 2026-12-03). */
export const floatingTip = (button: HTMLElement, tip: HTMLElement, say: HTMLElement, tools?: () => HTMLElement): void => {
  let tool: HTMLElement | undefined;
  tip.popover = 'manual';
  say.setAttribute('role', 'status');
  const x = hook(h('button', 'p3-btn p3-btn-ghost p3-btn-icon'), 'tip-close');
  x.type = 'button';
  x.setAttribute('aria-label', 'Close');
  x.append(glyph('x'));
  /** Whether any part of the button is inside the window and every scrolling pane around it. */
  const seen = (b: DOMRect, W: number, H: number): boolean => {
    let l = 0, t = 0, r = W, bt = H;
    for (let n = button.parentElement; n && n !== document.documentElement; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
      const c = n.getBoundingClientRect();
      l = Math.max(l, c.left + n.clientLeft); t = Math.max(t, c.top + n.clientTop);
      r = Math.min(r, c.left + n.clientLeft + n.clientWidth); bt = Math.min(bt, c.top + n.clientTop + n.clientHeight);
    }
    return b.right > l && b.left < r && b.bottom > t && b.top < bt;
  };
  const place = (): void => {
    if (!tip.isConnected) { close(); return; }
    const b = button.getBoundingClientRect(), t = tip.getBoundingClientRect();
    const m = parseFloat(getComputedStyle(tip).getPropertyValue('--p3-space-100')) || 8;
    const W = document.documentElement.clientWidth, H = document.documentElement.clientHeight;
    if (!seen(b, W, H)) { close(); return; }
    const up = b.bottom + m + t.height > H - m && b.top - m - t.height >= m;
    tip.style.top = `${up ? b.top - m - t.height : b.bottom + m}px`;
    tip.style.left = `${Math.max(m, Math.min(b.left + b.width / 2 - t.width / 2, W - m - t.width))}px`;
    tip.dataset.side = up ? 'top' : 'bottom';
  };
  const out = (e: Event): void => { const n = e.target as Node; if (!tip.isConnected || (!tip.contains(n) && !button.contains(n))) close(); };
  const key = (e: KeyboardEvent): void => {
    if (!tip.isConnected) { close(); return; }
    if (e.key !== 'Escape') return;
    // Escape stops here, so an enclosing dialog's Escape waits for the next press (#4225).
    e.preventDefault();
    e.stopPropagation();
    const back = button.isConnected && (button === document.activeElement || tip.contains(document.activeElement));
    close();
    if (back) button.focus();
  };
  const on = (add: boolean): void => {
    const f = add ? addEventListener : removeEventListener;
    f('pointerdown', out, true);
    f('focusin', out, true);
    f('keydown', key as EventListener, true);
    f('scroll', place, true);
    f('resize', place);
  };
  const close = (): void => {
    on(false);
    if (shut === close) shut = null;
    button.setAttribute('aria-expanded', 'false');
    if (tip.matches(':popover-open')) tip.hidePopover();
    x.remove();
    tool?.remove();
  };
  button.addEventListener('click', () => {
    if (tip.matches(':popover-open')) { close(); return; }
    shut?.();
    shut = close;
    tool = tools?.();   // before the tip is placed, so it is measured with everything it holds
    tip.append(...(tool ? [tool] : []), x);
    tip.showPopover();
    button.setAttribute('aria-expanded', 'true');
    on(true);
    place();
    requestAnimationFrame(() => say.replaceChildren(say.textContent ?? ''));
  });
  x.addEventListener('click', () => { close(); button.focus(); });
};
