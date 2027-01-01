/** Start's agent card and its steps, drawn (#6310). The words and which view shows are `state/agent-setup.ts`'s. */
import { AGENT_COPY, AGENT_MESSAGE, agoOf, connected, waited, type AgentSeen } from '../state/agent-setup';
import { copyText } from '../ui/copy-text';
import { glyph, h, hook } from './dom';

export type AgentLend = {
  readonly read: () => AgentSeen | null;
  /** Switch the link on or off: the person's own press, never anything else (Q-AG5 A). */
  readonly connect: (on: boolean) => void;
  /** Figma's own list of apps that can connect (Q-AG6 A). */
  readonly openList: () => void;
};

let open = false;
/** Q-AG3 B: this person took the message from this card, so Updates opens for their agent's first write, once. */
let awaited = false;
/** It has opened, or been passed up, since the link was switched on: a second copy doesn't start it again. */
let used = false;
export const agentOpensUpdates = (): boolean => { const was = awaited; awaited = false; used ||= was; return was; };
/** The link went off, so the agent this card sent for is gone. */
export const agentLinkOff = (): void => { awaited = false; used = false; };
/** A brand was chosen by hand and the person went on with it: no agent is being waited for. */
export const agentNotAwaited = (): void => { awaited = false; };
/** Whether the last copy reached the clipboard; null before one. */
let copied: boolean | null = null;
export const agentSetupOpen = (): boolean => open;

/** What the drawing depends on, so the page draws again only when it would look different. */
export const agentDrawn = (lend: AgentLend): string => {
  const a = lend.read();
  return JSON.stringify([open, a?.on ?? false, a?.standby ?? false, a?.heard ?? null, a?.check ?? null]);
};

/** What a screen reader is told, on a line that stays over redraws: a live region drawn with its words already in it is
 *  often not read. */
export const agentSaid = (lend: AgentLend): string => {
  const a = lend.read();
  if (!open && !connected(a)) return '';
  const copyLine = copied === false ? AGENT_COPY.select : copied ? AGENT_COPY.copiedNow : '';
  const state = a?.on && a.standby ? AGENT_COPY.standby : connected(a) ? AGENT_COPY.connectedTitle : '';
  return [state, open ? copyLine : ''].filter(Boolean).join(' ');
};

/** Where focus goes when the control that had it is gone after a redraw: the step's own action, else the heading. */
export const agentFocus = (page: HTMLElement): void => {
  const to = ['start-agent-on', 'start-agent-copy', 'start-agent-title', 'start-agent-connect']
    .map((k) => page.querySelector<HTMLElement>(`[data-p3="${k}"]`)).find((n) => !!n);
  to?.focus({ preventScroll: true });
};
const heading = (text: string): HTMLElement => { const t = hook(h('h2', 'p3-start-waytitle', text), 'start-agent-title'); t.tabIndex = -1; return t; };

const button = (role: string, label: string, cls: `p3-${string}`, go: () => void): HTMLButtonElement => {
  const b = hook(h('button', cls, label), role);
  b.type = 'button';
  b.onclick = go;
  return b;
};
const say = (title: string, line: string): Node[] => [h('h2', 'p3-start-waytitle', title), h('p', 'p3-review-hint', line)];
const card = (role: string, ...kids: Node[]): HTMLElement => {
  const el = hook(h('div', 'p3-docs-card'), role);
  el.append(...kids);
  return el;
};
const messageBox = (): HTMLTextAreaElement => {
  const box = hook(h('textarea', 'p3-start-paste'), 'start-agent-message');
  box.readOnly = true;
  box.value = AGENT_MESSAGE;
  box.setAttribute('aria-label', AGENT_COPY.message);
  return box;
};
const copy = (redraw: () => void): void => { awaited = !used; void copyText(AGENT_MESSAGE).then((done) => { copied = done; redraw(); }); };

/** The card on Start, under the brand color (Q-AG1 A). */
export const agentCard = (lend: AgentLend, redraw: () => void): HTMLElement => {
  const a = lend.read();
  // A copy's answer is about the press that made it.
  const show = (): void => { open = true; redraw(); };
  if (a && connected(a)) {
    return card('start-agent-card', ...say(AGENT_COPY.connectedTitle, AGENT_COPY.last(a.heard!.cmd, agoOf(a.heard!.at, Date.now()))),
      button('start-agent-connect', AGENT_COPY.again, 'p3-btn', () => { copied = null; copy(redraw); show(); }));
  }
  return card('start-agent-card', ...say(AGENT_COPY.title, a?.on && a.standby ? AGENT_COPY.standby : AGENT_COPY.line), button('start-agent-connect', AGENT_COPY.connect, 'p3-btn', () => { copied = null; show(); }));
};

/** The three steps, then waiting, then connected. `clock` takes the timer that moves the wait on. */
export const agentPage = (lend: AgentLend, redraw: () => void, clock: (tick: () => void) => void): Node[] => {
  const a = lend.read(), on = !!a?.on;
  const back = button('start-agent-back', '', 'p3-btn p3-btn-ghost p3-start-back', () => { open = false; redraw(); });
  back.append(glyph('chevl'), AGENT_COPY.back);
  const does = h('ul', 'p3-start-agentdoes');
  does.append(...AGENT_COPY.doesList.map((t) => h('li', 'p3-review-hint', t)));
  const about = card('start-agent-does', h('h2', 'p3-start-waytitle', AGENT_COPY.does), does, h('p', 'p3-review-hint', AGENT_COPY.closing));
  if (a && connected(a)) {
    const seen = h('ul', 'p3-start-agentseen');
    for (const t of [AGENT_COPY.asked, a.heard!.read === 'bridge' ? AGENT_COPY.answered : AGENT_COPY.read]) {
      const li = h('li', 'p3-review-hint');
      li.append(glyph('check'), t);
      seen.append(li);
    }
    const number = hook(h('p', 'p3-start-check'), 'start-agent-check');
    number.append(h('span', 'p3-review-hint', AGENT_COPY.check), h('strong', 'p3-start-checknumber', a.check));
    // What the card's "Copy the setup message" did: said, and the message itself where the clipboard refused it.
    const asked: Node[] = copied === null ? [] : [h('p', 'p3-review-hint', copied ? AGENT_COPY.copiedNow : AGENT_COPY.select), ...(copied ? [] : [messageBox()])];
    return [back, card('start-agent-connected', heading(AGENT_COPY.connectedTitle), seen, number, h('p', 'p3-review-hint', AGENT_COPY.checkLine), ...asked),
      card('start-agent-next', ...say(AGENT_COPY.next, AGENT_COPY.nextLine)), about];
  }
  const list = hook(h('ol', 'p3-start-steps'), 'start-agent-steps');
  const step = (n: number, state: 'done' | 'now' | 'next', title: string, kids: Node[]): void => {
    const li = h('li', 'p3-start-step');
    li.dataset.state = state;
    if (state === 'now') li.setAttribute('aria-current', 'step');
    const mark = h('span', 'p3-start-stepmark');
    mark.setAttribute('aria-hidden', 'true');
    mark.append(state === 'done' ? glyph('check') : String(n));
    const body = h('div', 'p3-start-stepbody');
    body.append(state === 'now' ? heading(title) : h('h2', 'p3-start-waytitle', title), ...kids);
    li.append(mark, body);
    list.append(li);
  };
  const how = h('details', 'p3-review-more');
  how.append(h('summary', 'p3-review-whysum', AGENT_COPY.how), h('p', 'p3-review-hint', AGENT_COPY.howLine),
    button('start-agent-list', AGENT_COPY.howLink, 'p3-btn', () => lend.openList()));
  step(1, 'next', AGENT_COPY.app, [h('p', 'p3-review-hint', AGENT_COPY.appLine), how]);
  const box = messageBox();
  if (!on) {
    step(2, 'now', AGENT_COPY.copy, [h('p', 'p3-review-hint', AGENT_COPY.copyLine),
      button('start-agent-on', AGENT_COPY.turnOn, 'p3-btn p3-btn-primary', () => { copy(redraw); lend.connect(true); }), box]);
    step(3, 'next', AGENT_COPY.paste, [h('p', 'p3-review-hint', AGENT_COPY.pasteLine)]);
  } else {
    // Until a copy has happened (the link may have been on before these steps), the message shows and is there to copy.
    const got = copied === true;
    step(2, got ? 'done' : 'now', got ? AGENT_COPY.copied : AGENT_COPY.on, [
      ...(got ? [] : [...(copied === false ? [h('p', 'p3-review-hint', AGENT_COPY.select)] : []), box]),
      button('start-agent-copy', got ? AGENT_COPY.copyAgain : AGENT_COPY.copyFirst, got ? 'p3-btn p3-btn-ghost' : 'p3-btn p3-btn-primary', () => copy(redraw))]);
    const cancel = button('start-agent-cancel', AGENT_COPY.cancel, 'p3-btn', () => { copied = null; lend.connect(false); });
    // On standby nothing an agent sends arrives here, so there is nothing to wait for (#4539).
    if (a!.standby) step(3, 'next', AGENT_COPY.paste, [hook(h('p', 'p3-review-hint', AGENT_COPY.standby), 'start-agent-standby'), cancel]);
    else {
      const time = hook(h('p', 'p3-review-hint', waited(a!.since, Date.now())), 'start-agent-waited');
      clock(() => { time.textContent = waited(a!.since, Date.now()); });
      step(3, got ? 'now' : 'next', AGENT_COPY.waiting, [h('p', 'p3-review-hint', AGENT_COPY.waitingLine), time, cancel]);
    }
  }
  const steps = h('div', 'p3-docs-card');
  steps.append(list);
  return [back, steps, about];
};
