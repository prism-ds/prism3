/**
 * A SWITCH-ON THAT CANNOT READ THE FILE SAYS IT IS NOT LISTENING (#5947, owner decision A, 2026-12-27).
 *
 *   npx tsx apps/plugin/test-agent-not-listening.ts
 *
 * The panel draws its "!" from the published state: on, not on standby, and no transport. Until #5947 nothing published
 * that: a switch-on whose read of the file was refused threw after it had published `mailbox: true`, so no poll was ever
 * scheduled while the panel read "listening". ACTUAL is what the real `agent-link.ts` publishes, writes and schedules over
 * a file whose reads this harness refuses; EXPECTED is typed by hand (docs/34). The panel's own drawing of the state is
 * `apps/studio/test-chrome.mjs`, section `5866-agent`.
 */
import { createAgentLink } from './src/agent-link';
import { MAILBOX, resultKey } from './src/agent-protocol';
import type { AgentLinkState, AgentResult } from './src/agent-protocol';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

/** A file whose reads of the inbox can be refused, and the link over it. `timers` holds the timers still waiting, and
 *  `due()` their delays. `gate.hold`, while set, keeps a command running until it resolves. */
const world = () => {
  const data = new Map<string, string>();
  const file = { refused: false };
  const timers = new Map<number, { fn: () => void; ms: number }>();
  let next = 0;
  const due = (): number[] => [...timers.values()].map((t) => t.ms);
  /** Fire the waiting poll, if there is one. */
  const tick = (): void => { for (const [id, t] of [...timers]) if (t.ms === MAILBOX.pollMs) { timers.delete(id); t.fn(); } };
  const gate: { hold: Promise<void> | null } = { hold: null };
  const ran: string[] = [];
  let told: AgentLinkState | null = null;
  const link = createAgentLink({
    root: {
      getSharedPluginData: (_ns: string, key: string) => { if (file.refused && key === MAILBOX.inbox) throw new Error('refused'); return data.get(key) ?? ''; },
      setSharedPluginData: (_ns: string, key: string, value: string) => { data.set(key, value); },
    },
    dispatch: async (raw) => {
      const { id, cmd } = raw as { id: string; cmd: string };
      ran.push(id);
      await gate.hold;
      return { v: 1, id, cmd, ok: true, startedAt: '2026-12-28T09:00:00.000Z', finishedAt: '2026-12-28T09:00:00.000Z', engineVersion: 'x', transport: 'mailbox', fileName: null } as AgentResult;
    },
    engineVersion: 'x',
    build: 'x',
    session: 'this-window',
    schedule: (fn, ms) => { timers.set(++next, { fn, ms }); return next; },
    cancel: (h) => { timers.delete(h as number); },
    onState: (s) => { told = s; },
  });
  const record = (): AgentLinkState | null => JSON.parse(data.get(MAILBOX.link) || 'null');
  const send = (id: string): void => { data.set(MAILBOX.inbox, JSON.stringify([{ v: 1, id, cmd: 'status', args: {}, issuedAt: '2026-12-28T09:00:00.000Z' }])); };
  return { link, data, file, due, tick, gate, ran, record, send, told: () => told };
};
const shown = (s: AgentLinkState | null) => s && { on: s.on, standby: s.standby, transports: s.transports };
const NOBODY = JSON.stringify({ on: true, standby: false, transports: { mailbox: false, bridge: false } });
const LISTENING = JSON.stringify({ on: true, standby: false, transports: { mailbox: true, bridge: false } });

const w = world();
w.file.refused = true;
let threw = false;
try { w.link.setOn(true); } catch { threw = true; }
ok(!threw && JSON.stringify(shown(w.told())) === NOBODY, `refused: the panel is told the link is on and nothing is listening, and the switch-on does not throw (${threw} ${JSON.stringify(shown(w.told()))})`);
ok(JSON.stringify(shown(w.record())) === NOBODY, `refused: the file's link record says the same, so an agent does not wait on it (${JSON.stringify(shown(w.record()))})`);
ok(w.due().length === 0, `refused: no poll and no heartbeat is scheduled, so nothing that waited is run (${JSON.stringify(w.due())})`);

const toggle = (): void => { try { w.link.setOn(false); w.link.setOn(true); } catch { /* read by the next line */ } };
toggle();
ok(JSON.stringify(shown(w.told())) === NOBODY, `still refused: off and on again says so again (${JSON.stringify(shown(w.told()))})`);

w.link.setOn(false);
w.file.refused = false;
w.send('waited');
try { w.link.setOn(true); } catch { /* read by the next line */ }
const waited = JSON.parse(w.data.get(resultKey('waited')) || 'null') as AgentResult | null;
ok(JSON.stringify(shown(w.told())) === LISTENING, `off and on: once the file reads again the link is listening (${JSON.stringify(shown(w.told()))})`);
ok(waited?.error?.code === 'stale' && w.ran.length === 0, `off and on: the request that waited is answered stale, not run (${JSON.stringify([waited?.error?.code, w.ran])})`);
w.send('after');
await w.link.poll();
ok(JSON.stringify(w.ran) === JSON.stringify(['after']), `off and on: a request sent afterwards is run (${JSON.stringify(w.ran)})`);

// Off and on while a command from before is still running, and the switch-on is refused: the poll that started that
// command must not start another when it ends (the review's finding on #6840).
const settle = () => new Promise<void>((r) => setTimeout(r, 0));
const m = world();
m.link.setOn(true);
let release = (): void => undefined;
m.gate.hold = new Promise<void>((r) => { release = r; });
m.send('long');
m.tick();
await settle();
m.link.setOn(false);
m.file.refused = true;
try { m.link.setOn(true); } catch { /* read below */ }
m.file.refused = false;
m.send('waiting');
release();
await settle();
ok(JSON.stringify(m.ran) === JSON.stringify(['long']) && m.due().length === 0, `mid-command: the running command's poll schedules no other after a refused switch-on (${JSON.stringify([m.ran, m.due()])})`);
m.gate.hold = null;
m.tick();
await settle();
ok(JSON.stringify(m.ran) === JSON.stringify(['long']) && JSON.stringify(shown(m.told())) === NOBODY, `mid-command: the waiting request is not run while the panel says nothing is listening (${JSON.stringify([m.ran, shown(m.told())])})`);

console.log(`\n${failed ? '✗' : '✓'} ${executed - failed}/${executed} assertions passed`);
process.exit(failed ? 1 : 0);
