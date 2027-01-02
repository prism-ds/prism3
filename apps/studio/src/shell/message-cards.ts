/**
 * THE MESSAGE CARDS (#5484, "Messages, round three", step 4; Q-MS13 A, Q-MS16 A, Q-MS2 to Q-MS11 A, owner, 2026-12-24): a
 * white card at the bottom right of the page, the level's color on a bar down its left edge and on its icon, the words in the
 * page's own ink.
 *
 * WHAT IT SAYS IS THE LIST'S (`state/messages.ts`), AND WHETHER IT IS STILL TRUE IS ITS OWNER'S. `put` says a message is true,
 * or brings its words up to date; `drop` says it no longer is. An owner may `put` after every rebuild.
 *
 * EVERY CARD HAS DISMISS, AND THERE IS NO HIDE (owner, 2026-12-24). A dismissed message stays away while it is put again with
 * the same words. It comes back when its words change, or on `recall`: the person tried something the problem blocks.
 *
 * AN INFO CARD THAT ONLY TELLS GOES BY ITSELF after ten seconds on screen, and no other card does. One with a button of its
 * own offers something, so it stays until it is answered or dismissed (Q-MS30, owner, 2026-12-30). The one that goes waits while the pointer or focus is on
 * the cards, and while the Updates drawer or a dialog lies over them.
 *
 * IN A SMALL WINDOW (Q-MS17 A, under 480px) a card doesn't float. It docks under the page, which gets that much shorter. Where that
 * would leave under 120px of page, it arrives as one line, and pressing it opens the card over the page, as a menu opens: Esc,
 * a press outside or focus moving on closes it to the line again. Where the page gets shorter, a control that has keyboard
 * focus and was in sight before is scrolled back into what is left. One the person had scrolled away from stays where it is,
 * also when the window or tab comes back and focus is heard on it again.
 *
 * SEVERAL AT ONCE (Q-MS3 A): the worst shows, the newest of its level first, and "2 more" opens the rest above it.
 *
 * READ ONCE EACH. The words go to two lines of their own on the body, an alert for Critical and a status for the rest, when a
 * message arrives or its words change: the page is held inert under the Updates drawer, and a line inside it would be silent.
 * Messages that come at once are read together, the worst first (#6589). The cards themselves are a region named "Messages",
 * and focus never moves to it. Focus that is in it stays in it when it changes form (#6611): a card that no longer fits
 * opens over the page under the focus, and where the control that had it is gone, what took its place gets it.
 *
 * FOCUS STAYS ON ITS CARD (#6946). New words draw a card again, with Details as the person had it and focus on the same
 * control. A message that would put the card that has focus behind "1 more" opens the stack instead, so the card still shows,
 * and it shuts again when that card goes. Focus is never sent to another card's button, where Enter would press it.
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
export const CARD_COPY = { region: 'Messages', dismiss: 'Dismiss', details: 'Details', copy: 'Copy', copied: 'Copied', notCopied: 'Select the text to copy', more: (n: number) => `${n} more`, less: 'Show less', show: 'Show', several: (n: number) => `${n} messages` } as const;

export type MessageCards = { readonly node: HTMLElement; /** The two spoken lines, for the body. */ readonly lines: readonly HTMLElement[];
  readonly put: (m: Message) => void; readonly drop: (id: MessageId) => void;
  /** Settle how the cards sit, after the window or the page under them changed. */ readonly fit: () => void;
  /** Bring back a message that is still true and was dismissed. */ readonly recall: (id: MessageId) => void };

/** `away`: dismissed, or gone by itself, and still true. `left`: what an Info card that goes has left on screen, in ms. */
type Held = { m: Message; at: number; readonly el: HTMLElement; away: boolean; left: number };
export const INFO_MS = 10000;
const goes = (m: Message): boolean => m.level === 'info' && m.actions.length === 0;
const TICK_MS = 250;
/** Under this width the cards dock (Q-MS17 A), and under this much page left they arrive as one line. */
const DOCK_UNDER = 480, PAGE_LEAST = 120;
/** What scrolls on the page that shows, the innermost first: the first drawn is the page a person has left. Start's list
 *  scrolls only over a finish bar (the stylesheet's own condition); without one it is as tall as what it holds. */
const PAGES = ['.p3-sgpage:has(> .p3-review-foot:not([hidden])) > .p3-review-scroll', '.p3-export-body', '.p3-home', '.p3-sgpage', '.p3-levers', '.p3-preview-body'];
/** The room left between a focused control and what it was scrolled clear of: its focus ring, and a little. */
const CLEAR = 8;
/** What the focus ring takes outside its control: under this much room, the control isn't in sight. */
const RING = 4;

/** What a card draws of a message: the same, and the card is left as it is, with its Details as the person left them. */
const drawnOf = (m: Message): string => JSON.stringify([m.level, m.title, m.body, m.detail, m.actions.map((a) => [a.hook, a.label]), m.dismiss?.label]);

/** `grip`: the window has the plugin's resize grip in its corner, which the cards keep clear of. */
export const messageCards = (cleanups: (() => void)[], grip: boolean): MessageCards => {
  const node = hook(h('div', 'p3-cards'), 'message-cards');
  const dock = hook(h('div', 'p3-cards-dock'), 'message-dock');
  dock.setAttribute('role', 'region');
  dock.setAttribute('aria-label', CARD_COPY.region);
  const line = hook(h('button', 'p3-cards-line'), 'message-line');
  line.type = 'button';
  line.setAttribute('aria-expanded', 'false');
  node.append(line, dock);
  node.hidden = true;
  if (grip) node.dataset.grip = '';
  const spoken = (role: 'alert' | 'status'): HTMLElement => { const l = hook(h('div', 'p3-sr'), `message-${role}`); l.setAttribute('role', role); return l; };
  const alert = spoken('alert'), status = spoken('status');

  const held = new Map<MessageId, Held>();
  let count = 0;
  let open = false;
  /** Where focus was before it came into the cards, for when the button that holds it goes. */
  let from: HTMLElement | null = null;
  /** While Copy runs: `copyText` may focus a hidden box outside the cards, which is not focus moving on. */
  let copying = false;
  node.addEventListener('focusin', (e) => { const was = e.relatedTarget; if (!(was instanceof Node && node.contains(was))) from = was instanceof HTMLElement ? was : null; });

  const more = hook(h('button', 'p3-btn p3-cards-more'), 'message-more');
  more.type = 'button';
  /** The card the stack was opened for (#6946), until a person presses "1 more" or Show less. */
  let openedFor: Element | null = null;
  more.onclick = () => { openedFor = null; open = !open; draw(); dock.scrollTop = dock.scrollHeight; };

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
      copy.onclick = () => { copying = true; void copyText(words).then((done) => { copying = false; copy.textContent = done ? CARD_COPY.copied : CARD_COPY.notCopied; copy.focus({ preventScroll: true }); }); };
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
    acts.append(button(m.dismiss?.label ?? CARD_COPY.dismiss, m.dismiss?.hook ?? 'message-dismiss', ' p3-btn-ghost', () => { const run = now()?.dismiss?.run; putAway(id); run?.(); }));
    text.append(acts);
    // Details as the person had it, and no scroll to it: they have not opened it again (#6946).
    const det = text.querySelector('details');
    if (det && el.querySelector('details')?.open) { det.open = true; det.dataset.kept = ''; }
    el.replaceChildren(icon, text);
  };

  /** The messages to show, as they stand: the first shows, and the rest are behind "2 more". */
  const inOrder = (): Held[] => [...held.values()].filter((x) => !x.away).sort((a, b) => LEVELS[a.m.level].rank - LEVELS[b.m.level].rank || b.at - a.at);
  /** `keep`: the card focus is on. Behind "1 more" it would not show, so the stack opens (#6946). */
  const draw = (keep: Element | null = null): void => {
    const [first, ...rest] = inOrder();
    // The stack that opened for a card shuts when that card goes: nothing else asked for it.
    if (openedFor && ![first, ...rest].some((x) => x?.el === openedFor)) { open = false; openedFor = null; }
    // Then it opens for the card focus is on now, if shutting would put that one out of sight.
    if (!open && rest.some((r) => r.el === keep)) { open = true; openedFor = keep; }
    if (!rest.length) open = false;
    if (!first) over = false;
    node.hidden = !first;
    if (rest.length) {
      more.replaceChildren(solidGlyph(LEVELS[rest[0].m.level].d, null), h('span', undefined, open ? CARD_COPY.less : CARD_COPY.more(rest.length)));
      more.dataset.level = rest[0].m.level;
      more.setAttribute('aria-expanded', String(open));
    }
    if (first) {
      line.dataset.level = first.m.level;
      line.replaceChildren(solidGlyph(LEVELS[first.m.level].d, LEVELS[first.m.level].name), h('span', 'p3-cards-line-text', rest.length ? CARD_COPY.several(rest.length + 1) : first.m.title), h('span', 'p3-cards-line-show', CARD_COPY.show));
    }
    const want = first ? [...(open ? rest.map((r) => r.el) : []), ...(rest.length ? [more] : []), first.el] : [];
    // Only what moved is touched, so a button that has focus keeps it.
    for (const c of [...dock.children]) if (!want.includes(c as HTMLElement)) c.remove();
    want.forEach((w, i) => { if (dock.children[i] !== w) dock.insertBefore(w, dock.children[i] ?? null); });
    const counts = [...held.values()].some((x) => goes(x.m) && !x.away);
    if (counts && timer === null) { ticked = Date.now(); timer = setInterval(tick, TICK_MS); }
    if (!counts && timer !== null) { clearInterval(timer); timer = null; }
    const was = saw === document.activeElement;
    fit();
    if (was && !node.dataset.dock) clear(document.activeElement);
  };
  /** Opened over the page, from the line or because what was opened in a docked card left too little page. */
  let over = false;
  /** Where the dock's top was at the last fit. It moving up is the page losing room. */
  let dockTop = Infinity;
  /** The focused control, if it was in sight when last looked at. Looked at before a message changes a card, on a scroll,
   *  and after a fit: so at the next one it says where the control was before the page's room changed. A resize and an
   *  opened Details are only heard of afterwards. `looked` is the focused element itself, in sight or not. */
  let saw: Element | null = null, looked: Element | null = null;
  const look = (): void => { looked = document.activeElement; saw = looked && inSight(looked) ? looked : null; };
  document.addEventListener('scroll', look, true);
  const fit = (): void => {
    const frame = node.parentElement, at = document.activeElement;
    place();
    if (node.contains(at)) rehome(at);
    // What the dock holds at the foot of a frame that scrolls as one, for the room and the scroll stop under it (CSS).
    if (node.dataset.dock) frame?.style.setProperty('--p3-dock-h', `${node.offsetHeight}px`); else frame?.style.removeProperty('--p3-dock-h');
    const top = node.dataset.dock ? node.getBoundingClientRect().top : Infinity;
    if (top < dockTop && saw === document.activeElement) clear(saw);
    dockTop = top;
    look();
  };
  const place = (): void => {
    if (node.hidden || innerWidth >= DOCK_UNDER) { over = false; delete node.dataset.dock; return; }
    const page = PAGES.map((q) => document.querySelector<HTMLElement>(q)).find((n) => n?.checkVisibility());
    node.dataset.dock = 'card';
    // #6328: in a very short window the frame scrolls as one (`data-short`), so a pane is as tall as its content and what
    // is left is the window under the bar.
    const frame = node.parentElement!;
    const one = frame.dataset.layout === 'panes' && 'short' in frame.dataset;
    const left = one ? frame.clientHeight - (frame.querySelector<HTMLElement>('.p3-bar')?.offsetHeight ?? 0) - node.offsetHeight : page?.clientHeight;
    if (left === undefined || left >= PAGE_LEAST) { over = false; return; }
    if (open || dock.querySelector('details[open]') || (!folding && dock.contains(document.activeElement))) over = true;
    node.dataset.dock = over ? 'over' : 'line';
  };
  /** Drawn, and not only holding its place: under an opened card the line is there and hidden. */
  const shows = (n: Element | null | undefined): boolean => !!n?.checkVisibility({ visibilityProperty: true });
  /** Focus that was on `at`, in the cards, after they changed form (#6611): it stays where that still shows. Else the line
   *  takes it, or the Details that closed round it, or the card that shows. */
  const rehome = (at: Element | null): void => {
    const now = document.activeElement;
    if (node.hidden || (node.contains(now) && shows(now))) return;
    const summary = at?.closest('details')?.querySelector('summary');
    const to = shows(line) ? line : shows(summary) ? summary : dock.lastElementChild?.querySelector<HTMLElement>('button, summary');
    to?.focus({ preventScroll: true });
  };
  /** Closing it to the line, the one time focus in a card doesn't keep it open. */
  let folding = false;
  const foldTo = (): void => {
    const at = document.activeElement, had = node.contains(at);
    over = false; open = false; openedFor = null;
    for (const d of dock.querySelectorAll('details')) d.open = false;
    folding = true;
    draw();
    folding = false;
    if (had) rehome(at);
  };
  line.onclick = () => { over = true; fit(); dock.scrollTop = dock.scrollHeight; (dock.lastElementChild?.querySelector<HTMLElement>('button, summary') ?? more).focus({ preventScroll: true }); };
  // Opened, Details shows whole, in a stack that scrolls too; taller than the stack's window, it shows from its head. Only
  // the stack scrolls: `scrollIntoView` would also scroll the frame the dock is stuck in, and the page with it.
  dock.addEventListener('toggle', (e) => {
    fit();
    const d = e.target as HTMLDetailsElement;
    if ('kept' in d.dataset) { delete d.dataset.kept; return; }
    if (!d.open) return;
    const r = d.getBoundingClientRect(), head = dock.getBoundingClientRect().top + dock.clientTop;
    dock.scrollTop += r.height > dock.clientHeight || r.top < head ? r.top - head : Math.max(0, r.bottom - head - dock.clientHeight);
  }, true);
  node.addEventListener('keydown', (e) => { if (e.key === 'Escape' && over) { e.stopPropagation(); foldTo(); } });
  const onPress = (e: PointerEvent): void => { if (over && !node.contains(e.target as Node)) foldTo(); };
  document.addEventListener('pointerdown', onPress);
  let timer: ReturnType<typeof setInterval> | null = null, ticked = 0, pointed = false;
  // A move, not an enter: a card that comes up under a pointer at rest is not being pointed at.
  node.addEventListener('pointermove', () => { pointed = true; });
  const tick = (): void => {
    const now = Date.now(), gone = now - ticked;
    ticked = now;
    // Asked, not heard: a card that goes from under the pointer never hears it leave.
    if (pointed && !node.matches(':hover')) pointed = false;
    if (pointed || node.contains(document.activeElement) || node.closest('[inert]') || !node.checkVisibility()) return;
    for (const [id, x] of held) if (goes(x.m) && !x.away && x.el.isConnected && (x.left -= gone) <= 0) putAway(id);
  };

  /** Each box round a control that cuts it, the innermost first, and between what heights that box shows it: its own scroll
   *  padding is what stands over its ends, and what is stuck there itself needs none. */
  function* round(n: Element): Generator<{ s: Element; scrolls: boolean; high: number; low: number }> {
    for (let s = n.parentElement, stuck = false, at: Element = n; s; at = s, s = s.parentElement) {
      stuck ||= getComputedStyle(at).position === 'sticky';
      const cs = getComputedStyle(s);
      if (cs.overflowY === 'visible') continue;
      const box = s.getBoundingClientRect(), pad = (v: string): number => (stuck ? 0 : parseFloat(v) || 0);
      yield { s, scrolls: /auto|scroll/.test(cs.overflowY), high: Math.max(box.top, 0) + pad(cs.scrollPaddingTop), low: Math.min(box.bottom, innerHeight) - pad(cs.scrollPaddingBottom) };
    }
  }

  /** Whether any of a control shows. One under what docks doesn't: with focus in the cards, no scroll padding says so. */
  const inSight = (n: Element): boolean => {
    const r = n.getBoundingClientRect();
    if (!node.hidden && node.dataset.dock && !node.contains(n) && r.top >= node.getBoundingClientRect().top) return false;
    for (const { high, low } of round(n)) if (r.bottom <= high || r.top >= low) return false;
    return r.bottom > 0 && r.top < innerHeight;
  };

  /** A dock makes the page shorter, so what had focus may be past its end: each box that scrolls round it brings it back. It
   *  stays put where it is in sight, and never goes past the box's head. */
  const reveal = (n: Element): void => {
    for (const { s, scrolls, high, low } of round(n)) {
      if (!scrolls) continue;
      const r = n.getBoundingClientRect();
      if (r.bottom + RING <= low) continue;
      const by = Math.min(r.bottom + CLEAR - low, r.top - CLEAR - high);
      if (by > 0) s.scrollBy({ top: by, behavior: 'instant' });
    }
  };

  /** Keyboard focus never stays under a card: the page scrolls it out, by just as much as it is under. */
  const clear = (n: Element | null): void => {
    if (node.hidden || !n || node.contains(n) || !n.matches(':focus-visible')) return;
    if (node.dataset.dock) { reveal(n); return; }
    const r = n.getBoundingClientRect(), d = dock.getBoundingClientRect();
    // Clear of the whole stack over it, not of the one it is under: past the card, it could come to rest under "2 more".
    const beside = [...dock.children].map((c) => c.getBoundingClientRect()).filter((c) => r.left < c.right && r.right > c.left);
    if (!beside.some((c) => r.top < Math.min(c.bottom, d.bottom) && r.bottom > Math.max(c.top, d.top))) return;
    const by = r.bottom - Math.max(d.top, Math.min(...beside.map((c) => c.top))) + CLEAR;
    for (let s = n.parentElement; s; s = s.parentElement) if (/auto|scroll/.test(getComputedStyle(s).overflowY) && s.scrollHeight > s.clientHeight) { s.scrollBy({ top: by, behavior: 'instant' }); return; }
  };
  // On the next frame: the browser's own scroll to what took focus comes first. A window or tab that comes back fires this
  // again on the control that kept focus: if that was out of sight, the person scrolled it there, and it stays (#6590).
  // Asked at once, before a scroll or a fit looks again.
  const onFocus = (e: FocusEvent): void => { const n = e.target, again = n === looked && n !== saw; if (over && !copying && !node.contains(n as Node)) foldTo(); requestAnimationFrame(() => { if (n === document.activeElement) { if (!again) clear(n as Element); look(); } }); };
  document.addEventListener('focusin', onFocus);

  /** After a change, focus that was in the cards and has nowhere to be: back where it came from, or to what is still here.
   *  Whether it was in sight is asked before the change (`seen`), as the change may dock a card over it. One that wasn't takes
   *  focus where it is: it is noted first, as `onFocus` hears it next. */
  const settle = (had: boolean, seen: Element | null, at: Element | null, card: Element | null): void => {
    if (!had || (node.contains(document.activeElement) && shows(document.activeElement))) return;
    const name = at instanceof HTMLElement ? at.dataset.p3 : undefined;
    // On its card while that shows: the same control, by its hook or as the summary, which has none; else what the card has (#6946).
    const here = card?.isConnected ? card : null;
    const same = name === 'message-more' && more.isConnected ? more : here && ((name ? here.querySelector<HTMLElement>(`[data-p3="${name}"]`) : null)
      // Else the card's closing button, which writes nothing: an action there could be pressed by an Enter meant for another.
      ?? here.querySelector<HTMLElement>(at?.tagName === 'SUMMARY' && here.querySelector('summary') ? 'summary' : '.p3-msgcard-acts button:last-child'));
    const before = from;
    const back = from?.isConnected && from !== document.body && from.checkVisibility() && !from.closest('[inert]') ? from : null;
    const to = same ?? back ?? (shows(line) ? line : more.isConnected ? more : null) ?? document.querySelector<HTMLElement>('.p3-rail [aria-current]');
    looked = to; saw = to === seen ? to : null;
    to?.focus({ preventScroll: true });
    if (node.contains(document.activeElement)) from = before;
  };
  const change = (act: () => void): void => {
    const at = document.activeElement;
    const had = node.contains(at), card = had ? at!.closest('[data-p3="message-card"]') : null;
    look();
    const seen = had && from && inSight(from) ? from : null;
    const y = dock.scrollTop;
    act();
    draw(card);
    // A card drawn again, or moved in the stack, leaves the stack scrolled where it was.
    if (had) dock.scrollTop = y;
    settle(had, seen, at, card);
  };
  /** What came in this pass and is still to be read. Read once it is over, all of a line's at once: written one by one, only
   *  the last would be heard (#6589). A new node each, so one that comes back in the same words is a change, and is read again. */
  const fresh = new Set<MessageId>();
  const read = (): void => {
    const all = inOrder().filter((x) => fresh.has(x.m.id));
    fresh.clear();
    for (const l of [alert, status]) {
      const own = all.filter((x) => (x.m.level === 'danger') === (l === alert));
      if (own.length) l.replaceChildren(...own.map((x) => h('p', undefined, `${LEVELS[x.m.level].name}: ${lineOf(x.m)}`)));
    }
  };
  const speak = (m: Message): void => { if (!fresh.size) queueMicrotask(read); fresh.add(m.id); };

  const put = (m: Message, el: HTMLElement): void => change(() => {
    // A card that was away comes back as a new one: Details closed.
    if (held.get(m.id)?.away) el.replaceChildren();
    held.set(m.id, { m, at: held.get(m.id)?.at ?? (count += 1), el, away: false, left: INFO_MS });
    fill(m.id);
  });
  const putAway = (id: MessageId): void => { const x = held.get(id); if (x) change(() => { x.away = true; }); };

  cleanups.push(() => { document.removeEventListener('focusin', onFocus); document.removeEventListener('scroll', look, true); document.removeEventListener('pointerdown', onPress); if (timer !== null) clearInterval(timer); held.clear(); node.remove(); alert.remove(); status.remove(); });
  return {
    node, lines: [alert, status], fit,
    put: (m) => {
      const was = held.get(m.id);
      if (was && drawnOf(was.m) === drawnOf(m)) { was.m = m; return; }
      const said = was && !was.away && was.m.level === m.level && lineOf(was.m) === lineOf(m);
      const el = was?.el ?? hook(h('article', 'p3-msgcard'), 'message-card');
      el.dataset.message = m.id;
      put(m, el);
      if (!said && !m.heard) speak(m);
    },
    recall: (id) => {
      const x = held.get(id);
      if (!x?.away) return;
      x.at = count += 1;
      put(x.m, x.el);
      speak(x.m);
    },
    drop: (id) => {
      const was = held.get(id);
      if (!was) return;
      change(() => { held.delete(id); was.el.remove(); });
    },
  };
};
