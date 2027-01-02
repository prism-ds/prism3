/**
 * THE AGENT LINK'S PANEL CONTROL — UI IFRAME side: the Agent toggle at the rail's foot.
 *
 * IN THE RAIL SINCE #5866 (the owner, 2026-12-22, Q5866.3 A, Q5866.8 A and Q5866.9 A): the switch on the top bar became a rail
 * tile above the foot's divider, over Minimize: its glyph in an outlined box while the link is off and a solid one while it is
 * on, with "Agent on" or "Agent off" under it. It is still a `role="switch"` button, `aria-checked` for on or off, with the same
 * hook (`agent-toggle`), and one press still posts `agent-link`. The pairing prompt opens beside it. While the desktop bridge
 * waits for its code, a "!" stays on the box, "Not now" pressed or not. The same "!" shows while the link is on and nothing
 * is listening (#5947, owner decision A, 2026-12-27), and the tooltip says which of the two it is. "Running" beside the switch (#2368) is gone: its line,
 * the warning that closing stops the run, is the tooltip and the description. The history below is kept as written.
 *
 * THE SWITCH SINCE #3083 (the owner's Q3083.5 B, Q3083.6 A and Q3083.7 B, 2026-10-28): the tile below became a bare
 * "Agent" and the chrome's switch (`dom.ts` `switchEl`) at a bar-only size, on the bar ground, in the same slot and with
 * the same hook (`agent-toggle`). It is a `role="switch"` button named "Agent", `aria-checked` for on or off, and a click
 * still posts `agent-link`. The tile's green dot and the on mark's fill and edge (Q738 A, Q788 C) are gone: the switch's
 * on state says it. At 380 the label drops and the switch stands alone.
 *
 * PLACEMENT SINCE Q731 (the owner, 2026-10-26): the Agent tile is on the top bar again, in the place Minimize held
 * (after the brand, before Update file), and Minimize is at the rail's foot, where #2909 had put the Agent tile. The tile
 * keeps its toggle, its `aria-pressed` and its green dot; on the bar it shows its label where the bar's tiles do.
 *
 * PLACEMENT (UI redesign S1.4, IA-3 and D6; the owner's top-bar decision T7 A, 2026-10-05): a bar tile like Theme,
 * Activity and Export (`dom.ts` `tile`), its glyph over "Agent", in the stable `bar-agent` slot the frame renders
 * (`apps/studio/src/shell/frame.ts`) and never clears, which the bar places between Theme and Activity. A click
 * switches the link; its name is "Agent", with `aria-pressed` for on or off; a green dot sits on the glyph
 * while the link is on. Until T7 it was the "Agent: Off" chip, which opened a popover holding the switch, a line on
 * what the link does and the link's status; the chip and the popover are gone. The status now lives in the Activity
 * drawer (#2213, the owner's N1 A and AS1 A, 2026-10-06): a short status at the far right of its bar row, beside the
 * caret, and the full status line (`agentLinkStatusText`) as the open drawer's first line and the short status's tooltip
 * and accessible name. Since #3113 (Q3113.7 A) the short status is the link's glyph, a dot and one word
 * (`agentLinkWord`: "Listening"), and the full line speaks in operation words with a relative age. The tile reports both with each published state (`setAgentLinkStatus`,
 * `shell/activity.ts`). A change of the short status INTO "Agent error" or "Agent not listening" is announced once,
 * politely, through one persistent live region the tile owns (#2275, the owner's Q86 B, 2026-10-07; below). Both are styled by the chrome stylesheet (`apps/studio/src/chrome.css`), so they carry no
 * inline value and follow the chrome's theme.
 *
 * It is mounted by the plugin's own UI entry (`ui/entry.ts`) beside the shared studio UI rather than inside
 * it: the web build carries none of it. The frame mounts and unmounts with the app view (the start screen
 * has none), so the tile is built once and moved into whichever slot is in the document.
 *
 * THE STRIP (#2949; the owner's Q1 A, Q2 A, Q3 A and Q600 A, 2026-10-23). A Minimize tile sits at the rail's foot
 * (`rail-minimize`, Q731; on the top bar from #2909 until then). It asks the main thread to shrink the window to a one-row strip (`minimize-ui`), and the main
 * thread answers `ui-minimized`, the authority as for the link. Minimize does not depend on the link (the owner's
 * direction on #2909, 2026-10-24): it is drawn and works whether the link is on or off. Minimized, the document shows
 * only the strip (`html[data-strip]`, `chrome.css`). While the link is on, the strip holds the link's dot, its status in
 * the Activity drawer's words plus the running or last command and its age (`agentStripText`), Restore, and Turn off,
 * which turns the link off and so restores the window too (`main.ts`). While the link is off, it holds the product's
 * name and Restore only (`STRIP_IDLE`; placeholder wording, Q2909.10 A). Everything else stays mounted under it, only not drawn, so Restore returns to the same page and state. The
 * strip is built once and appended to `<body>`, like the live region, since the frame comes and goes with the app view.
 * While an Update file run goes (#4992 S3, board B11), the strip's line is the run's, as the top bar's button says it plus
 * the row running now ("Updating · 4 of 7 · Veil", `watchUpdateRun`), in place of the link's line; a link error still wins.
 *
 * THE LIBRARY HOME'S SWITCH (#2879; the owner's Q613 3 A, 2026-10-23). The library home (`apps/studio/src/shell/home.ts`)
 * holds a card with an empty slot, `home-agent`. This fills it with "Agent link", the link's full status line, and the
 * chrome's switch (`switchEl`). It is a second control on the ONE state: a click posts `agent-link` exactly as the tile
 * does, and both render from the same published `agent-link-state`, so they cannot disagree.
 *
 * It does these things and owns no state of its own:
 *   · a click posts `agent-link` with the opposite of the state the main thread last published — the
 *     main thread is the authority on whether the link is on;
 *   · it renders every `agent-link-state` the main thread posts, and tells Activity whether the link is on;
 *   · and, while the link is on, the socket to the local desktop bridge (transport B) — the main thread has
 *     no network, so the iframe holds it and relays envelopes (`agent-bridge-relay.ts`). In the network build and the
 *     dev build only (#3147): "Prism3 Studio Offline" carries no socket and offers the mailbox only.
 *
 * Compiled under `tsconfig.ui.json` (DOM, no plugin typings); reaches the main thread only by
 * `parent.postMessage`, like `apps/studio/src/write-adapter.ts`.
 */
import type { UiToMain } from './messages';
import type { AgentLinkState } from './agent-protocol';
import { NODE_WRITE_COMMANDS } from './run-guard';
import { createBridgeRelay } from './agent-bridge-relay';
import { agentStartLine, nextAgentBusy } from './agent-run-notice';
import type { AgentBusy } from './agent-run-notice';
import type { BridgePairing, WsLike } from './agent-bridge-relay';
import { codeShaped } from './bridge-auth';
import { glyph, h, hook, switchEl, tile } from '../../studio/src/shell/dom';
import { HOME_COPY } from '../../studio/src/shell/home';
import { copyText } from '../../studio/src/ui/copy-text';
import { OP_TITLE, setAgentLinkStatus } from '../../studio/src/shell/activity';
import { watchUpdateRun } from '../../studio/src/shell/update-file';

/** The frame's stable slot for the toggle, by its hook: at the rail's foot since #5866 (on the top bar from Q731 until then). */
const SLOT = '[data-p3="rail-agent"]';
/** Q731: Minimize's slot at the rail's foot, where the Agent tile was (on the top bar from #2909 until then). */
const MIN_SLOT = '[data-p3="rail-minimize"]';
/** The library home's slot for its switch (#2879), by its hook. */
const HOME_SLOT = '[data-p3="home-agent"]';
/** And its slot for Rebind's button, under the card the home draws. */
const REBIND_SLOT = '[data-p3="home-rebind"]';

/** #3113 (Q3113.7 A): each agent command in operation words, the Activity drawer's titles where the command is one of its
 *  operations. DRAFT wording for the rest, except "Adopt variants"
 *  (approved by the owner, 2027-01-01). */
export const AGENT_CMD_WORDS: Readonly<Record<string, string>> = {
  status: 'Status', 'apply-theme': OP_TITLE['apply'], 'build-components': OP_TITLE.components, 'file-setup': OP_TITLE.filesetup,
  'style-guide': OP_TITLE.styleguide, prune: OP_TITLE.prune, readback: OP_TITLE.readback, 'draw-specs': OP_TITLE.specs,
  'update-components': 'Update file', 'update-file': 'Update file', 'capture-baseline': 'Record the sets', 'adopt-members': 'Adopt variants', 'panels-clean': 'Clean up usage',
  'updates-off': 'Updates off',  // #4994 PR B: approved, the owner's decision B on #5005 (2026-12-06).
  // #5329 Q5316.1 A: every node write is the one Layer edits operation.
  ...Object.fromEntries(NODE_WRITE_COMMANDS.map((c) => [c, OP_TITLE.layeredits])),
};
/** A relative age in words (Q3113.7 A; DRAFT): "just now" under a minute, then minutes, hours and days ago. Pure. */
export const agoWords = (ms: number): string => {
  const s = Math.max(0, Math.floor(ms / 1000));
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const hrs = Math.floor(m / 60);
  return hrs < 24 ? `${hrs} h ago` : `${Math.floor(hrs / 24)} d ago`;
};

/** The link's full status line, from the published state (the old popover's words; since #2213, the open Activity drawer's
 *  first line). Since #3113 (Q3113.7 A) in operation words with a relative age: "Listening for agent commands (in this
 *  file, every 2 s). Last: Build set, built 48 variants, 2 min ago." DRAFT wording, except how it listens and "nothing is
 *  connected" (approved by the owner, 2027-01-01). `now` is milliseconds since the
 *  epoch. `bridgeHeld` (#3297): the relay was told another paired instance holds the desktop bridge (Prism3 open with the
 *  link on in another file), so this one listens on its mailbox and the line says why. Pure. */
export const agentLinkStatusText = (s: AgentLinkState | null, now: number = Date.now(), bridgeHeld = false): string => {
  if (!s || !s.on) return 'Off — agent commands are ignored.';
  const every = `${Math.round(s.pollMs / 100) / 10} s`;
  const how = [s.transports.mailbox && `in this file, every ${every}`, s.transports.bridge && 'through the desktop bridge'].filter(Boolean).join(', and ');
  // #4539: on standby the mailbox is another window's, so the line says that instead of "not listening".
  const listening = (how ? `Listening for agent commands (${how}).` : s.standby ? MAILBOX_HELD_LINE : 'On, but not listening: nothing is connected.')
    + (how && s.standby ? ` ${MAILBOX_HELD_LINE}` : '')
    + (bridgeHeld && !s.transports.bridge ? ` ${BRIDGE_HELD_LINE}` : '');
  const c = s.lastCommand;
  const at = c ? Date.parse(c.finishedAt) : NaN;
  const words = c ? c.headline.replace(/^[^\p{L}\p{N}]+/u, '').trim() : '';
  const last = c
    ? ` Last: ${AGENT_CMD_WORDS[c.cmd] ?? c.cmd}${words ? `, ${words}` : ''}${Number.isNaN(at) ? '' : `, ${agoWords(now - at)}`}.`
    : ' No command yet.';
  const inbox = s.inboxError ? ` Inbox error: ${s.inboxError.replace(/[.\s]+$/, '')}.` : '';
  return listening + last + inbox;
};

/** #3297: the full line's note while another Prism3 instance holds the desktop bridge. DRAFT wording, for the owner (the
 *  PR's Owner Q-block). The short word stays "Listening · mailbox", which is true and holds still. */
export const BRIDGE_HELD_LINE = 'The desktop bridge is connected to Prism3 in another file, so its commands run there. To use it here, turn the agent link off in that file.';

/** #4539 (the owner's option A, 2026-12-07): the full line's note while another Prism3 window with the link on in this
 *  file holds its mailbox, so this one takes no command sent through the file. Owner-approved 2026-12-07. */
export const MAILBOX_HELD_LINE = 'Another Prism3 window has the agent link on in this file and takes the commands sent through it. This one takes over if that one stops.';
/** #4539: the bar row's word, and the short status, while this window is on standby with no bridge. Owner-approved 2026-12-07. */
export const STANDBY_WORD = 'Standby';
export const STANDBY_SHORT = 'Agent on standby';

/** #3113 (Q3113.7 A): the bar row's one word for the link, beside its glyph and dot: nothing while it is off, "Error" for
 *  an inbox error, "Not listening" while it is on with no transport listening, otherwise "Listening". The error states
 *  draw in the chrome's error inks. Since #3147 Phase 1 the listening word names the transport commands arrive by:
 *  "Listening · bridge" while the desktop bridge is connected (the mailbox is still read; the full line names both),
 *  otherwise "Listening · mailbox". Both are approved (Q3204.3 A), as is the Offline word below. `bridgeBuilt` is whether this build
 *  carries the bridge at all (`PRISM3_NETWORK`): "Prism3 Studio Offline" has none, so its word is "Listening · mailbox
 *  only" (Q3204.2 A). Pure. */
export const agentLinkWord = (s: AgentLinkState | null, bridgeBuilt = true): { readonly text: string; readonly error: boolean } | null => {
  if (!s || !s.on) return null;
  if (s.inboxError) return { text: 'Error', error: true };
  if (s.standby && !s.transports.bridge) return { text: STANDBY_WORD, error: false };
  if (nothingListens(s)) return { text: 'Not listening', error: true };
  if (!bridgeBuilt) return { text: 'Listening · mailbox only', error: false };
  return { text: `Listening · ${s.transports.bridge ? 'bridge' : 'mailbox'}`, error: false };
};

/** #3204 (Q3204.1 A): the pairing prompt's words, by where pairing stands. Approved (Q3204.4 A); `wrongCode`, reworded
 *  for the code's 10-minute window (Q3204.5 A), approved as Q3204.7 A; `neededAgain`, shown only after a failed attempt
 *  forgot a code (#3764), approved as Q-PC1 B. Like `wrongCode`, it clears when the next code is submitted. `line` is the
 *  prompt's one line; `error` is the line under the field, or null. Nothing is asked while pairing is 'none'. Pure. */
export const PAIR_WORDS = {
  title: 'Pair with the desktop bridge',
  line: 'Enter the code from the desktop bridge. Your agent can show it too. Prism3 asks once on each computer.',
  refusedLine: 'The bridge no longer accepts this computer\'s pairing. Enter its current code.',
  label: 'Pairing code',
  placeholder: 'XXXX-XXXX',
  submit: 'Pair',
  busy: 'Pairing…',
  later: 'Not now',
  wrongCode: 'The bridge did not accept that code. A code works once, for 10 minutes. Ask your agent for a current one.',
  neededAgain: 'The connection closed before pairing finished. Ask your agent for a new code.',
  badShape: 'A pairing code is 8 letters and digits, such as 7KQ4-M2XR.',
} as const;
export const pairPromptText = (p: BridgePairing): { readonly line: string; readonly error: string | null; readonly busy: boolean } | null => {
  if (p === 'none') return null;
  if (p === 'refused') return { line: PAIR_WORDS.refusedLine, error: null, busy: false };
  if (p === 'wrong-code') return { line: PAIR_WORDS.line, error: PAIR_WORDS.wrongCode, busy: false };
  if (p === 'needed-again') return { line: PAIR_WORDS.line, error: PAIR_WORDS.neededAgain, busy: false };
  return { line: PAIR_WORDS.line, error: null, busy: p === 'pairing' };
};

/** On, with no transport to receive a command, and not because another window holds the mailbox (#4539). Pure. */
export const nothingListens = (s: AgentLinkState | null): boolean =>
  !!s?.on && !s.standby && !s.transports.mailbox && !s.transports.bridge;

/** The link's short status for the Activity drawer's bar row (#2213, the owner's AS1 A, 2026-10-06): nothing while the
 *  link is off; "Agent error" (the error ink) for an inbox error; "Agent not listening" (the error ink) while it is on
 *  with no transport listening; otherwise "Agent listening" (quiet). Pure. */
export const agentLinkShortStatus = (s: AgentLinkState | null): { readonly text: string; readonly error: boolean } | null => {
  if (!s || !s.on) return null;
  if (s.inboxError) return { text: 'Agent error', error: true };
  if (s.standby && !s.transports.bridge) return { text: STANDBY_SHORT, error: false };
  if (nothingListens(s)) return { text: 'Agent not listening', error: true };
  return { text: 'Agent listening', error: false };
};

/** An age in the strip's words (#2949): seconds under a minute, then whole minutes, then whole hours. Pure. */
export const agentAge = (ms: number): string => {
  const s = Math.max(0, Math.floor(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h`;
};

/** The strip's one line (#2949, the owner's Q2 A and Q3 A): the short status, and while it is not an error state, the
 *  command running with how long it has run, or the last command with how long ago it finished. Nothing while the link is
 *  off. `running` is the command the panel was told started and not yet finished (`agent-started`, `agent-finished`);
 *  `now` is milliseconds since the epoch. Pure. */
export const agentStripText = (s: AgentLinkState | null, running: { readonly cmd: string; readonly since: number } | null, now: number):
  { readonly text: string; readonly error: boolean } | null => {
  const short = agentLinkShortStatus(s);
  if (!short || short.error) return short;
  if (running) return { text: `Agent running ${AGENT_CMD_WORDS[running.cmd] ?? running.cmd}… ${agentAge(now - running.since)}`, error: false };  // #4185 D: the command in operation words, as the status line names it, never its wire name.
  const last = s?.lastCommand;
  const at = last ? Date.parse(last.finishedAt) : NaN;
  if (!last || Number.isNaN(at)) return { text: `${short.text} · no command yet`, error: false };
  return { text: `${short.text} · last: ${AGENT_CMD_WORDS[last.cmd] ?? last.cmd} ${agoWords(now - at)}`, error: false };  // #4185 D: the same words and the same age as the status line ("2 min ago"), one format for one fact.
};

/** The Agent toggle's words (#5866, Q5866.9 A): the label under its box, and its accessible name, so what is seen is what is
 *  said (WCAG 2.5.3). It replaced "Agent link, agent link on" (#5149). Pure. */
export const agentSwitchName = (on: boolean): string => (on ? 'Agent on' : 'Agent off');
/** #5866 (Q5866.8 A): the tooltip and the description while the desktop bridge waits for its code. */
export const PAIR_NEEDED = 'Agent is on. The desktop bridge still needs its code.';
/** #5947: the tooltip and the description while nothing is listening. Off and on again is a new switch-on, which reads the
 *  file again (`agent-link.ts` `setOn`). DRAFT wording, for the owner. */
export const NOT_LISTENING_SAYS = 'On, but no agent can connect. Turn it off and on again.';

/** The strip's line while the link is off: the product's name, nothing about the link. */
export const STRIP_IDLE = 'Prism3';

const post = (m: UiToMain): void => parent.postMessage({ pluginMessage: m }, '*');

/** The one live region for the link's status (#2275, the owner's Q86 B, 2026-10-07: announce errors only). Built once at
 *  mount, visually hidden (`p3-sr`), polite, and appended to `<body>` rather than to the frame, which mounts and unmounts
 *  with the app view: a region that is moved or rebuilt is one a screen reader may stop hearing. Its text is updated in
 *  place and only when the short status changes INTO an error state ("Agent error", "Agent not listening") from any
 *  other, the short status's own words (AS1 A). Recovery to "Agent listening", switching off, and a change of the full
 *  line alone (a new "last:" time) announce nothing. A change OUT of an error state (recovery, or switching off) clears its
 *  text, the same node kept: a removal from a polite region with the default `aria-relevant` (additions text) is not
 *  announced, and an emptied region leaves no stale "Agent error" for anyone reading the page (the UI lane's call on
 *  #2285, 2026-10-07). */
const statusRegion = (): HTMLElement => {
  const live = hook(h('div', 'p3-sr'), 'agent-status-live');
  live.setAttribute('role', 'status');
  live.setAttribute('aria-live', 'polite');
  document.body.append(live);
  return live;
};

let mounted = false;

/** Mount the chip once. Safe to call again: a second call does nothing. */
export const mountAgentLink = (): void => {
  if (mounted) return;
  mounted = true;
  let state: AgentLinkState | null = null;
  /** #3297: another paired instance holds the desktop bridge (the relay's `onHeld`). */
  let bridgeHeld = false;
  const live = statusRegion();
  /** The short status last drawn, and whether it was an error state, so a repeat or a full-line-only change is not a
   *  change, and a change out of an error state clears the region. */
  let shownShort: string | null = null;
  let shownError = false;

  /** The person's own press on a switch of the link. Said to the panel too (#6310): one that turned it off is remembered
   *  there, however long the host takes to answer. */
  const switchLink = (on: boolean): void => {
    window.dispatchEvent(new CustomEvent('p3-agent-link', { detail: { on } }));
    post({ type: 'agent-link', on });
  };

  // The Agent toggle (#5866): a rail tile that is a switch. A click switches the link: the main thread is the authority, so
  // the tile shows only the state it publishes (`render`), never its own click. Its tooltip repeats the word only where a
  // short window has dropped it (`rail.ts` `fit`), and otherwise shows only while it has something to add (`data-says`).
  const wrap = h('div', 'p3-popwrap');
  const { btn: chip, mark: chipMark, tip: chipTip } = tile('agent-toggle', agentSwitchName(false));
  chip.classList.add('p3-agent-tile');
  chip.setAttribute('role', 'switch');
  chip.addEventListener('click', () => switchLink(!state?.on));
  const needs = hook(h('span', 'p3-agent-needs', '!'), 'agent-needs');
  needs.setAttribute('aria-hidden', 'true');
  needs.hidden = true;
  chipMark.append(glyph('agent'), needs);
  const chipWord = chip.querySelector<HTMLElement>('.p3-tile-label')!;
  // #2949 (Q600 A): Minimize, at the rail's foot since Q731, whether the link is on or off. A plain button: the main thread decides.
  // Its icon alone (#3083, the owner, 2026-10-28), as the strip's Restore is: the name and the tooltip say "Minimize".
  const { btn: minBtn, mark: minMark, tip: minTip } = tile('agent-minimize', null);
  minBtn.classList.add('p3-agent-min');
  minBtn.setAttribute('aria-label', 'Minimize');
  minTip.textContent = 'Minimize';
  // The collapse glyph, two arrows in toward the center, the mirror of the strip's Restore (the owner, 2026-10-26; it was a minus).
  minMark.append(glyph('collapse'));
  minBtn.addEventListener('click', () => post({ type: 'minimize-ui', minimized: true }));
  // What the toggle has to add to its word: while an agent's command that writes the file runs, until its result is written
  // (`nextAgentBusy`), the start notice's line, that closing stops it (#2368); else that nothing is listening (#5947), which
  // outranks the next: else that the bridge still needs its code. Its tooltip and its description.
  const says = hook(h('span', 'p3-sr'), 'agent-says');
  says.id = 'p3-agent-says';
  let busy: AgentBusy = null;
  /** #5866 (Q5866.8 A): the bridge waits for a code, the prompt dismissed or not. */
  let codeNeeded = false;
  const renderSays = (): void => {
    const word = agentSwitchName(!!state?.on);
    const needed = codeNeeded && !!state?.on;
    const deaf = nothingListens(state);
    const line = busy ? agentStartLine(busy.cmd) : deaf ? NOT_LISTENING_SAYS : needed ? PAIR_NEEDED : '';
    needs.hidden = !(needed || deaf);
    chipWord.textContent = word;
    chip.setAttribute('aria-label', word);
    chipTip.textContent = line || word;
    says.textContent = line;
    if (line) { chip.dataset.says = 'true'; chip.setAttribute('aria-describedby', says.id); }
    else { delete chip.dataset.says; chip.removeAttribute('aria-describedby'); }
  };
  wrap.append(chip, says);

  /** #3204: draws the bridge's pairing prompt; the network build sets it below, with the relay. */
  let renderPair = (): void => undefined;

  // #2879 (Q613 3 A): the library home's row: its title, the link's full status line, and the switch. The same request as
  // the tile's click; the switch shows only what the main thread publishes.
  const homeRow = hook(h('div', 'p3-home-agentrow'), 'home-agent-row');
  const homeText = h('div', 'p3-home-agenttext');
  const homeStatus = hook(h('span', 'p3-home-agentstatus'), 'home-agent-status');
  homeStatus.id = 'p3-home-agent-status';
  homeText.append(h('span', 'p3-home-agenttitle', 'Agent link'), homeStatus);
  const homeSwitch = switchEl('home-agent-switch', 'Agent link', () => switchLink(!state?.on));
  homeSwitch.el.setAttribute('aria-describedby', homeStatus.id);
  homeRow.append(homeText, homeSwitch.el);

  // #2879 (Q613 4 A): the library home's Rebind button. An agent does the rebind, so it waits for the link and only copies
  // the prompt the home wrote on its slot (`home-rebind`).
  const rebind = hook(h('button', 'p3-btn p3-btn-page', HOME_COPY.rebindCopy), 'home-rebind-copy');
  rebind.type = 'button';
  const rebindSays = hook(h('span', 'p3-home-agentstatus'), 'home-rebind-says');
  rebindSays.id = 'p3-home-rebind-says';
  rebindSays.setAttribute('role', 'status');
  rebind.setAttribute('aria-describedby', rebindSays.id);
  rebind.addEventListener('click', async () => {
    const prompt = document.querySelector<HTMLElement>(REBIND_SLOT)?.dataset.prompt;
    if (!prompt) return;
    const done = await copyText(prompt);
    rebindSays.textContent = done ? HOME_COPY.rebindCopied : HOME_COPY.rebindNotCopied;
  });
  /** Off: the button is unavailable and the line says why. A change of the link clears an earlier copy's answer. */
  let rebindOn: boolean | null = null;
  const renderRebind = (on: boolean): void => {
    if (on === rebindOn) return;
    rebindOn = on;
    rebind.disabled = !on;
    rebindSays.textContent = on ? '' : HOME_COPY.rebindOff;
  };

  // The strip (#2949): the link's dot, its line, Restore and Turn off; with the link off, the name and Restore. Drawn only
  // while the main thread says minimized.
  const strip = hook(h('div', 'p3-strip'), 'agent-strip');
  strip.hidden = true;
  const stripDot = hook(h('span', 'p3-dot p3-dot-ok'), 'agent-strip-dot');
  stripDot.setAttribute('aria-hidden', 'true');
  const stripText = hook(h('span', 'p3-strip-text'), 'agent-strip-text');
  const restore = hook(h('button', 'p3-btn p3-btn-ghost p3-btn-icon'), 'agent-strip-restore');
  restore.type = 'button';
  restore.setAttribute('aria-label', 'Restore');
  restore.title = 'Restore';
  restore.append(glyph('restore'));
  restore.addEventListener('click', () => post({ type: 'minimize-ui', minimized: false }));
  const turnOff = hook(h('button', 'p3-btn', 'Turn off'), 'agent-strip-off');
  turnOff.type = 'button'; turnOff.setAttribute('aria-label', 'Turn off Agent link'); turnOff.title = 'Turn off Agent link';  // #4184 6 A (DRAFT): the name says what it turns off; the 480px strip keeps the short word
  turnOff.addEventListener('click', () => switchLink(false));
  strip.append(stripDot, stripText, restore, turnOff);
  document.body.append(strip);
  let minimized = false;
  /** The command the panel was told started and not yet finished, with when it was told. */
  let running: { cmd: string; since: number } | null = null;
  let ticker: ReturnType<typeof setInterval> | null = null;
  /** #2909: keeps the drawer's "… ago" current while the link is on. */
  let drawerTicker: ReturnType<typeof setInterval> | null = null;
  /** #4992 S3 (board B11): an Update file run's line while one goes, "Updating · 4 of 7 · Veil" (`watchUpdateRun`), else null. */
  let updateLine: string | null = null;
  const renderStrip = (): void => {
    if (!minimized) return;
    const line = agentStripText(state, running, Date.now());
    // #4992 S3: an Update file run says what the top bar's button says, and the row running now, in the link's place; the
    // link's own error still wins, since it is the one thing the strip must never hide.
    stripText.textContent = line?.error ? line.text : updateLine ?? line?.text ?? STRIP_IDLE;
    stripText.dataset.error = String(!!line?.error);
    stripDot.className = line?.error ? 'p3-dot p3-dot-bad' : 'p3-dot p3-dot-ok';
    // The link's own parts only while it is on (the owner's direction on #2909, 2026-10-24).
    const on = !!state?.on;
    stripDot.hidden = !on;
    turnOff.hidden = !on;
    strip.title = on && state ? agentLinkStatusText(state, Date.now(), bridgeHeld) : '';
  };
  const setMinimized = (on: boolean): void => {
    if (on === minimized) return;
    minimized = on;
    strip.hidden = !on;
    if (on) document.documentElement.dataset.strip = 'true';
    else delete document.documentElement.dataset.strip;
    if (ticker !== null) { clearInterval(ticker); ticker = null; }
    if (on) { renderStrip(); ticker = setInterval(renderStrip, 1000); restore.focus(); }
    else focusBack();
  };
  /** #2075 S2: restored, focus goes back to Minimize, or to More where the rail has folded Minimize into it (a window
   *  420 tall or less). The rail re-fits on its own resize observer, so the choice waits two frames for it. */
  const focusBack = (): void => {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (minimized) return;
      if (minBtn.isConnected && minBtn.getClientRects().length) minBtn.focus();
      else document.querySelector<HTMLElement>('[data-p3="rail-more"]')?.focus();
    }));
  };

  watchUpdateRun((l) => { updateLine = l; renderStrip(); });

  const render = (): void => {
    const on = !!state?.on;
    chip.setAttribute('aria-checked', String(on));
    homeSwitch.set(on);
    renderRebind(on);
    homeStatus.textContent = agentLinkStatusText(state, Date.now(), bridgeHeld);
    renderStrip();
    renderSays();
    // The Activity drawer's agent status (#2213): the short status in its bar row, and the full line while the link is
    // on or holds an inbox error.
    const short = agentLinkShortStatus(state);
    // Q86 B: into an error state, once; out of one, the region is emptied, which announces nothing.
    const nextShort = short?.text ?? null;
    if (short?.error && nextShort !== shownShort) live.textContent = short.text;
    else if (!short?.error && shownError) live.textContent = '';
    shownShort = nextShort;
    shownError = !!short?.error;
    // #3113 (Q3113.7 A): the drawer's bar row draws the link's glyph, a dot and one word ("Listening"); the full line, in
    // operation words with a relative age, heads the open drawer and is the word's tooltip. The ticker below keeps the
    // age current while the link is on.
    const word = agentLinkWord(state, PRISM3_NETWORK);
    setAgentLinkStatus({ short: word?.text ?? null, error: !!word?.error,
      full: state && (state.on || state.inboxError) ? agentLinkStatusText(state, Date.now(), bridgeHeld) : null });
    renderPair();
    if (on && drawerTicker === null) drawerTicker = setInterval(render, 30_000);
    if (!on && drawerTicker !== null) { clearInterval(drawerTicker); drawerTicker = null; }
  };

  // Transport B: while the link is on, hold a socket to the local desktop bridge and relay its commands
  // to the main thread (`agent-bridge-relay.ts`). Nothing connects while the link is off.
  // THE NETWORK BUILD ONLY (#3147, the owner's Q3147.1 A and Q3147.5 A): "Prism3 Studio" lists the socket's one origin
  // in `allowedDomains`, so the relay ships in it and in the dev build. "Prism3 Studio Offline" (`PRISM3_NETWORK` false)
  // drops the relay and its URL entirely and offers the mailbox only. Until #3147 this was `PRISM3_DEV` (#2530): the
  // origin sat under `devAllowedDomains`, which Figma honours only for a development import.
  let relay: ReturnType<typeof createBridgeRelay> | null = null;
  if (PRISM3_NETWORK) {
    // #3204 (Q3204.1 A): the desktop bridge's pairing prompt, beside the toggle (#5866), while the relay needs a code. The menu's
    // surface, not a modal: the rest of the panel stays usable, and "Not now" hides it until the link is next switched on.
    // The network build only: the offline build has no bridge to pair with, and carries none of this.
    const pairBox = hook(h('div', 'p3-menu p3-agent-pair'), 'agent-pair');
    pairBox.setAttribute('role', 'group');
    pairBox.hidden = true;
    const pairTitle = h('span', 'p3-agent-pair-title', PAIR_WORDS.title);
    pairTitle.id = 'p3-agent-pair-title';
    pairBox.setAttribute('aria-labelledby', pairTitle.id);
    const pairLine = hook(h('span', 'p3-agent-pair-line'), 'agent-pair-line');
    const pairForm = h('form', 'p3-agent-pair-row');
    const pairInput = hook(h('input', 'p3-text-input p3-value'), 'agent-pair-code');
    pairInput.type = 'text';
    pairInput.autocomplete = 'off';
    pairInput.spellcheck = false;
    pairInput.maxLength = 12;
    pairInput.placeholder = PAIR_WORDS.placeholder;
    pairInput.setAttribute('aria-label', PAIR_WORDS.label);
    const pairSubmit = hook(h('button', 'p3-btn', PAIR_WORDS.submit), 'agent-pair-submit');
    pairSubmit.type = 'submit';
    const pairLater = hook(h('button', 'p3-btn p3-btn-ghost', PAIR_WORDS.later), 'agent-pair-later');
    pairLater.type = 'button';
    pairForm.append(pairInput, pairSubmit, pairLater);
    const pairErr = hook(h('p', 'p3-field-err'), 'agent-pair-error');
    pairErr.id = 'p3-agent-pair-error';
    pairErr.setAttribute('role', 'alert');
    pairInput.setAttribute('aria-describedby', pairErr.id);
    pairBox.append(pairTitle, pairLine, pairForm, pairErr);
    let pairState: BridgePairing = 'none';
    let pairDismissed = false;
    renderPair = (): void => {
      if (!state?.on) pairDismissed = false;
      const t = pairPromptText(pairState);
      const show = !!t && !pairDismissed && !!state?.on;
      const wasHidden = pairBox.hidden;
      // #4228: hiding the prompt with focus in it (Not now, or the code accepted) would drop focus to <body>; it goes back
      // to the Agent toggle, the control the prompt sits beside.
      const hadFocus = !show && !wasHidden && pairBox.contains(document.activeElement);
      pairBox.hidden = !show;
      if (hadFocus) chip.focus();
      if (!t) return;
      pairLine.textContent = t.line;
      if (t.error !== null || pairErr.dataset.local !== 'true') { pairErr.textContent = t.error ?? ''; delete pairErr.dataset.local; }
      pairInput.setAttribute('aria-invalid', String(t.error !== null));
      pairSubmit.disabled = t.busy;
      pairSubmit.textContent = t.busy ? PAIR_WORDS.busy : PAIR_WORDS.submit;
      if (show && wasHidden) pairInput.focus();
    };
    wrap.append(pairBox);
    relay = createBridgeRelay({
      open: (url) => new WebSocket(url) as unknown as WsLike,
      post,
      schedule: (fn, ms) => setTimeout(fn, ms),
      cancel: (t) => clearTimeout(t as ReturnType<typeof setTimeout>),
      onPairing: (p) => { pairState = p; codeNeeded = !!pairPromptText(p) && p !== 'pairing'; renderSays(); renderPair(); },
      onHeld: (h) => { bridgeHeld = h; render(); },
    });
    const r = relay;
    pairForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!codeShaped(pairInput.value)) {
        pairErr.textContent = PAIR_WORDS.badShape;
        pairErr.dataset.local = 'true';
        pairInput.setAttribute('aria-invalid', 'true');
        return;
      }
      delete pairErr.dataset.local;
      pairErr.textContent = '';
      r.pair(pairInput.value);
      pairInput.value = '';
    });
    pairLater.addEventListener('click', () => { pairDismissed = true; renderPair(); });
  }

  window.addEventListener('message', (e: MessageEvent) => {
    const m = e.data && (e.data as { pluginMessage?: { type?: string; state?: AgentLinkState } }).pluginMessage;
    if (m && m.type === 'ui-minimized') { setMinimized((m as { minimized?: unknown }).minimized === true); return; }
    if (!m || typeof m.type !== 'string' || !m.type.startsWith('agent-')) return;
    const nextBusy = nextAgentBusy(busy, m);
    if (nextBusy !== busy) { busy = nextBusy; renderSays(); }
    if (m.type === 'agent-link-state' && m.state && typeof m.state === 'object') {
      state = m.state;
      render();
    }
    if (m.type === 'agent-started') { running = { cmd: String((m as { cmd?: unknown }).cmd ?? ''), since: Date.now() }; render(); }
    if (m.type === 'agent-finished') { running = null; render(); }
    relay?.fromMain(m as Parameters<ReturnType<typeof createBridgeRelay>['fromMain']>[0]);
  });

  // The slot comes and goes with the app view (the start screen has no frame), and the frame keeps one
  // slot for its whole life. So the chip is moved into whichever slot is in the document, whenever one
  // appears; the slot itself is never cleared by anything else. A new slot arrives only with a new frame,
  // which is mounted as a direct child of the app root (`#app`), so only that root's own children are
  // watched, not every repaint below it.
  const place = (): void => {
    const slot = document.querySelector(SLOT);
    if (slot && wrap.parentElement !== slot) slot.append(wrap);
    // Q731: Minimize sits at the rail's foot, apart from the tile, while the frame draws its slot there.
    const minSlot = document.querySelector(MIN_SLOT);
    if (minSlot && minBtn.parentElement !== minSlot) minSlot.append(minBtn);
    // The library home's slot is mounted with the frame (`frame.ts`), so it arrives with the same frame.
    const homeSlot = document.querySelector(HOME_SLOT);
    if (homeSlot && homeRow.parentElement !== homeSlot) homeSlot.append(homeRow);
    const rebindSlot = document.querySelector(REBIND_SLOT);
    if (rebindSlot && rebind.parentElement !== rebindSlot) rebindSlot.append(rebind, rebindSays);
  };
  const root = document.getElementById('app');
  new MutationObserver(place).observe(root ?? document.body, root ? { childList: true } : { childList: true, subtree: true });
  render();
  place();
};
