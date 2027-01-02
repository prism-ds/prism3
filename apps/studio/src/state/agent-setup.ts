/** START'S "SET UP WITH AN AI AGENT" (#6310; Q-AG1 A, Q-AG2 A, Q-AG4 A, Q-AG5 A, Q-AG6 A, the owner, 2026-12-26): what its
 *  card and its three steps say, and which of them shows. Pure. The words are the approved drawings', and DRAFT. */

/** What the plugin's link last said (`agent-link-state`): the part Start reads. */
export type AgentSeen = {
  readonly on: boolean;
  /** Another Prism3 window holds this file's mailbox, and no bridge reaches this one. */
  readonly standby: boolean;
  /** When the person switched the link on, ISO; null while off. */
  readonly since: string | null;
  readonly check: string;
  readonly heard: { readonly at: string; readonly cmd: string; readonly read: boolean | 'bridge' } | null;
};

/** Connected is a request that came in AND its answer read (Q-AG4 A); the bridge reports no read, so its answer counts. */
export const connected = (a: AgentSeen | null): boolean => !!a?.on && !a.standby && !!a.heard && a.heard.read !== false;

const PAGE = 'prism3-ds.vercel.app/docs/agent-connect.md';
export const AGENT_MESSAGE = `Set up my Figma file with Prism3. Prism3 is open in the file and its agent link is on.

1. Read ${PAGE} and connect the way it says.
2. Ask Prism3 for its status. Tell me the file name and the check number it gives you.
3. Ask me about my brand, show me your plan, and wait for my yes before you write anything.

This file’s link: `;

export const AGENT_COPY = {
  title: 'Set up with an AI agent',
  line: 'Your agent asks about your brand, then makes it and sets up this file through Prism3.',
  connect: 'Connect an agent',
  connectedTitle: 'Your agent is connected',
  last: (cmd: string, ago: string): string => `Last request: ${cmd}, ${ago}. It is waiting for you in its own app.`,
  again: 'Copy the setup message',
  back: 'Other ways to start',
  app: 'Let your agent’s app write to Figma',
  appLine: 'Once for each app: add Figma’s connection there and sign in. For a team file you need a Full seat in Figma.',
  how: 'How to add it',
  howLine: 'In your agent’s app, look for a setting for connectors, tools or MCP servers, and add Figma’s there. Figma lists the apps that can connect, and how.',
  howLink: 'Open Figma’s list',
  copy: 'Copy the message for your agent',
  copyLine: 'This also turns the agent link on, so your agent can ask Prism3 to do things in this file. Only you can turn it on.',
  turnOn: 'Turn on and copy',
  copied: 'Agent link on, message copied',
  on: 'Agent link on',
  select: 'Select the message below, then copy it.',
  copyAgain: 'Copy again',
  paste: 'Paste it to your agent',
  pasteLine: 'Add this file’s link at the end. In Figma: Share, then Copy link.',
  waiting: 'Waiting for your agent',
  waitingLine: 'Paste the message, then add this file’s link: in Figma, Share, then Copy link.',
  cancel: 'Cancel',
  asked: 'It asked Prism3 about this file.',
  read: 'It has read Prism3’s answer.',
  answered: 'Prism3 answered it.',
  check: 'Check number',
  checkLine: 'Your agent should tell you the same number. If it says another one, or none, it isn’t talking to this window.',
  next: 'Next, in your agent’s app',
  nextLine: 'It asks about your brand and shows you a plan. Press Agent on in the left rail to stop.',
  does: 'What your agent does',
  doesList: ['Asks about your brand, then shows you a plan.', 'Waits for your yes before it writes.', 'Writes through Prism3, in this file.'],
  closing: 'Closing Prism3 turns the agent link off.',
  message: 'The message for your agent',
  copyFirst: 'Copy the message',
  copiedNow: 'Message copied.',
  /** The link's own line (`agent-link-ui.ts` `MAILBOX_HELD_LINE`), owner-approved 2026-12-07 (#4539). */
  standby: 'Another Prism3 window has the agent link on in this file and takes the commands sent through it. This one takes over if that one stops.',
} as const;

/** Q-AG7 A: whose brand the Theme row holds. */
export const fromAgent = (name: string): string => `${name}, from your agent`;

/** "just now", "2 min ago". */
export const agoOf = (at: string, now: number): string => {
  const min = Math.floor((now - Date.parse(at)) / 60000);
  return min >= 1 ? `${min} min ago` : 'just now';
};
/** The wait so far, "0:24". */
export const waited = (since: string | null, now: number): string => {
  const s = Math.max(0, Math.floor((now - Date.parse(since ?? '')) / 1000) || 0);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
