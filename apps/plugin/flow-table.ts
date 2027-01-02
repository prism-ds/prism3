/**
 * THE WRITE-FLOW TABLE'S SHARED HALF (#6786): what a row expects, how a person acts on a run, and the four things every row checks.
 *
 * A FLOW is a way Prism3 writes the file. A SITUATION is what else happens. A row is one of each, and says what should then be
 * true, typed by hand from what the run is for, not read off the plugin (docs/34). A pair that can't happen says why. A row that
 * fails on `main` names its issue, and passes only while it still fails, so a fix has to take the mark off.
 *
 * THE FOUR CHECKS, on every row that runs:
 *   1. what a person did is still in the file, or the panel named it before writing over it;
 *   2. the words: the drawer's title, its rows, and History's word for the run;
 *   3. the next check: a panel opened fresh on the file lists what is due, and only that;
 *   4. one undo leaves the file as it was before the run, the person's edit kept; a second takes the edit back.
 */
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { row, openWorld, closeWorld, type Msg, type Row } from './flow-world';
import { BUILT_BY_KEY } from './src/build-stamp';
import { writeRecord } from './src/file-record';

/* eslint-disable @typescript-eslint/no-explicit-any */
export { row, openWorld, closeWorld, type Row, type Msg };
export const BRAND = Object.values(EXAMPLE_BRANDS_JSON)[0] as unknown as BrandInput;

export const SITUATIONS = ['run', 'stop-theme', 'stop-check', 'stop-between', 'stop-last', 'closed', 'waits', 'refused', 'unreadable', 'not-ticked',
  'window-before', 'window-during', 'window-after'] as const;
export type Situation = typeof SITUATIONS[number];

/** What a row leaves behind, as a person reads it. */
export type Expect = {
  /** The drawer's title once the run has ended; `null` where no run starts. */
  title: RegExp | null;
  /** History's word for the run: 'Done', 'With problems', 'Failed'; `null` where History has no row of it. Absent: an `also` says. */
  history?: string | null;
  /** Each result row's last word, by its name: 'Applied', 'Updated', 'Not run'; `null` for a row that isn't drawn. */
  rows?: Record<string, string | null>;
  /** The sets a fresh panel lists as due afterward. */
  due: string[];
  /** The run wrote nothing. */
  nothing?: true;
  /** More to say, each true. */
  /** With an issue, a check known to fail on `main`: it passes only while it still fails. */
  also?: readonly (readonly [label: string, check: (o: Observed) => boolean | Promise<boolean>, fails?: string])[];
};
export type Observed = { drawer: string; history: string; due: string[]; fresh: string; before: string; r: Row };
export type Cell = Expect | { cannot: string } | (Expect & { fails: string });

let failed = 0, executed = 0, known = 0;
const out = (s: string): void => { process.stdout.write(`${s}\n`); };
export const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) out(`  ✓ ${label}`);
  else { failed++; out(`  ✗ ${label}`); }
};
export const finish = (): never => {
  out(failed ? `\n❌ ${failed} FAILED — ${executed} assertions executed` : `\n✅ ALL PASS — ${executed} assertions executed${known ? `, ${known} known failure(s)` : ''}`);
  process.exit(failed ? 1 : 0);
};

/* ── reading the panel ─────────────────────────────────────────────────────────────────────────────────────────── */
export const flatText = (s: string): string => s.replace(/\s*\n+\s*/g, ' | ');
export const drawer = async (r: Pick<Row, 'panel'>): Promise<string> => flatText(await r.panel.locator('#p3-upd-drawer').innerText());
export const historyText = async (r: Row): Promise<string> => {
  await r.panel.locator('[data-p3="update-tab-history"]').click();
  await r.panel.locator('#p3-upd-drawer').getByText('Today').or(r.panel.locator('#p3-upd-drawer').getByText('Nothing yet')).first().waitFor({ timeout: 4000 }).catch(() => undefined);
  return drawer(r);
};
/** A result row's last word: the text after its name, past a count of edits kept. */
export const rowWord = (text: string, name: string): string | null => {
  const m = new RegExp(`(?:^|\\| )${name} \\| (?:\\d+ edits? kept \\| )?([^|]+?)(?: \\||$)`).exec(text);
  return m ? m[1].trim() : null;
};
export const title = (text: string): string => /History(?: \| \d+)? \| ([^|]+?) \|/.exec(text)?.[1] ?? '';

/* ── acting as a person ────────────────────────────────────────────────────────────────────────────────────────── */
export const editBrandColor = async (r: Row, hex = '#ff3366'): Promise<void> => {
  await r.panel.getByRole('button', { name: 'Theme', exact: true }).first().click();
  const input = r.panel.locator('[data-p3="primary-hex"]');
  await input.fill(hex);
  await input.press('Enter');
};
export const openUpdates = async (r: Pick<Row, 'panel' | 'page'>): Promise<void> => {
  await r.panel.locator('[data-p3="update-file"]').click();
  await r.panel.locator('[data-p3="update-go"], [data-p3="update-tab-queue"]').first().waitFor();
  // The checks the drawer starts are answered before a person reads it.
  await r.panel.locator('[data-p3="update-drawer-checking"], [data-p3="update-checking"]').first().waitFor({ state: 'detached', timeout: 10_000 }).catch(() => undefined);
  await r.page.waitForTimeout(700);
};
export const go = (r: Row) => r.panel.locator('[data-p3="update-go"]');
export const stop = (r: Row) => r.panel.locator('[data-p3="update-stop"]');
export const untick = async (r: Row, key: string): Promise<void> => { await r.panel.locator(`[data-key="${key}"]`).first().click(); await r.page.waitForTimeout(200); };
export const atProgress = (run: string, phase: string, done?: number) => (m: Msg): boolean => m.type === 'run-progress' && m.run === run && m.phase === phase && (done === undefined || m.done === done);
/** The run over, as the panel sees it: its History row is drawn, and the drawer has its last words. */
export const settled = async (r: Row): Promise<void> => {
  // `history-keep` is the panel's own word to the plugin that it has drawn the run.
  for (const end = Date.now() + 30_000; !r.asked.some((m) => m.type === 'history-keep'); await new Promise((q) => setTimeout(q, 20))) if (Date.now() > end) throw new Error('premise: the run never ended');
  await r.page.waitForTimeout(600);
};

/** What a fresh panel on the same file lists as due. */
export const nextCheck = async (r: Row): Promise<{ due: string[]; fresh: string }> => {
  const again = await r.reopen();
  await openUpdates(again);
  const due = (await again.panel.locator('[data-p3="update-remove-due"]').evaluateAll((els) => els.map((e) => String(e.getAttribute('data-key')).replace('remove-due=', '')))).sort();
  const fresh = await drawer(again);
  await again.done();
  return { due, fresh };
};

/** The file without what is only ever Prism3's note of a run: its History, which a preview and a refusal add to, in a step whose place depends on timing, and a newer
 *  release's stamp, which is that release's write. */
const bare = (file: string): string => JSON.stringify((JSON.parse(file) as unknown[]).map((part) => (Array.isArray(part)
  ? part.filter((x) => !(Array.isArray(x) && (x[0] === 'prism3:run-history' || x[0] === 'prism3:prism3:builtBy'))) : part)));

/* ── a row ─────────────────────────────────────────────────────────────────────────────────────────────────────── */
export type Flow = {
  name: string;
  /** The file as the flow finds it, before the panel opens. */
  before: Parameters<typeof row>[0];
  /** What a person does to it by hand before the run, as one undo step of theirs. Answers whether it is still there. */
  edit: (r: Row) => () => boolean;
  /** Gets the panel to where the run is pressed. */
  ready: (r: Row) => Promise<void>;
  /** Each situation it can be in: what happens from the press on. `plant` changes the file first. */
  situations: Partial<Record<Situation, { plant?: (r: Row) => void | Promise<void>; /** Planted once the panel is ready to press, not before it opens. */ late?: true; /** Answers the file as each undo should leave it, newest first, where another window's writes are among the steps. */ act: (r: Row) => Promise<void | readonly string[] | 'all'>; expect: Cell }>>;
  cannot: Partial<Record<Situation, string>>;
};

/** Every situation is a row or has its reason: a gap can't pass for a choice. */
export const complete = (flow: Flow): void => {
  const missing = SITUATIONS.filter((s) => !flow.situations[s] && !flow.cannot[s]), both = SITUATIONS.filter((s) => flow.situations[s] && flow.cannot[s]);
  ok(!missing.length && !both.length, `${flow.name}: every situation has a row or a reason (missing: ${missing.join(', ') || 'none'}; both: ${both.join(', ') || 'none'})`);
};

export const runFlow = async (flow: Flow, only: readonly string[] = process.argv.slice(2)): Promise<void> => {
  complete(flow);
  for (const situation of SITUATIONS) {
    const s = flow.situations[situation];
    if (!s || (only.length && !only.includes(situation))) continue;
    const name = `${flow.name} › ${situation}`;
    if ('cannot' in s.expect) { out(`  – ${name}: ${s.expect.cannot}`); continue; }
    const e = s.expect, fails = 'fails' in e ? e.fails : null;
    out(`\n${name}${fails ? `  (known failure ${fails})` : ''}`);
    const was = failed;
    const r = await row(flow.before);
    try {
      const untouched = r.read();
      let kept: () => boolean = () => true;
      r.undo.edit(() => { kept = flow.edit(r); });
      if (!s.late) await s.plant?.(r);
      await flow.ready(r);
      if (s.late) await s.plant?.(r);
      const before = r.read();
      const shown = (await r.panel.locator('#p3-upd-drawer').isVisible()) ? await drawer(r) : '';
      const steps = await s.act(r);
      const closed = r.page.isClosed();
      // A dialog that holds a run's own result is read past: closed, as a person does before looking anywhere else.
      for (const way of ['draw-done', 'draw-cancel']) {
        const b = r.page.isClosed() ? null : r.panel.locator(`[data-p3="${way}"]`);
        if (b && await b.isVisible()) { await b.click(); break; }
      }
      // The drawer is where a run is read: opened, where the press was made from a page.
      if (!closed && !(await r.panel.locator('#p3-upd-drawer').isVisible())) await r.panel.locator('[data-p3="update-file"]').click();
      const text = closed ? '' : await drawer(r);
      // A file with brands lists its own read-back on open, which is no run of this row's.
      const history = closed ? '' : (await historyText(r)).replace(/\| Read-back \| [^|]+ \| Done /g, '');
      // The drawer closed, the bar's one line is what is left of the run.
      let bar = '';
      if (!closed) {
        const shut = r.panel.locator('[data-p3="update-collapse"]');
        if (await shut.isVisible()) await shut.click();
        await r.page.waitForTimeout(300);
        bar = (await r.panel.locator('[data-p3="activity-status"]').first().innerText().catch(() => '')).trim();
      }
      const { due, fresh } = await nextCheck(r);
      const o: Observed = { drawer: text, history, due, fresh, before: shown, r };

      ok(kept() || /replacing any edit/.test(shown), `${name} · 1: what a person did is still there, or was named first`);
      if (!closed) {
        if (e.title) ok(e.title.test(title(text)), `${name} · 2: the drawer says ${e.title} (it says "${title(text)}")`);
        const word = /\| (Done|With problems|Failed|Refused) \|/.exec(history)?.[1] ?? null;
        if (e.history !== undefined) ok(word === e.history, `${name} · 2: History says ${e.history ?? 'nothing of it'} (it says ${word ?? 'nothing'})`);
        if (e.title) {
          const not = word === 'Done' ? /stopped|failed|waiting|not /i : /Stopped|Waiting/.test(title(text)) ? /^File updated/ : word === 'Failed' ? /^(File updated|✓)/ : null;
          ok(bar !== '' && !(not && not.test(bar)), `${name} · 2: and the closed drawer's line agrees (it says "${bar}")`);
        }
        for (const [rowName, want] of Object.entries(e.rows ?? {})) ok(rowWord(text, rowName) === want, `${name} · 2: the ${rowName} row says ${want} (it says ${rowWord(text, rowName)})`);
      }
      ok(JSON.stringify(due) === JSON.stringify([...e.due].sort()), `${name} · 3: the next check lists ${e.due.join(', ') || 'no set'} (it lists ${due.join(', ') || 'none'})`);
      for (const [label, check, issue] of e.also ?? []) {
        if (!issue) { ok(await check(o), `${name} · ${label}`); continue; }
        const now = await check(o);
        if (!now) known++;
        ok(!now, `${name} · ${label}: still fails, as ${issue} says. If it is fixed, take the mark off`);
      }
      const now = bare(r.read());
      if (e.nothing) {
        const was = bare(Array.isArray(steps) ? steps[0] : before);
        let i = 0;
        while (i < now.length && was[i] === now[i]) i++;
        ok(now === was, `${name} · 4: nothing was written${now === was ? '' : ` (…${now.slice(i - 100, i + 120)}… was …${was.slice(i - 100, i + 120)}…)`}`);
      } else if (steps === 'all') {
        // Two windows writing at once share one history, so no step is one window's alone: all of them still come back.
        ok(Array.from({ length: 12 }, (_, i) => bare(r.undo.after(i + 1))).includes(bare(untouched)), `${name} · 4: undoing step by step comes back to the file as it began`);
      } else if (now === bare(before)) {
        ok(true, `${name} · 4: nothing of this run's was written to undo`);
      } else {
        // The person's edit is its own step under the run's: one undo leaves it, the next takes it.
        const want = steps ?? [before, untouched];
        ok(bare(r.undo.after(1)) === bare(want[0]), `${name} · 4: one undo takes back the newest write and nothing else`);
        // Between the person's edit and the run the panel may have kept something of its own, a step each: the edit's is below them.
        want.slice(1).forEach((file) => ok(Array.from({ length: 8 }, (_, i) => bare(r.undo.after(i + 2))).includes(bare(file)), `${name} · 4: further undos come back to the file before it`));
      }
    } catch (err) {
      ok(false, `${name}: ${String(err).split('\n')[0]}`);
    } finally {
      await r.done().catch((err) => ok(false, `${name}: ${String(err).split('\n')[0]}`));
    }
    if (fails) {
      // A known failure passes only while it still fails.
      const broke = failed - was;
      failed = was;
      if (broke) known++;
      ok(broke > 0, `${name}: still fails, as ${fails} says. If it is fixed, take the mark off`);
    }
  }
};

/* ── the situations every press of the panel shares ────────────────────────────────────────────────────────────── */
/** A run a person starts with one press. `ends`: the message the plugin posts when its writes are done. `at`: where it is held. */
export type Press = { press: (r: Row) => Promise<void>; at: (r: Row) => { reached: Promise<void>; release: () => void }; wait: (r: Row) => Promise<void> };
export const NEWER_STAMP = (r: Row): void => { writeRecord(r.figma.root, BUILT_BY_KEY, JSON.stringify({ x: { engine: '9.9.9', rev: 999, at: Math.floor(Date.now() / 1000) + 3600 } })); };
/** The messages of the panel's that start a write. */
const WRITES = ['apply-theme', 'build-components', 'update-sets', 'draw-sheet', 'prune', 'style-guide'];
/** A second window builds a set of its own. */
export const otherBuilds = async (r: Row, def = 'spinner'): Promise<void> => {
  const other = await r.window();
  const a = await other.answer({ type: 'build-components', def }, 'component-result');
  if (!a.ok) throw new Error(`premise: the other window built nothing: ${a.headline ?? a.message}`);
};
export const theirs = (mark: string): readonly [string, (o: Observed) => boolean] => ['1: what the other window wrote is still there', (o) => o.r.read().includes(mark)];
export const during = async (r: Row, p: Press, then: () => Promise<unknown>): Promise<void> => {
  const h = p.at(r);
  await p.press(r);
  await h.reached;
  await then();
  h.release();
  await p.wait(r);
};
/** `run`, `closed`, `refused`, and the other window before, during and after, from one press. */
export const shared = (p: Press, e: { run: Expect; closedDue: string[]; other?: string; otherMark?: string; before?: Expect; during?: Expect; after?: Expect; refusedDue?: string[]; refused?: Partial<Expect> }): Flow['situations'] => {
  let answered = '';
  const mark = e.otherMark ?? 'spinner/medium', def = e.other ?? 'spinner';
  const with_ = (x: Expect): Expect => ({ ...x, also: [...(x.also ?? []), theirs(mark)] });
  return {
    run: { act: async (r) => { await p.press(r); await p.wait(r); }, expect: e.run },
    closed: { act: async (r) => { const h = p.at(r); await p.press(r); await h.reached; await r.close(); await new Promise((q) => setTimeout(q, 500)); }, expect: { title: null, history: null, due: e.closedDue } },
    // A newer release writes the file while the panel is open, and the person presses what it still offers.
    refused: {
      // Written as the press arrives: a panel left to find it first would grey the button, some runs and not others.
      plant: (r) => r.onPress((m) => WRITES.includes(m.type), () => NEWER_STAMP(r)), late: true, act: async (r) => { await p.press(r); await r.page.waitForTimeout(1500); answered = flatText(await r.panel.locator('body').innerText()); },
      expect: { title: null, history: 'Refused', due: e.refusedDue ?? [], nothing: true, ...e.refused, also: [['2: the panel says a newer release wrote the file', () => /A newer release of Prism3/.test(answered)], ...(e.refused?.also ?? [])] },
    },
    'window-before': {
      act: async (r) => { await otherBuilds(r, def); await new Promise((q) => setTimeout(q, 600)); const left = r.read(); await p.press(r); await p.wait(r); return [left]; },
      expect: with_(e.before ?? e.run),
    },
    'window-during': { act: async (r) => { await during(r, p, () => otherBuilds(r, def)); return 'all'; }, expect: with_(e.during ?? e.run) },
    'window-after': {
      act: async (r) => { const was = r.read(); await p.press(r); await p.wait(r); const mine = r.read(); await otherBuilds(r, def); await new Promise((q) => setTimeout(q, 600)); return [mine, was]; },
      expect: with_(e.after ?? e.run),
    },
  };
};
