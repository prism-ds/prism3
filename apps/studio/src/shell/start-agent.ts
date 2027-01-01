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
/** Whether the last copy reached the clipboard; null before one. */
let copied: boolean | null = null;
export const agentSetupOpen = (): boolean => open;

/** What the drawing depends on, so the page draws again only when it would look different. */
export const agentDrawn = (lend: AgentLend): string => {
  const a = lend.read();
  return JSON.stringify([open, a?.on ?? false, a?.heard ?? null, a?.check ?? null]);
};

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
const copy = (redraw: () => void): void => { void copyText(AGENT_MESSAGE).then((done) => { copied = done; redraw(); }); };

/** The card on Start, under the brand color (Q-AG1 A). */
export const agentCard = (lend: AgentLend, redraw: () => void): HTMLElement => {
  const a = lend.read();
  const show = (): void => { open = true; redraw(); };
  if (a && connected(a)) {
    return card('start-agent-card', ...say(AGENT_COPY.connectedTitle, AGENT_COPY.last(a.heard!.cmd, agoOf(a.heard!.at, Date.now()))),
      button('start-agent-connect', AGENT_COPY.again, 'p3-btn', () => { copy(redraw); show(); }));
  }
  return card('start-agent-card', ...say(AGENT_COPY.title, AGENT_COPY.line), button('start-agent-connect', AGENT_COPY.connect, 'p3-btn', show));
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
    const title = h('h2', 'p3-start-waytitle', AGENT_COPY.connectedTitle);
    title.setAttribute('role', 'status');
    return [back, card('start-agent-connected', title, seen, number, h('p', 'p3-review-hint', AGENT_COPY.checkLine)),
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
    body.append(h('h2', 'p3-start-waytitle', title), ...kids);
    li.append(mark, body);
    list.append(li);
  };
  const how = h('details', 'p3-review-more');
  how.append(h('summary', 'p3-review-whysum', AGENT_COPY.how), h('p', 'p3-review-hint', AGENT_COPY.howLine),
    button('start-agent-list', AGENT_COPY.howLink, 'p3-btn', () => lend.openList()));
  step(1, 'next', AGENT_COPY.app, [h('p', 'p3-review-hint', AGENT_COPY.appLine), how]);
  const box = hook(h('textarea', 'p3-start-paste'), 'start-agent-message');
  box.readOnly = true;
  box.value = AGENT_MESSAGE;
  box.setAttribute('aria-label', AGENT_COPY.message);
  if (!on) {
    step(2, 'now', AGENT_COPY.copy, [h('p', 'p3-review-hint', AGENT_COPY.copyLine),
      button('start-agent-on', AGENT_COPY.turnOn, 'p3-btn p3-btn-primary', () => { copy(redraw); lend.connect(true); }), box]);
    step(3, 'next', AGENT_COPY.paste, [h('p', 'p3-review-hint', AGENT_COPY.pasteLine)]);
  } else {
    const failed = copied === false;
    const said = h('p', 'p3-review-hint', failed ? AGENT_COPY.select : '');
    said.setAttribute('role', 'status');
    step(2, 'done', copied ? AGENT_COPY.copied : AGENT_COPY.on, [...(failed ? [said, box] : []), button('start-agent-copy', AGENT_COPY.copyAgain, 'p3-btn p3-btn-ghost', () => copy(redraw))]);
    const time = hook(h('p', 'p3-review-hint', waited(a!.since, Date.now())), 'start-agent-waited');
    clock(() => { time.textContent = waited(a!.since, Date.now()); });
    step(3, 'now', AGENT_COPY.waiting, [h('p', 'p3-review-hint', AGENT_COPY.waitingLine), time,
      button('start-agent-cancel', AGENT_COPY.cancel, 'p3-btn', () => { copied = null; lend.connect(false); })]);
  }
  const steps = h('div', 'p3-docs-card');
  steps.append(list);
  return [back, steps, about];
};
