/**
 * ONE FILE, THE BUILT PLUGIN AND THE BUILT PANEL, FRESH FOR EACH ROW OF THE WRITE-FLOW TABLE (#6786).
 *
 * Both halves are the build Figma loads: `dist/ui.html` in an iframe, posting to `dist/main.js`, which writes. Each row gets its
 * own empty file (`empty-file.ts`), its own run of `main.js` in a new context, and its own page, so no row inherits another's
 * writes, memory or History. What stands in for Figma is what `test-start-here.ts` uses, plus a count of `commitUndo`.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { chromium, type Browser, type FrameLocator, type Page } from 'playwright';
import { boundEvaluates } from '../studio/test-bounded.mjs';
import { launchWithoutWebFonts } from '../studio/test-web-fonts-stub.mjs';
import { emptyFile } from './empty-file';
import { UndoFile } from './undo-shim';

/* eslint-disable @typescript-eslint/no-explicit-any */
const HERE = dirname(fileURLToPath(import.meta.url));

export type Msg = { type: string; [k: string]: any };
export type Row = {
  figma: any;
  pages: any[];
  /** Everything a run of Prism3 may write, as one string: variables, styles, pages, layers and records. */
  read: () => string;
  undo: UndoFile;
  /** What the plugin has posted to its panel, and what the panel has posted to it. */
  said: Msg[];
  asked: Msg[];
  page: Page;
  panel: FrameLocator;
  /** A message to the plugin that no panel control sends: an agent's command, or a second window's. */
  send: (m: Msg) => void;
  /** Runs `f` once, as the first message of the panel's that `when` accepts reaches the plugin, before the plugin has it. */
  onPress: (when: (m: Msg) => boolean, f: () => void) => void;
  /** Keeps the panel's next message that `which` accepts from the plugin until the plugin posts one `until` accepts, and hands it over then, before the plugin goes on. */
  holdBack: (which: (m: Msg) => boolean, until: (m: Msg) => boolean) => void;
  /** A slow panel (#7256): from its next History row on, each message of its reaches the plugin `ms` late, in order. */
  lag: (ms: number) => void;
  /** Runs `f` before each message the plugin posts reaches the panel, to act at a known moment of a run. */
  hear: (f: ((m: Msg) => void) | null) => void;
  /** Holds the run: the first host read or write that awaits, after the plugin says a message `when` accepts (or once `file` is true), waits until `release`.
   *  So a person can act at a known moment of a run. With no `when`, the next one. */
  holdAfter: (when?: (m: Msg) => boolean, file?: () => boolean) => { reached: Promise<void>; release: () => void };
  /** Another window of the same file: its own `main.js`, no panel. */
  window: () => Promise<{ send: (m: Msg) => void; answer: (m: Msg, type: string) => Promise<Msg> }>;
  /** What a person selects in Figma, on the page it is on. */
  select: (nodes: readonly unknown[]) => void;
  /** The panel closed, as Figma closes a plugin: the plugin hears `close`, and nothing after reaches a panel. */
  close: () => Promise<void>;
  /** A plugin and panel opened fresh on the file as it stands now: what the next person to look is told. */
  reopen: () => Promise<{ page: Page; panel: FrameLocator; done: () => Promise<void> }>;
  /** An agent's command, over the link the person switched on, as the desktop bridge delivers it. */
  agent: (cmd: string, args: Record<string, unknown>) => Promise<Msg>;
  /** Waits until the plugin has said a message this accepts, from `from` on. */
  until: (accept: (m: Msg) => boolean, from?: number) => Promise<Msg>;
  done: () => Promise<void>;
};

let built = false;
let browser: Browser;
let origin = '';
let server: ReturnType<typeof createServer>;

export const openWorld = async (): Promise<void> => {
  if (!built) {
    const b = spawnSync('npm run -s build', { shell: true, cwd: HERE, encoding: 'utf8' });
    if (b.status !== 0) throw new Error(`premise: the plugin doesn't build: ${(b.stderr || b.stdout).slice(-600)}`);
    built = true;
  }
  const html = readFileSync(join(HERE, 'dist/ui.html'), 'utf8');
  server = createServer((q, r) => {
    r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    r.end(q.url === '/ui'
      ? html.replace(/<html([^>]*)>/, '<html$1 class="figma-light">')
      : `<body style="margin:0"><iframe id="panel" src="/ui" style="border:0;width:100vw;height:100vh"></iframe><script>
          addEventListener('message', (e) => { if (e.source === document.getElementById('panel').contentWindow && e.data && e.data.pluginMessage) toMain(e.data.pluginMessage); });
          window.toPanel = (m) => panel.contentWindow.postMessage({ pluginMessage: m }, '*');</script>`);
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
  browser = await launchWithoutWebFonts(chromium);
  await boundEvaluates(browser, { ms: 60000, where: () => 'in the write-flow table' });
};

export const closeWorld = async (): Promise<void> => { await browser.close(); server.close(); };

const MAIN = (): vm.Script => (script ??= new vm.Script(readFileSync(join(HERE, 'dist/main.js'), 'utf8'), { filename: 'dist/main.js' }));
let script: vm.Script | undefined;

/** One run of the built `main.js` over `figma`, in its own context, so its module state is its own. */
const boot = (figma: any): void => {
  const context = vm.createContext({
    figma, __html__: '', console: { log() {}, warn() {}, error() {}, info() {}, debug() {} },
    setTimeout, clearTimeout, setInterval, clearInterval, queueMicrotask, TextEncoder, TextDecoder, structuredClone,
  });
  MAIN().runInContext(context);
};

const plain = (v: any, child = true): unknown => {
  if (v === null || typeof v !== 'object') return typeof v === 'function' ? undefined : typeof v === 'symbol' ? 'mixed' : v;
  if (!child && typeof v.id === 'string' && typeof v.type === 'string' && 'parent' in v) return `#${v.id}`;
  if (Array.isArray(v)) return v.map((x) => plain(x, false));
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(v)) {
    if (k === 'parent') continue;
    let x: unknown;
    try { x = v[k]; } catch { continue; }
    out[k] = k === 'children' && Array.isArray(x) ? x.map((c) => plain(c)) : plain(x, false);
  }
  return out;
};

/** The file as a row finds it: `before` runs with the plugin up and no panel yet, and the panel opens on what it left. */
export const row = async (before?: (answer: (m: Msg, type: string) => Promise<Msg>) => Promise<void>): Promise<Row> => {
  const { figma: host, pages, file, ui, kept } = await emptyFile({ liveSets: true, instanceLayers: /^_Docs-/, compTexts: { title: { 'title text': 'Title' } } });
  const said: Msg[] = [], asked: Msg[] = [];
  const handlers: Record<string, (() => void)[]> = {};
  let heard: ((m: Msg) => void) | null = null;
  const read = (): string => JSON.stringify([file.collections.map((c: any) => plain(c)), file.vars.map((v: any) => plain(v)), plain(file.styles, false),
    pages.map((p: any) => plain(p)), [...kept].filter(([k]) => !k.startsWith('prism3agent:')).sort()]);
  const undo = new UndoFile(read);
  /** The host as one window sees it: the file is shared, the panel and its events are the window's own. */
  const windowOf = (own: Record<string, any>, wrap = (_t: any, _k: string | symbol, v: unknown): unknown => v): any =>
    new Proxy(host, { get: (t: any, k) => (k in own ? own[k as string] : wrap(t, k, t[k])), has: (t: any, k) => k in own || k in t });

  const page = await browser.newPage({ viewport: { width: 1100, height: 760 } });
  page.setDefaultTimeout(15_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  let open = false;
  let hold: null | { when?: (m: Msg) => boolean; file?: () => boolean; armed: boolean; reached: () => void; released: Promise<void> } = null;
  /** Every `…Async` of the host, and of `variables`, waits behind the hold. */
  const held = (o: any, k: string | symbol, v: unknown): unknown => (typeof v === 'function' && String(k).endsWith('Async')
    ? async (...a: unknown[]) => { const h = hold; if (h && (h.armed || h.file?.())) { hold = null; h.reached(); await h.released; } return (v as (...x: unknown[]) => unknown).apply(o, a); }
    : v);
  const guarded = (o: any): any => new Proxy(o, { get: (t, k) => held(t, k, t[k]) });
  const ownUi = {
    ...ui,
    postMessage: (m: Msg) => {
      said.push(m);
      if (back?.kept && back.until(m)) { const kept = back.kept; back = null; ownUi.onmessage?.(kept, {}); }
      if (hold && !hold.armed && hold.when?.(m)) hold.armed = true;
      heard?.(m);
      if (open) void page.evaluate((x) => (window as any).toPanel?.(x), m).catch(() => undefined);
    },
    onmessage: null as null | ((m: Msg, p: object) => void),
  };
  const variables = guarded((host as any).variables);
  const save = async (): Promise<unknown> => { const h = hold; if (h && (h.armed || h.file?.())) { hold = null; h.reached(); await h.released; } return { id: 'v' }; };
  boot(windowOf({
    ui: ownUi, variables, commitUndo: () => undo.commitUndo(), saveVersionHistoryAsync: save,
    on: (e: string, f: () => void) => { (handlers[e] ??= []).push(f); },
  }, held));
  let pressed: null | { when: (m: Msg) => boolean; f: () => void } = null;
  let back: null | { which: (m: Msg) => boolean; until: (m: Msg) => boolean; kept?: Msg } = null;
  let lagMs = 0;
  const late: Msg[] = [];
  const send = (m: Msg): void => {
    if (late.length || (lagMs && m.type === 'history-keep')) {
      if (!late.length) setTimeout(() => { while (late.length) deliver(late.shift()!); }, lagMs);
      late.push(m);
    } else deliver(m);
  };
  const deliver = (m: Msg): void => { asked.push(m); if (pressed?.when(m)) { pressed.f(); pressed = null; } if (back && !back.kept && back.which(m)) { back.kept = m; return; } ownUi.onmessage?.(m, {}); };
  const until = async (accept: (m: Msg) => boolean, from = 0): Promise<Msg> => {
    for (const end = Date.now() + 60_000; Date.now() < end; await new Promise((r) => setTimeout(r, 5))) {
      const m = said.slice(from).find(accept);
      if (m) return m;
    }
    throw new Error(`premise: the plugin never said it; it said ${said.slice(from).map((m) => m.type).join(', ')}`);
  };

  await page.exposeFunction('toMain', (m: Msg) => send(m));
  if (before) {
    await before(async (m, type) => {
      const from = said.length;
      send(m);
      const r = await until((x) => x.type === type || x.type === 'refused', from);
      if (r.type === 'refused') throw new Error(`premise: ${m.type} was refused: ${r.message}`);
      return r;
    });
    await new Promise((r) => setTimeout(r, 600));   // the run's last records, and its undo step
    said.length = 0; asked.length = 0;
  }
  open = true;
  await page.goto(origin);
  const panel = page.frameLocator('#panel');

  return {
    figma: host, pages, read, undo, said, asked, page, panel, send, until,
    hear: (f) => { heard = f; },
    holdBack: (which, until) => { back = { which, until }; },
    lag: (ms) => { lagMs = ms; },
    onPress: (when, f) => { pressed = { when, f }; },
    select: (nodes) => { (host as any).currentPage.selection = nodes; for (const f of handlers.selectionchange ?? []) f(); },
    holdAfter: (when, file) => {
      let reached!: () => void, release!: () => void;
      const released = new Promise<void>((r) => { release = r; });
      const at = new Promise<void>((r, refuse) => {
        const late = setTimeout(() => refuse(new Error(`premise: the run never got to where it was to be held; the plugin said ${said.slice(-8).map((m) => m.type === 'run-progress' ? `${m.run}/${m.phase}:${m.done}` : m.type).join(' ')}`)), 30_000);
        reached = () => { clearTimeout(late); r(); };
      });
      at.catch(() => undefined);
      hold = { when, file, armed: !when && !file, reached, released };
      return { reached: at, release };
    },
    window: async () => {
      const posted: Msg[] = [];
      const other = { ...ui, postMessage: (m: Msg) => posted.push(m), onmessage: null as null | ((m: Msg, p: object) => void) };
      boot(windowOf({ ui: other, commitUndo: () => undo.commitUndo(), saveVersionHistoryAsync: async () => ({ id: 'v' }), on: () => undefined }));
      const sendOther = (m: Msg): void => other.onmessage?.(m, {});
      // As a window's panel does when it opens: the plugin reads the brand the file holds.
      sendOther({ type: 'ui-ready' });
      await new Promise((r) => setTimeout(r, 1500));
      return {
        send: sendOther,
        answer: async (m: Msg, type: string): Promise<Msg> => {
          const from = posted.length;
          sendOther(m);
          for (const end = Date.now() + 60_000; Date.now() < end; await new Promise((r) => setTimeout(r, 5))) {
            const r = posted.slice(from).find((x) => x.type === type || x.type === 'refused');
            if (r) return r;
          }
          throw new Error(`premise: the other window never answered ${m.type}`);
        },
      };
    },
    close: async () => { open = false; for (const f of handlers.close ?? []) f(); await page.close(); },
    reopen: async () => {
      const again = await browser.newPage({ viewport: { width: 1100, height: 760 } });
      again.setDefaultTimeout(15_000);
      const other = { ...ui, postMessage: (m: Msg) => { void again.evaluate((x) => (window as any).toPanel?.(x), m).catch(() => undefined); }, onmessage: null as null | ((m: Msg, p: object) => void) };
      boot(windowOf({ ui: other, commitUndo: () => undo.commitUndo(), saveVersionHistoryAsync: async () => ({ id: 'v' }), on: () => undefined }));
      await again.exposeFunction('toMain', (m: Msg) => other.onmessage?.(m, {}));
      await again.goto(origin);
      return { page: again, panel: again.frameLocator('#panel'), done: () => again.close() };
    },
    agent: async (cmd, args) => {
      send({ type: 'agent-link', on: true });
      const from = said.length;
      send({ type: 'agent-command', command: { v: 1, id: `row-${from}`, cmd, args, issuedAt: new Date().toISOString() } });
      return (await until((m) => m.type === 'agent-result', from)).result as Msg;
    },
    done: async () => { if (open) await page.close(); if (errors.length) throw new Error(`the panel raised: ${errors[0]}`); },
  };
};
