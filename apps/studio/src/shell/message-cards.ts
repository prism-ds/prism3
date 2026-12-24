/**
 * THE MESSAGE CARDS (#5484, "Messages, round three", step 4; Q-MS13 A, Q-MS16 A, Q-MS2 to Q-MS11 A, owner, 2026-12-24): a
 * white card at the bottom right of the page, the level's color on a bar down its left edge and on its icon, the words in the
 * page's own ink. It never goes by itself.
 *
 * WHAT IT SAYS IS THE LIST'S (`state/messages.ts`), AND WHETHER IT IS STILL TRUE IS ITS OWNER'S. `put` shows a message, or
 * brings one that shows up to date; `drop` takes it away. A button only runs what its message lends: Dismiss too, whose owner
 * then drops the message. So nothing here decides that a problem is over.
 *
 * SEVERAL AT ONCE (Q-MS3 A): the worst shows, the newest of its level first, and "2 more" opens the rest above it.
 *
 * READ ONCE EACH. The words go to two lines of their own on the body, an alert for Critical and a status for the rest, when a
 * message arrives or its words change: the page is held inert under the Updates drawer, and a line inside it would be silent.
 * The cards themselves are a region named "Messages", and focus never moves to it.
 */
import { copyText } from '../ui/copy-text';
import { lineOf, type Message, type MessageId } from '../state/messages';
import { h, hook, solidGlyph } from './dom';

type Level = Message['level'];
/** Worst first, with the names people see (Q-MS11 A) and the Banner's own solid icons (`status-*-solid`), which no module the
 *  chrome bundles carries: `test-chrome.mjs` 5484-card holds these to the engine's. */
export const LEVELS: Readonly<Record<Level, { readonly rank: number; readonly name: string; readonly d: string }>> = {
  danger: { rank: 0, name: 'Critical', d: 'M12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22ZM11 15V17H13V15H11ZM11 7V13H13V7H11Z' },
  warning: { rank: 1, name: 'Warning', d: 'M12.865 3.00017L22.3912 19.5002C22.6674 19.9785 22.5035 20.5901 22.0252 20.8662C21.8732 20.954 21.7008 21.0002 21.5252 21.0002H2.47266C1.92037 21.0002 1.47266 20.5525 1.47266 20.0002C1.47266 19.8246 1.51886 19.6522 1.60663 19.5002L11.1329 3.00017C11.4091 2.52187 12.0206 2.358 12.4989 2.63414C12.651 2.72191 12.7772 2.84815 12.865 3.00017ZM10.9989 16.0002V18.0002H12.9989V16.0002H10.9989ZM10.9989 9.00017V14.0002H12.9989V9.00017H10.9989Z' },
  info: { rank: 2, name: 'Info', d: 'M12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22ZM11 11V17H13V11H11ZM11 7V9H13V7H11Z' },
  success: { rank: 3, name: 'Success', d: 'M12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22ZM11.0026 16L18.0737 8.92893L16.6595 7.51472L11.0026 13.1716L8.17421 10.3431L6.75999 11.7574L11.0026 16Z' },
};
/** DRAFT, every one. */
export const CARD_COPY = { region: 'Messages', details: 'Details', copy: 'Copy', copied: 'Copied', notCopied: 'Select the text to copy', more: (n: number) => `${n} more`, less: 'Show less' } as const;

export type MessageCards = { readonly node: HTMLElement; /** The two spoken lines, for the body. */ readonly lines: readonly HTMLElement[];
  readonly put: (m: Message) => void; readonly drop: (id: MessageId) => void };

type Held = { m: Message; readonly at: number; readonly el: HTMLElement };

/** What a card draws of a message: the same, and the card is left as it is, with its Details as the person left them. */
const drawnOf = (m: Message): string => JSON.stringify([m.level, m.title, m.body, m.detail, m.actions.map((a) => [a.hook, a.label]), m.dismiss?.label]);

/** `grip`: the window has the plugin's resize grip in its corner, which the cards keep clear of. */
export const messageCards = (cleanups: (() => void)[], grip: boolean): MessageCards => {
  const node = hook(h('div', 'p3-cards'), 'message-cards');
  const dock = hook(h('div', 'p3-cards-dock'), 'message-dock');
  dock.setAttribute('role', 'region');
  dock.setAttribute('aria-label', CARD_COPY.region);
  node.append(dock);
  node.hidden = true;
  if (grip) node.dataset.grip = '';
  const line = (role: 'alert' | 'status'): HTMLElement => { const l = hook(h('div', 'p3-sr'), `message-${role}`); l.setAttribute('role', role); return l; };
  const alert = line('alert'), status = line('status');

  const held = new Map<MessageId, Held>();
  let count = 0;
  let open = false;
  /** Where focus was before it came into the cards, for when the button that holds it goes. */
  let from: HTMLElement | null = null;
  dock.addEventListener('focusin', (e) => { const was = e.relatedTarget; if (!(was instanceof Node && dock.contains(was))) from = was instanceof HTMLElement ? was : null; });

  const more = hook(h('button', 'p3-btn p3-cards-more'), 'message-more');
  more.type = 'button';
  more.onclick = () => { open = !open; draw(); dock.scrollTop = dock.scrollHeight; };

  /** The card's insides, from what `held` has now: the buttons run what the message lent last, not what it lent first. */
  const fill = (id: MessageId): void => {
    const { m, el } = held.get(id)!;
    const now = (): Message | undefined => held.get(id)?.m;
    el.dataset.level = m.level;
    const icon = solidGlyph(LEVELS[m.level].d, LEVELS[m.level].name);
    const text = h('div', 'p3-msgcard-text');
    text.append(hook(h('p', 'p3-msgcard-says', m.title), 'message-title'));
    if (m.body !== null) text.append(hook(h('p', 'p3-msgcard-body', m.body), 'message-body'));
    if (m.detail !== null) {
      const words = m.detail;
      const det = hook(h('details', 'p3-msgcard-detail'), 'message-detail');
      const copy = hook(h('button', 'p3-btn p3-msgcard-btn', CARD_COPY.copy), 'message-copy');
      copy.type = 'button';
      // The copy may select a hidden box outside the card (`copyText`'s fallback), so focus comes back to the button.
      copy.onclick = () => { void copyText(words).then((done) => { copy.textContent = done ? CARD_COPY.copied : CARD_COPY.notCopied; copy.focus({ preventScroll: true }); }); };
      det.append(h('summary', undefined, CARD_COPY.details), hook(h('pre', 'p3-msgcard-pre', words), 'message-detail-text'), copy);
      text.append(det);
    }
    const button = (label: string, name: string, cls: string, run: () => void): HTMLElement => {
      const b = hook(h('button', `p3-btn p3-msgcard-btn${cls}`, label), name);
      b.type = 'button';
      b.onclick = run;
      return b;
    };
    const acts = h('div', 'p3-msgcard-acts');
    m.actions.forEach((a, i) => acts.append(button(a.label, a.hook, '', () => now()?.actions[i]?.run())));
    if (m.dismiss) acts.append(button(m.dismiss.label, m.dismiss.hook, ' p3-btn-ghost', () => now()?.dismiss?.run()));
    if (acts.childElementCount) text.append(acts);
    el.replaceChildren(icon, text);
  };

  /** The held messages as they stand: the first shows, and the rest are behind "2 more". */
  const inOrder = (): Held[] => [...held.values()].sort((a, b) => LEVELS[a.m.level].rank - LEVELS[b.m.level].rank || b.at - a.at);
  const draw = (): void => {
    const [first, ...rest] = inOrder();
    if (!rest.length) open = false;
    node.hidden = !first;
    if (rest.length) {
      more.replaceChildren(solidGlyph(LEVELS[rest[0].m.level].d, null), h('span', undefined, open ? CARD_COPY.less : CARD_COPY.more(rest.length)));
      more.dataset.level = rest[0].m.level;
      more.setAttribute('aria-expanded', String(open));
    }
    const want = first ? [...(open ? rest.map((r) => r.el) : []), ...(rest.length ? [more] : []), first.el] : [];
    // Only what moved is touched, so a button that has focus keeps it.
    for (const c of [...dock.children]) if (!want.includes(c as HTMLElement)) c.remove();
    want.forEach((w, i) => { if (dock.children[i] !== w) dock.insertBefore(w, dock.children[i] ?? null); });
  };

  /** After a change, focus that was in the cards and has nowhere to be: back where it came from, or to what is still here. */
  const settle = (had: boolean, name: string | undefined, card: HTMLElement | undefined): void => {
    if (!had || dock.contains(document.activeElement)) return;
    const same = name && card?.isConnected ? card.querySelector<HTMLElement>(`[data-p3="${name}"]`) : null;
    const before = from;
    const back = from?.isConnected && from !== document.body && from.checkVisibility() && !from.closest('[inert]') ? from : null;
    (same ?? back ?? dock.querySelector<HTMLElement>('button') ?? document.querySelector<HTMLElement>('.p3-rail [aria-current]'))?.focus({ preventScroll: true });
    if (dock.contains(document.activeElement)) from = before;
  };
  const change = (id: MessageId, act: () => void): void => {
    const at = document.activeElement;
    const had = dock.contains(at), name = at instanceof HTMLElement ? at.dataset.p3 : undefined;
    act();
    draw();
    settle(had, name, held.get(id)?.el);
  };
  const speak = (m: Message): void => { (m.level === 'danger' ? alert : status).textContent = `${LEVELS[m.level].name}: ${lineOf(m)}`; };

  cleanups.push(() => { held.clear(); node.remove(); alert.remove(); status.remove(); });
  return {
    node, lines: [alert, status],
    put: (m) => {
      const was = held.get(m.id);
      if (was && drawnOf(was.m) === drawnOf(m)) { was.m = m; return; }
      const said = was && was.m.level === m.level && lineOf(was.m) === lineOf(m);
      change(m.id, () => {
        const el = was?.el ?? hook(h('article', 'p3-msgcard'), 'message-card');
        el.dataset.message = m.id;
        held.set(m.id, { m, at: was?.at ?? (count += 1), el });
        fill(m.id);
      });
      if (!said) speak(m);
    },
    drop: (id) => {
      const was = held.get(id);
      if (!was) return;
      change(id, () => { held.delete(id); was.el.remove(); });
      // Cleared, so the same message is read again if it comes back.
      for (const l of [alert, status]) if (l.textContent === `${LEVELS[was.m.level].name}: ${lineOf(was.m)}`) l.textContent = '';
    },
  };
};
