/**
 * Card row options (#2934, owner decision Q571 A): Space between cards, its only control. A select, since it offers eight spaces.
 *
 * WHERE THEY ARE DRAWN: once, in the Components page's Card row section, after its one set, behind the section's disclosure
 * line (`domains/components.ts`), built as Banner options are (#2924). Its home in the page data is Components › Card row
 * (`shell/pages.ts`, Q578). It writes through `state/shape-input.ts`. Which mode it edits, the derived modes and how it
 * repaints are Banner options' (`domains/banner-options.ts`).
 */
import { currentMode, lastError, rebuild, subscribe } from '../state/store';
import { editableInstead, isDerived } from '../state/verdict';
import { brandCardGap, setCardGap, type CardGap } from '../state/shape-input';
import { CARD_ROW_DESC } from '../shell/pages';
import { glyph, h, hook } from '../shell/dom';
import { leverBlock, selectField, leverOf, keepFocus } from '../ui/lever-kit';
import { BUTTON_OPTIONS_COPY } from './button-options';

/** The block's copy. DRAFT for the owner (#2934). */
export const CARD_ROW_OPTIONS_COPY = {
  title: 'Card row options',
  desc: CARD_ROW_DESC,
} as const;

/** Everything a pointer or keyboard can operate, held in a derived mode. */
const OPERABLE = 'button, input, select, [role="radio"], [tabindex]:not([tabindex="-1"])';

/** Mount the Card row options into `hostEl`. `modeName` names a mode as the mode control shows it. Subscriptions are
 *  released through `cleanups`. */
export const mountCardRowOptions = (hostEl: HTMLElement, cleanups: (() => void)[], modeName: (m: string) => string): void => {
  const root = hook(h('div', 'p3-bopts'), 'card-row-options');
  hostEl.replaceChildren(root);
  let edited = false;

  const gap = (): HTMLElement => {
    const L = leverOf('layout.cardGap');
    const b = leverBlock('layout.cardGap', { forId: 'p3-card-gap' });
    const c = selectField('p3-card-gap', L?.label ?? 'Space between cards', 'card-gap', (v) => {
      // A derived mode is read-only (Q59), enforced at the write, whatever the controls show.
      if (isDerived(currentMode)) return;
      edited = true;
      setCardGap(v as CardGap);
      rebuild();
    });
    c.set((L?.options ?? []).map((o) => ({ v: String(o.value), l: o.label })), brandCardGap());
    b.ctl.append(c.el);
    b.setRefused(!!lastError && edited);
    return b.el;
  };

  const render = (): void => {
    const { key: focusKey, again } = keepFocus(root);
    const parts: HTMLElement[] = [];
    const derived = isDerived(currentMode);
    if (derived) {
      const note = hook(h('p', 'p3-sg-note p3-sg-warn'), 'card-row-options-derived');
      note.append(glyph('warn'), h('span', 'p3-sg-warn-text', BUTTON_OPTIONS_COPY.derived(modeName(currentMode), editableInstead(currentMode))));
      parts.push(note);
    }
    parts.push(gap());
    root.replaceChildren(...parts);
    if (derived) {
      // Held as Dialog options hold theirs (N-3 A): help (the ⓘ) stays live (RX1 A).
      for (const n of root.querySelectorAll<HTMLElement>(OPERABLE)) {
        if (n.closest('.p3-info')) continue;
        if (n instanceof HTMLButtonElement || n instanceof HTMLInputElement || n instanceof HTMLSelectElement) n.disabled = true;
        else { n.setAttribute('aria-disabled', 'true'); n.tabIndex = -1; }
      }
    }
    if (focusKey) again()?.focus({ preventScroll: true });
  };

  cleanups.push(subscribe('brand', render), subscribe('mode', render));
  render();
};
