/**
 * The error strip (UI redesign S13.1, owner decisions G18 A and N-2 A): the engine's error, and a refused restore,
 * as a full-width strip under the top bar, drawn in the chrome in both themes. Until S13.1 it was a legacy card,
 * pinned light, so in a dark theme it stayed light.
 *
 * WHAT IT SAYS IS THE LIST'S (`state/messages.ts`, #5484), AND WHEN IS `main.ts`'s (`syncErrorBar`, #388 and #772), which
 * calls `show` after every rebuild, on every view. This only draws: a warning glyph, the message as one line, its detail
 * and its buttons (owner Q189 A, #2146; a pair since #3697 Q-R9.1 A); or nothing. Hidden with the `hidden` attribute,
 * never an inline value, so the chrome carries none. It is an alert, so its text is written only when it changes.
 */
import { lineOf, type Message } from '../state/messages';
import { glyph, h, hook } from './dom';

export type ErrorStrip = {
  /** The strip, mounted where `main.ts` declares the `error` surface. Hook `error-bar`, as before. */
  readonly node: HTMLElement;
  /** Show `m`, or hide the strip on null: its line, its detail behind a closed Details disclosure (#4222), and its
   *  buttons beside the line. */
  readonly show: (m: Message | null) => void;
};

export const errorStrip = (): ErrorStrip => {
  const node = hook(h('div', 'p3-errstrip'), 'error-bar');
  node.setAttribute('role', 'alert');
  const line = h('span', 'p3-errstrip-text');
  // In the strip only while there is an action: a button kept hidden would still be a control the chrome measures.
  const button = (): { el: HTMLButtonElement; run: (() => void) | null } => {
    const b = { el: h('button', 'p3-btn') as HTMLButtonElement, run: null as (() => void) | null };
    b.el.type = 'button';
    b.el.onclick = () => b.run?.();
    return b;
  };
  const buttons = [button(), button()];
  // #4222 (owner decision A): the text a designer can't act on (the engine's refusal, written for whoever edits the
  // design.md) sits under the line behind Details, closed. A closed disclosure's content is not read, so the alert
  // announces the line alone. In the strip only while there is a detail, as the buttons are.
  const msg = h('div', 'p3-errstrip-msg');
  const detail = hook(h('details', 'p3-errstrip-detail'), 'error-detail') as HTMLDetailsElement;
  const detailText = hook(h('p', 'p3-errstrip-detail-text'), 'error-detail-text');
  detail.append(h('summary', undefined, 'Details'), detailText);
  msg.append(line);
  node.append(glyph('warn'), msg);
  node.hidden = true;
  return {
    node,
    // The strip is `role="alert"`, and `main.ts` calls `show` after every rebuild. So the text is written only when it
    // changes: rewriting the same words would announce a standing error again on each edit (#2124 review, finding 4).
    show: (m) => {
      node.hidden = m === null;
      const next = m ? lineOf(m) : '';
      if (line.textContent !== next) line.textContent = next;
      const extra = m?.detail ?? null;
      if (extra === null) { if (detail.isConnected) detail.remove(); detail.open = false; }
      else {
        if (detailText.textContent !== extra) { detailText.textContent = extra; detail.open = false; }
        if (!detail.isConnected) msg.append(detail);
      }
      const acts = m ? [...m.actions, ...(m.dismiss ? [m.dismiss] : [])] : [];
      buttons.forEach((b, i) => {
        const act = acts[i];
        b.run = act?.run ?? null;
        if (act) {
          if (b.el.dataset.p3 !== act.hook) hook(b.el, act.hook);
          if (b.el.textContent !== act.label) b.el.textContent = act.label;
          if (!b.el.isConnected) node.append(b.el);
        } else if (b.el.isConnected) b.el.remove();
      });
    },
  };
};
