/**
 * AN AGENT'S WRITES, THROUGH EVERY SITUATION (#6786): `apply-theme`, `set-override` and `update-components`, sent over the link as
 * the desktop bridge sends them, with the panel open beside them.
 *
 *   npx tsx apps/plugin/test-write-flows-agent.ts
 *
 * INDEPENDENCE (docs/34): each row's words and due sets are typed here. The four checks are `flow-table.ts`'s.
 */
import { BRAND, closeWorld, finish, openUpdates, openWorld, runFlow, settled, type Cell, type Flow, type Msg, type Observed, type Row } from './flow-table';
import { dim, FOUR, setNamed } from './flow-files';
import { BASELINE_KEY } from './src/member-baseline';
import { BUILT_BY_KEY } from './src/build-stamp';
import { writeRecord } from './src/file-record';
import { NS } from './src/persist-figma';

/* eslint-disable @typescript-eslint/no-explicit-any */
const newer = (r: Row): void => { writeRecord(r.figma.root, BUILT_BY_KEY, JSON.stringify({ x: { engine: '9.9.9', rev: 999, at: Math.floor(Date.now() / 1000) + 3600 } })); };
const verdict = (m: Msg): any => (m as any).result?.verdict ?? {};
const dataOf = (m: Msg): any => (m as any).result?.data ?? {};
/** The answers an act was given, for its row's checks. */
let answers: Msg[] = [];
const answered = (test: (m: Msg) => boolean) => (): boolean => answers.length > 0 && test(answers.at(-1)!);
const kept = async (r: Row): Promise<void> => { await settled(r).catch(() => undefined); await openUpdates(r); };
/** Holds the run where `when` says, does `then`, and lets it go on. */
type Between = () => Promise<void>;
type At = (r: Row) => { reached: Promise<void>; release: () => void };
/** Theme's second step is under way. */
const inTheme: At = (r) => r.holdAfter((m) => m.type === 'agent-progress' && (m as any).progress.phase === 'apply-theme' && (m as any).progress.done === 1);
/** The first set is recorded, and the others are still to write: an agent's update says no progress per set. */
const betweenSets: At = (r) => {
  const record = (): string => setNamed(r, 'tag').children[1].getSharedPluginData(NS, BASELINE_KEY), was = record();
  return r.holdAfter(undefined, () => record() !== was);
};
const during = async (r: Row, at: At, run: () => Promise<Msg>, then: () => Promise<unknown>): Promise<void> => {
  const h = at(r), answer = run();
  await h.reached;
  await then();
  h.release();
  answers.push(await answer);
  await kept(r);
};
const built = async (r: Row): Promise<void> => {
  const other = await r.window();
  const a = await other.answer({ type: 'build-components', def: 'spinner' }, 'component-result');
  if (!a.ok) throw new Error(`premise: the other window built nothing: ${a.headline ?? a.message}`);
};
const theirs: readonly [string, (o: Observed) => boolean] = ['1: what the other window built is still there', (o) => o.r.read().includes('spinner/medium')];
const NEWER: Cell = { title: null, history: 'Refused', due: [], nothing: true, also: [['2: the agent is told a newer release wrote the file', answered((m) => /newer release of Prism3/i.test(JSON.stringify(m)))]] };
const history = (name: string): readonly [string, (o: Observed) => boolean] => [`2: History names the run ${name}`, (o) => new RegExp(`\\| ${name} \\| [^|]*· Agent ·`).test(o.history)];
const NO_STOP = 'no Stop is offered for this command: only an applied update and a style guide have a safe place to stop (#4992)';
const NOT_SETS = 'it writes variables and styles, and reads no component set';

const flow = (name: string, run: (r: Row, between?: Between) => Promise<Msg>, o: {
  at: At; run: Cell; closed: Cell; before: Cell; during: Cell; after: Cell; situations?: Flow['situations']; cannot: Flow['cannot'];
}): Flow => ({
  name, before: FOUR, edit: dim,
  ready: async () => { answers = []; },
  situations: {
    run: { act: async (r) => { answers.push(await run(r)); await kept(r); }, expect: o.run },
    closed: {
      // A command with a preview files its own History row first, as its own step: one undo is measured from after it.
      act: async (r) => {
        let mine = '';
        const h = await new Promise<ReturnType<At>>((ready) => {
          void run(r, async () => { await new Promise((q) => setTimeout(q, 900)); mine = r.read(); ready(o.at(r)); }).catch(() => undefined);
        });
        await h.reached;
        await r.close();
        await new Promise((q) => setTimeout(q, 500));
        return [mine];
      },
      expect: o.closed,
    },
    refused: { plant: newer, act: async (r) => { answers.push(await run(r)); await openUpdates(r); }, expect: NEWER },
    'window-during': { act: async (r) => { await during(r, o.at, () => run(r), () => built(r)); return 'all'; }, expect: o.during },
    'window-after': {
      act: async (r) => {
        const before = r.read();
        answers.push(await run(r));
        await kept(r);
        const mine = r.read();
        await built(r);
        await new Promise((q) => setTimeout(q, 600));
        return [mine, before];
      },
      expect: o.after,
    },
    ...o.situations,
  },
  cannot: o.cannot,
});

/* ── apply-theme ───────────────────────────────────────────────────────────────────────────────────────────────── */
// Density back to the brand's own: the three sets built under it are current again once Theme is written.
const theme = async (r: Row, between?: Between): Promise<Msg> => { await between?.(); return r.agent('apply-theme', { input: BRAND }); };
const THEMED: Cell = { title: null, history: 'Done', due: [], also: [history('Apply theme'), ['2: the agent is told it was applied', answered((m) => verdict(m).ok === true)]] };
const applyTheme = flow('Agent › apply-theme', theme, {
  at: inTheme, run: THEMED, during: { ...THEMED, also: [...(THEMED as any).also, theirs] }, after: THEMED,
  closed: { title: null, history: null, due: ['divider', 'link', 'tag'] }, before: THEMED,
  situations: {
    'window-before': {
      act: async (r) => { const other = await r.window(); await other.answer({ type: 'build-components', def: 'spinner' }, 'component-result'); await new Promise((q) => setTimeout(q, 600)); const between = r.read(); answers.push(await theme(r)); await kept(r); return [between]; },
      expect: THEMED,
    },
  },
  cannot: { 'stop-theme': NO_STOP, 'stop-check': NO_STOP, 'stop-between': NO_STOP, 'stop-last': NO_STOP, waits: NOT_SETS, unreadable: NOT_SETS, 'not-ticked': 'a command has no list to tick' },
});

/* ── set-override ──────────────────────────────────────────────────────────────────────────────────────────────── */
const CHANGES = [{ mode: 'light', role: 'text.link.rest', palette: 'neutral', step: '700' }];
const preview = async (r: Row): Promise<string> => String(dataOf(await r.agent('set-override', { changes: CHANGES, confirm: false })).previewHash);
const override = async (r: Row, between?: Between): Promise<Msg> => {
  const previewHash = await preview(r);
  await between?.();
  return r.agent('set-override', { changes: CHANGES, confirm: true, previewHash });
};
const SAVED: Cell = { title: null, history: 'Done', due: ['divider', 'link', 'tag'], also: [history('Color override'), ['2: the agent is told it was saved', answered((m) => verdict(m).applied === true)]] };
const setOverride = flow('Agent › set-override', override, {
  at: inTheme, run: SAVED, during: { ...SAVED, also: [...(SAVED as any).also, theirs] }, after: SAVED,
  closed: { title: null, history: null, due: ['divider', 'link', 'tag'] }, before: SAVED,
  situations: {
    'window-before': {
      // Another window writes a brand between the preview and the confirm, so the preview no longer stands.
      act: async (r) => {
        const hash = await preview(r), other = await r.window();
        const a = await other.answer({ type: 'apply-theme', input: { ...BRAND, density: 'compact', radiusScale: 1.4 } }, 'apply-result');
        if (!a.ok) throw new Error(`premise: the other window wrote no theme: ${a.headline} ${a.summary}`);
        await new Promise((q) => setTimeout(q, 600));
        const theirsLeft = r.read();
        answers.push(await r.agent('set-override', { changes: CHANGES, confirm: true, previewHash: hash }));
        await openUpdates(r);
        return [theirsLeft];
      },
      expect: { title: null, history: 'Refused', due: ['divider', 'link', 'tag'], nothing: true, also: [['2: the agent is told nothing was written', answered((m) => verdict(m).applied !== true)]] },
    },
  },
  cannot: { 'stop-theme': NO_STOP, 'stop-check': NO_STOP, 'stop-between': NO_STOP, 'stop-last': NO_STOP, waits: NOT_SETS, unreadable: NOT_SETS, 'not-ticked': 'a command has no list to tick' },
});

/* ── update-components ─────────────────────────────────────────────────────────────────────────────────────────── */
const check = async (r: Row, def?: string): Promise<{ def?: string; previewHash: string }> => {
  const a = await r.agent('update-components', { ...(def ? { def } : {}), confirm: false });
  const d = dataOf(a);
  return { ...(def ? { def } : {}), previewHash: String(d.update?.previewHash ?? d.updateFile?.previewHash) };
};
const update = async (r: Row, between?: Between, def?: string): Promise<Msg> => {
  const c = await check(r, def);
  await between?.();
  return r.agent('update-components', { ...c, confirm: true });
};
const UPDATED: Cell = {
  title: null, history: 'Done', due: [],
  also: [['2: the agent is told what was updated, the edit kept', answered((m) => /^✓ updated \d+ in place · 1 set kept edits/.test(verdict(m).headline))],
    ['2: History names the run Update file', (o) => /\| Update file \| [^|]*· Agent ·/.test(o.history), '#7207']],
};
const updateComponents = flow('Agent › update-components', update, {
  at: betweenSets, run: UPDATED, during: { ...UPDATED, also: [...(UPDATED as any).also, theirs] }, after: UPDATED,
  closed: { title: null, history: null, due: ['divider', 'link', 'tag'] }, before: UPDATED,
  situations: {
    'stop-between': {
      act: async (r) => { await during(r, betweenSets, () => update(r), async () => { r.send({ type: 'agent-stop', id: r.asked.filter((m) => m.type === 'agent-command').at(-1)!.command.id }); }); },
      expect: { title: null, history: 'With problems', due: ['divider', 'link'], also: [['2: the agent is told it stopped', answered((m) => /stopped/i.test(verdict(m).headline ?? ''))]] },
    },
    waits: {
      plant: (r) => setNamed(r, 'divider').children[0].setSharedPluginData(NS, BASELINE_KEY, ''),
      act: async (r) => { answers.push(await update(r)); await kept(r); },
      expect: { title: null, history: 'With problems', due: [], also: [['2: the agent is told the set that waits', answered((m) => /divider/.test(JSON.stringify(verdict(m))) && /no record/i.test(JSON.stringify(verdict(m))))]] },
    },
    unreadable: {
      plant: (r) => { Object.defineProperty(setNamed(r, 'link'), 'componentPropertyDefinitions', { configurable: true, get() { throw new Error('in get_componentPropertyDefinitions: Component set has existing errors'); } }); },
      // The check names the set that can't be read; the confirmed run, which leaves it, does not.
      act: async (r) => { const c = await r.agent('update-components', { confirm: false }); answers.push(c); await r.agent('update-components', { confirm: true, previewHash: dataOf(c).updateFile.previewHash }); await kept(r); },
      expect: { title: null, history: 'Done', due: [], also: [['2: the agent\'s check names the set that can\'t be read', answered((m) => /link: can.t be checked\. the set.s property definitions could not be read/.test(verdict(m).summary ?? ''))]] },
    },
    'not-ticked': {
      act: async (r) => { answers.push(await update(r, undefined, 'tag')); await kept(r); },
      expect: { title: null, history: 'Done', due: ['divider', 'link'] },
    },
    'window-before': {
      act: async (r) => {
        const c = await check(r), other = await r.window();
        const o = await other.answer({ type: 'update-check-request', defs: ['tag'] }, 'update-check');
        await other.answer({ type: 'update-sets', defs: ['tag'], previewHash: o.previewHash, handEdits: 'keep' }, 'component-update-result');
        await new Promise((q) => setTimeout(q, 600));
        const theirsLeft = r.read();
        answers.push(await r.agent('update-components', { ...c, confirm: true }));
        await openUpdates(r);
        return [theirsLeft];
      },
      expect: { title: null, history: 'Refused', due: ['divider', 'link'], nothing: true, also: [['2: the agent is told the file changed', answered((m) => /changed|moved/i.test(JSON.stringify(m)))]] },
    },
  },
  cannot: { 'stop-theme': 'it writes no theme', 'stop-check': 'a Stop is offered once the run is writing sets', 'stop-last': 'no Stop is offered on the last set (#6714)' },
});

await openWorld();
for (const f of [applyTheme, setOverride, updateComponents]) await runFlow(f);
await closeWorld();
finish();
