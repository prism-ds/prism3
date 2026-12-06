/**
 * THE AGENT LINK IS REMEMBERED IN A DEVELOPMENT BUILD, AND ONLY THERE (#4994, owner decision 2026-12-06).
 *
 *   npx tsx apps/plugin/test-agent-link-kept.ts
 *
 * A development build (`dist/`, `PRISM3_DEV` true) keeps the owner's Agent link switch in `clientStorage` and, at the
 * next launch, switches the link on again if they left it on. A release build (`release/`, `release-offline/`,
 * `PRISM3_DEV` false) keeps the link off at every launch and writes nothing. Closing the plugin turns the link off and
 * must not forget the choice.
 *
 * Each LAUNCH here is a fresh import of the real `main.ts` (a new module instance, by a query on its URL) under a host
 * model whose `clientStorage` is one Map shared across launches, as Figma's is per person and per machine. ACTUAL is
 * the `agent-link-state` the panel is told and what lands in that Map; EXPECTED is typed by hand below (the key's name,
 * the stored values, on or off), never read from `main.ts` (docs/34).
 *
 * Arms, each failing by name:
 *   dev/first      a first launch has nothing kept: the link is off.
 *   dev/kept       the owner's switch-on is written to clientStorage as `true`.
 *   dev/close      closing the plugin turns the link off and leaves the kept `true`.
 *   dev/relaunch   the next launch switches the link on by itself, and answers a waiting inbox entry `stale`.
 *   dev/off        switching off is kept as `false`, and the launch after that stays off.
 *   dev/race       a switch made while the launch's read is still waiting wins over the kept value.
 *   release/off    with `PRISM3_DEV` false, a kept `true` (left by a dev build) does not switch the link on.
 *   release/none   with `PRISM3_DEV` false, the owner's switch writes nothing to clientStorage.
 *
 * The launch notice (owner decision C on #4998, 2026-12-06): when a dev build switches the link on by itself it says so in
 * one `figma.notify` line. ACTUAL is every message the host was asked to show; EXPECTED is the DRAFT line, typed by hand.
 *   dev/notice         the relaunch that switches the link on shows the line exactly once.
 *   dev/manual-quiet   the owner's own switch-on shows no such line (on a first launch, and on the launch after an off).
 *   dev/race-quiet     a launch whose read loses to the owner's switch shows no such line.
 *   release/quiet      a release build, with a kept `true`, shows no such line.
 *
 * BY-NAME MUTATIONS (each proven red, then restored; listed in the PR): the `PRISM3_DEV` guard on the `ui-ready` read
 * replaced with `true` → `release/off`; the guard on the switch's write replaced with `true` → `release/none`; the
 * `ui-ready` read removed → `dev/relaunch`; the close handler made to write `false` → `dev/close`; the
 * `!agentLinkSwitched` check removed → `dev/race`. The notice's (#4998 fix): the restore's `figma.notify` removed →
 * `dev/notice`; the same notify added to the `agent-link` switch → `dev/manual-quiet`; the `ui-ready` guard replaced with
 * `true` → `release/quiet` (with `release/off`).
 */
import { pathToFileURL } from 'node:url';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAILBOX } from './src/agent-protocol';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const section = (s: string) => console.log(`\n${s}`);

/** Typed by hand: the key the dev build keeps the switch under. */
const KEY = 'prism3:agent-link-on';
/** Typed by hand: the DRAFT launch notice (#4998, owner decision C). */
const NOTICE = 'Agent link on — left on last time.';

/** Figma's clientStorage: per person and per machine, so it outlives every launch below. */
const kept = new Map<string, unknown>();
/** While set, `getAsync` waits on it before answering (the race arm). */
let readGate: Promise<void> | null = null;

const HERE = dirname(fileURLToPath(import.meta.url));
const MAIN = pathToFileURL(resolve(HERE, 'src/main.ts')).href;
const settle = () => new Promise<void>((r) => setImmediate(r));
const g = globalThis as Record<string, unknown>;
g.__html__ = '';
g.PRISM3_BUILD = '2026-12-06T00:00:00Z tree-test0000';
// The poll loop's timers are held, never run: this suite is about the switch, not the mailbox.
g.setTimeout = ((fn: () => void, ms?: number) => { if (!ms) setImmediate(fn); return 1; }) as unknown as typeof setTimeout;
g.clearTimeout = (() => undefined) as unknown as typeof clearTimeout;

type Launch = { notes: string[]; posted: any[]; send: (m: unknown) => Promise<void>; close: () => void; shared: Map<string, string>; linkOn: () => boolean | undefined };
let launches = 0;
/** One plugin launch: a fresh host and a fresh `main.ts`, the kept clientStorage carried over. */
const launch = async (dev: boolean, shared = new Map<string, string>()): Promise<Launch> => {
  g.PRISM3_DEV = dev;
  const posted: any[] = [];
  const notes: string[] = [];
  const handlers: Record<string, () => void> = {};
  const root = {
    name: 'kept-link test file', type: 'DOCUMENT', children: [] as unknown[], findAllWithCriteria: () => [],
    getSharedPluginData: (ns: string, k: string) => shared.get(`${ns} ${k}`) ?? '',
    getSharedPluginDataKeys: (ns: string) => [...shared.keys()].filter((x) => x.startsWith(`${ns} `)).map((x) => x.slice(ns.length + 1)),
    setSharedPluginData: (ns: string, k: string, v: string) => { if (v === '') shared.delete(`${ns} ${k}`); else shared.set(`${ns} ${k}`, v); },
    getPluginData: () => '', setPluginData: () => undefined,
  };
  const empty = async () => [];
  const host = {
    showUI: () => undefined,
    ui: { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null as null | ((m: unknown) => void), resize: () => undefined },
    clientStorage: {
      // A read answers what was stored when it began, however long it then waits (the race arm holds it open).
      getAsync: async (k: string) => { const v = kept.get(k); if (readGate) await readGate; return v; },
      setAsync: async (k: string, v: unknown) => { kept.set(k, v); },
      deleteAsync: async (k: string) => { kept.delete(k); },
    },
    on: (ev: string, fn: () => void) => { handlers[ev] = fn; },
    notify: (m: string) => { notes.push(m); return { cancel: () => undefined }; },
    root,
    currentPage: { name: 'Page 1', children: [] },
    variables: { getLocalVariableCollectionsAsync: empty, getLocalVariablesAsync: empty },
    getLocalTextStylesAsync: empty, getLocalEffectStylesAsync: empty, getLocalPaintStylesAsync: empty, getLocalGridStylesAsync: empty,
    listAvailableFontsAsync: empty,
    loadAllPagesAsync: async () => undefined,
  };
  g.figma = host;
  await import(`${MAIN}?launch=${++launches}`);
  const send = async (m: unknown) => { host.ui.onmessage!(m); for (let i = 0; i < 40; i++) await settle(); };
  const linkOn = () => (posted.filter((m) => m.type === 'agent-link-state').pop()?.state as { on: boolean } | undefined)?.on;
  return { notes, posted, send, close: () => handlers.close?.(), shared, linkOn };
};

section('dev — the development build remembers the switch');
{
  const a = await launch(true);
  await a.send({ type: 'ui-ready' });
  ok(a.linkOn() === false && !kept.has(KEY), `dev/first: a first launch has nothing kept, so the link is off (on: ${a.linkOn()}, kept: ${JSON.stringify([...kept])})`);
  await a.send({ type: 'agent-link', on: true });
  ok(a.linkOn() === true && kept.get(KEY) === true, `dev/kept: the owner's switch-on is kept as true under ${KEY} (on: ${a.linkOn()}, kept: ${JSON.stringify(kept.get(KEY))})`);
  ok(!a.notes.includes(NOTICE), `dev/manual-quiet: the owner's own switch-on shows no launch notice (notices: ${JSON.stringify(a.notes)})`);
  a.close();
  for (let i = 0; i < 40; i++) await settle();
  ok(kept.get(KEY) === true && !a.shared.has(`${MAILBOX.ns} ${MAILBOX.link}`),
    `dev/close: closing turns the link off (its record goes) and keeps the choice (kept: ${JSON.stringify(kept.get(KEY))})`);

  // An agent queued a command while the plugin was closed: the relaunch must answer it stale, never run it.
  const shared = a.shared;
  shared.set(`${MAILBOX.ns} ${MAILBOX.inbox}`, JSON.stringify([{ v: 1, id: 'waiting-1', cmd: 'status', args: {}, sentAt: '2026-12-06T00:00:00Z' }]));
  const b = await launch(true, shared);
  await b.send({ type: 'ui-ready' });
  const waiting = shared.get(`${MAILBOX.ns} result:waiting-1`) ?? '';
  ok(b.linkOn() === true && /"code":"stale"/.test(waiting),
    `dev/relaunch: the next launch switches the link on by itself, and a waiting inbox entry is answered stale (on: ${b.linkOn()}, result: ${waiting.slice(0, 120) || 'none'})`);

  const shown = b.notes.filter((m) => m === NOTICE).length;
  ok(shown === 1, `dev/notice: the launch that switches the link on by itself says so once, "${NOTICE}" (shown: ${shown}; notices: ${JSON.stringify(b.notes)})`);

  await b.send({ type: 'agent-link', on: false });
  const c = await launch(true);
  await c.send({ type: 'ui-ready' });
  ok(kept.get(KEY) === false && c.linkOn() === false, `dev/off: switching off is kept as false, and the next launch stays off (kept: ${JSON.stringify(kept.get(KEY))}, on: ${c.linkOn()})`);
  await c.send({ type: 'agent-link', on: true });
  ok(!c.notes.includes(NOTICE), `dev/manual-quiet: after an off, the launch and the owner's switch-on show no launch notice (notices: ${JSON.stringify(c.notes)})`);
  await c.send({ type: 'agent-link', on: false });

  // The kept value says on, but the owner switches off before the launch's read answers: their switch wins.
  kept.set(KEY, true);
  let open!: () => void;
  readGate = new Promise<void>((r) => { open = r; });
  const d = await launch(true);
  d.posted.length = 0;
  const ready = d.send({ type: 'ui-ready' });
  await d.send({ type: 'agent-link', on: false });
  open();
  readGate = null;
  await ready;
  for (let i = 0; i < 40; i++) await settle();
  ok(!d.notes.includes(NOTICE), `dev/race-quiet: a launch whose read loses to the owner's switch shows no launch notice (notices: ${JSON.stringify(d.notes)})`);
  ok(d.linkOn() === false, `dev/race: a switch made while the launch's read waits wins over the kept value (on: ${d.linkOn()})`);
}

section('release — the release builds start off and keep nothing');
{
  kept.clear();
  kept.set(KEY, true);   // left by a development build on the same machine
  const e = await launch(false);
  await e.send({ type: 'ui-ready' });
  ok(e.linkOn() === false, `release/off: a kept true does not switch the link on in a release build (on: ${e.linkOn()})`);
  ok(!e.notes.includes(NOTICE), `release/quiet: a release build with a kept true shows no launch notice (notices: ${JSON.stringify(e.notes)})`);
  kept.clear();
  await e.send({ type: 'agent-link', on: true });
  await e.send({ type: 'agent-link', on: false });
  ok(e.linkOn() === false && kept.size === 0, `release/none: the owner's switch writes nothing to clientStorage in a release build (kept: ${JSON.stringify([...kept])})`);
}

console.log(`\n${failed === 0 ? '✅ ALL PASS' : `❌ ${failed} FAILED`} — ${executed} assertions executed`);
process.exit(failed === 0 ? 0 : 1);
