/**
 * THE PANEL'S OTHER WRITES, THROUGH EVERY SITUATION (#6786): adding sets, Docs' Update file, Docs' Draw specs, and Clean up's
 * Remove.
 *
 *   npx tsx apps/plugin/test-write-flows-panel.ts
 *
 * INDEPENDENCE (docs/34): each row's words and due sets are typed here. The four checks are `flow-table.ts`'s.
 */
import { bare, closeWorld, finish, go, historyText, ok, openUpdates, openWorld, row, runFlow, settled, shared, type Flow, type Press, type Row } from './flow-table';
import { dim, FOUR, QUIET } from './flow-files';

/* eslint-disable @typescript-eslint/no-explicit-any */
const nav = async (r: Row, name: string): Promise<void> => { await r.panel.getByRole('button', { name, exact: true }).first().click(); };
const NOT_SETS = 'it reads no component set';
const NO_THEME = 'this run writes no theme';

/* ── adding sets ───────────────────────────────────────────────────────────────────────────────────────────────── */
const add: Press = {
  press: async (r) => { await go(r).click(); },
  at: (r) => r.holdAfter((m) => m.type === 'component-progress'),
  wait: settled,
};
const adding: Flow = {
  name: 'Updates › add a set',
  before: QUIET,
  edit: dim,
  ready: async (r) => { await nav(r, 'Components'); await r.panel.locator('[aria-label="Add Spinner to file"]').first().click(); await openUpdates(r); },
  situations: shared(add, {
    run: { title: /^Components added$/, history: 'Done', rows: { Spinner: 'Added' }, due: [] }, closedDue: [], other: 'badge', otherMark: 'badge',
    refused: { history: undefined, also: [['2: History calls it a refusal', (o) => /\| Refused \|/.test(o.history), '#7208'], ['2: and the drawer calls it no failure', (o) => !/Stopped at|\| Failed/.test(o.drawer), '#7208']] },
  }),
  cannot: { 'stop-theme': NO_THEME, 'stop-check': 'an add has no check before it writes', 'stop-between': 'an add is one step, and no Stop is offered on the last (#6714)', 'stop-last': 'no Stop is offered on the last step (#6714)', waits: 'a set being added has no record to wait on', unreadable: 'a set being added is not in the file to read', 'not-ticked': 'unticked, it is not queued, and there is nothing to press' },
};

/* ── Docs' Update file ─────────────────────────────────────────────────────────────────────────────────────────── */
const docs: Press = {
  press: async (r) => { await r.panel.locator('[data-p3="docs-update"]').click(); },
  at: (r) => r.holdAfter((m) => m.type === 'style-guide-table'),
  wait: settled,
};
const drawing: Flow = {
  name: 'Docs › Update file',
  before: QUIET,
  edit: dim,
  ready: async (r) => { await nav(r, 'Docs'); await r.panel.locator('[data-p3="docs-guides-choice-all"]').click(); await r.page.waitForTimeout(1000); },
  situations: shared(docs, { run: { title: /^Style guides drawn$/, history: 'With problems', due: [], also: [['2: and says why', (o) => /3 specimens aren’t bound to their tokens because Figma can’t load DM Sans Regular/.test(o.drawer)]] }, closedDue: [], refused: { history: undefined, also: [['2: History calls it a refusal', (o) => /\| Refused \|/.test(o.history), '#7208'], ['2: and the drawer calls it no failure', (o) => !/Stopped at|\| Failed/.test(o.drawer), '#7208']] } }),
  cannot: { 'stop-theme': NO_THEME, 'stop-check': 'Docs’ run has no check before it draws', 'stop-between': 'style guides are one step, and no Stop is offered on the last (#6714)', 'stop-last': 'no Stop is offered on the last step (#6714)', waits: NOT_SETS, unreadable: NOT_SETS, 'not-ticked': 'with nothing chosen there is nothing to press' },
};

/* ── Docs' Draw specs for one component ────────────────────────────────────────────────────────────────────────── */
/** How much the panel had sent when a press began: a row sent before it (a preview's) is not that run's. */
let pressedAt = 0;
const specs: Press = {
  // #7131: Draw specs now asks first, and the dialog's own button starts the run.
  press: async (r) => { await r.panel.locator('[data-p3="docs-pick-draw"]').click(); pressedAt = r.asked.length; await r.panel.locator('[data-p3="draw-go"]').click(); },
  at: (r) => r.holdAfter((m) => m.type === 'version-saved'),
  // The run is over once the plugin has its History row (`settled`), which a slow machine makes late.
  wait: async (r) => { await r.until((m) => /-result$/.test(m.type)); await settled(r, pressedAt); },
};
const sheet: Flow = {
  name: 'Docs › Draw specs',
  before: QUIET,
  edit: dim,
  ready: async (r) => {
    await nav(r, 'Docs');
    const page = r.pages.find((p: any) => p.name.includes('Tag'));
    await r.figma.setCurrentPageAsync?.(page);
    r.figma.currentPage = page;
    const set = page.children.find((c: any) => c.type === 'COMPONENT_SET');
    page.selection = [set];
    r.select([set]);
    await r.panel.locator('[data-p3="docs-pick-draw"]').waitFor();
  },
  situations: shared(specs, { run: { title: null, history: 'With problems', due: [] }, closedDue: [] }),
  cannot: { 'stop-theme': NO_THEME, 'stop-check': 'it has no check before it draws', 'stop-between': 'one sheet has nothing after it to stop', 'stop-last': 'one sheet has nothing after it to stop', waits: NOT_SETS, unreadable: 'only a selected component offers it', 'not-ticked': 'there is no list to tick' },
};

/* ── Clean up's Remove ─────────────────────────────────────────────────────────────────────────────────────────── */
const remove: Press = {
  press: async (r) => { pressedAt = r.asked.length; await r.panel.locator('[data-p3="clean-prune-confirm"]').click(); },
  at: (r) => r.holdAfter((m) => m.type === 'version-saved'),
  wait: async (r) => { await r.until((m) => m.type === 'prune-result' && (m as any).preview !== true); await settled(r, pressedAt); },
};
let pressable = true;
const cleanReady = async (r: Row, tick: boolean): Promise<void> => {
  await openUpdates(r);
  await r.panel.locator('[data-p3="update-tab-clean"]').click();
  await r.panel.locator('[data-p3="clean-pick"]').first().waitFor();
  if (tick) await r.panel.locator('[data-p3="clean-pick"]').first().click();
  await r.page.waitForTimeout(500);
};
const cleaning: Flow = {
  name: 'Clean up › Remove',
  before: FOUR,
  edit: dim,
  ready: (r) => cleanReady(r, true),
  situations: {
    ...shared(remove, { run: { title: null, history: 'Done', due: ['divider', 'link', 'tag'] }, closedDue: ['divider', 'link', 'tag'] }),
    'not-ticked': {
      act: async (r) => { await r.panel.locator('[data-p3="clean-pick"]').first().click(); await r.page.waitForTimeout(500); pressable = !(await r.panel.locator('[data-p3="clean-prune-confirm"]').isDisabled()); },
      expect: { title: null, history: 'Done', due: ['divider', 'link', 'tag'], nothing: true, also: [['2: there is nothing to press', () => !pressable]] },
    },
  },
  cannot: { 'stop-theme': NO_THEME, 'stop-check': 'Remove offers no Stop', 'stop-between': 'Remove offers no Stop', 'stop-last': 'Remove offers no Stop', waits: NOT_SETS, unreadable: NOT_SETS },
};

await openWorld();
for (const f of [adding, drawing, sheet, cleaning]) await runFlow(f);

/* ── a slow panel (#7256) ──────────────────────────────────────────────────────────────────────────────────────── */
// The History row is the panel's to send, and here it arrives well after `CLOSE_MS`, with a person's edit before it. The
// two flows outside `update-run`.
if (!process.argv[2]) for (const [flow, press] of [[sheet, specs], [cleaning, remove]] as const) {
  const name = `${flow.name} › a slow panel`;
  console.log(`\n${name}`);
  const r = await row(flow.before);
  try {
    r.undo.edit(() => { flow.edit(r); });
    await flow.ready(r);
    const before = r.read();
    r.lag(2500);
    await press.press(r);
    await r.until((m) => /-result$/.test(m.type) && (m as any).preview !== true);
    await r.page.waitForTimeout(800);
    ok(!r.asked.slice(pressedAt).some((m) => m.type === 'history-keep'), `premise: ${name}: the History row is still on its way`);
    const ran = r.read();
    ok(bare(ran) !== bare(before), `premise: ${name}: the run wrote to the file`);
    const page = r.pages[0] as { name: string };
    r.undo.edit(() => { page.name = `${page.name}, by hand`; });
    await settled(r, pressedAt);
    ok(bare(r.undo.after(1)) === bare(ran), `${name} · #7256: one undo takes back the person's edit alone`);
    ok(bare(r.undo.after(2)) === bare(before), `${name} · #7256: the second takes back the whole run, with no step for the row`);
    // The panel's own History, read as `runFlow` reads it: a dialog that holds the result closed first, then the drawer.
    for (const way of ['draw-done', 'draw-cancel']) { const b = r.panel.locator(`[data-p3="${way}"]`); if (await b.isVisible()) { await b.click(); break; } }
    if (!(await r.panel.locator('#p3-upd-drawer').isVisible())) await r.panel.locator('[data-p3="update-file"]').click();
    ok(/\| (Done|With problems) \|/.test(await historyText(r)), `${name} · #7256: the panel lists the run while the file doesn't yet`);
  } catch (e) { ok(false, `${name}: ${String(e).slice(0, 300)}`); } finally { await r.done(); }
}
await closeWorld();
finish();
