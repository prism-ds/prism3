/**
 * THEME ALONE, AND ADDING, RENAMING AND REMOVING A BRAND, THROUGH EVERY SITUATION (#6786). Each is a change to the brand on
 * screen, written by Updates' Update file.
 *
 *   npx tsx apps/plugin/test-write-flows-brand.ts
 *
 * One row holds #6074's case: the word that says Theme is writing is in the file before the first variable changes.
 *
 * INDEPENDENCE (docs/34): each row's words and due sets are typed here. The four checks are `flow-table.ts`'s.
 */
import { BRAND, closeWorld, editBrandColor, finish, flatText, go, openUpdates, openWorld, runFlow, settled, shared, type Flow, type Press, type Row } from './flow-table';
import { dim, QUIET } from './flow-files';
import { COMING_KEY } from './src/file-moved';
import { NS } from './src/persist-figma';

/* eslint-disable @typescript-eslint/no-explicit-any */
const brandPage = async (r: Row): Promise<void> => {
  await r.panel.getByRole('button', { name: 'Theme', exact: true }).first().click();
  await r.panel.locator('[data-p3="tab-brand"]').click();
};
const press: Press = {
  press: async (r) => { await go(r).click(); },
  at: (r) => r.holdAfter((m) => m.type === 'run-progress' && m.run === 'apply-theme' && m.phase === 'work' && m.done === 1),
  wait: settled,
};
const NO_STOP = 'no Stop is offered on the last step, and Theme is the only one (#6714)';
const CANNOT: Flow['cannot'] = { 'stop-theme': NO_STOP, 'stop-check': 'there is no check before Theme writes', 'stop-between': 'Theme is one step', 'stop-last': NO_STOP, waits: 'it writes no component set', unreadable: 'it reads no component set', 'not-ticked': 'with Theme unticked there is nothing to press' };

/** The mark in the file at the first write of any variable's value, against what it held before the press. */
let atFirstWrite: string | null = null, before = '';
const watch = async (r: Row): Promise<void> => {
  atFirstWrite = null;
  before = r.figma.root.getSharedPluginData(NS, COMING_KEY);
  for (const v of await r.figma.variables.getLocalVariablesAsync()) {
    const set = v.setValueForMode.bind(v);
    v.setValueForMode = (mode: string, value: unknown) => { atFirstWrite ??= r.figma.root.getSharedPluginData(NS, COMING_KEY); set(mode, value); };
  }
};

const flow = (name: string, change: (r: Row) => Promise<void>, extra: Partial<Flow['situations']> = {}): Flow => {
  const situations = shared(press, {
    run: { title: /^Theme applied$/, history: 'Done', rows: { 'Variables and styles': 'Applied' }, due: [] }, closedDue: [],
    // Nothing failed: the file is a newer release's, and nothing was tried. The other flows call that a refusal.
    refused: { history: undefined, also: [['2: History calls it a refusal', (o) => /\| Refused \|/.test(o.history), '#7208'], ['2: and the drawer calls it no failure', (o) => !/Stopped at|\| Failed/.test(o.drawer), '#7208']] },
  });
  return { name, before: QUIET, edit: dim, ready: async (r) => { await change(r); await openUpdates(r); }, situations: { ...situations, ...extra }, cannot: CANNOT };
};

/** The names of the file's variable modes, read off the host. */
const modes = async (r: Row): Promise<string> => (await r.figma.variables.getLocalVariableCollectionsAsync()).flatMap((c: any) => c.modes.map((m: any) => m.name)).join();
/** The run row, which also holds the file's modes to what the change says. */
const becomes = (f: Flow, label: string, test: (names: string) => boolean): Flow => {
  const s = f.situations.run!, e = s.expect as Exclude<typeof s.expect, { cannot: string }>;
  s.expect = { ...e, also: [[label, async (o) => test(await modes(o.r))]] };
  return f;
};

const themeAlone = flow('Updates › Theme alone', (r) => editBrandColor(r));
const mark = shared(press, { run: { title: /^Theme applied$/, history: 'Done', due: [] }, closedDue: [] }).run!;
themeAlone.situations.run = {
  act: async (r) => { await watch(r); return mark.act(r); },
  expect: {
    title: /^Theme applied$/, history: 'Done', rows: { 'Variables and styles': 'Applied' }, due: [],
    also: [['#6074: the word that Theme is writing is in the file before the first variable changes', () => atFirstWrite !== null && atFirstWrite !== '' && atFirstWrite !== before]],
  },
};
/* Another window writes a brand of its own between the check and the press: the panel asks, and writes nothing over it. */
themeAlone.situations['window-before'] = {
  act: async (r) => {
    const other = await r.window();
    const a = await other.answer({ type: 'apply-theme', input: { ...BRAND, radiusScale: 1.4 } }, 'apply-result');
    if (!a.ok) throw new Error(`premise: the other window wrote no theme: ${a.headline} ${a.summary}`);
    await new Promise((q) => setTimeout(q, 600));
    const left = r.read();
    await press.press(r);
    await r.page.waitForTimeout(2000);
    asked = flatText(await r.panel.locator('body').innerText());
    await r.panel.locator('[role="dialog"], [role="alertdialog"]').last().getByRole('button', { name: 'Cancel', exact: true }).click();
    await r.page.waitForTimeout(1500);
    return [left];
  },
  expect: { title: /^Waiting for your answer$/, history: 'With problems', due: [], nothing: true, also: [['2: the panel says the file holds another brand, and asks', () => /Load the file.s brand/.test(asked) && /Replace it/.test(asked)]] },
};
let asked = '';
const adding = flow('Updates › add a brand', async (r) => { await brandPage(r); await r.panel.locator('[data-p3="file-brand-add"]').click(); });
const renaming = flow('Updates › rename a brand', async (r) => {
  await brandPage(r);
  const name = r.panel.locator('[data-p3="file-brand-name"]').first();
  await name.fill('Brand C');
  await name.press('Enter');
});
const removing = flow('Updates › remove a brand', async (r) => {
  await brandPage(r);
  await r.panel.locator('[data-p3="file-brand-remove"]').first().click();
  await r.panel.getByRole('button', { name: /^Remove/ }).last().click();
});

const rm = removing.situations.run!, said = rm.expect as Exclude<typeof rm.expect, { cannot: string }>;
rm.expect = { ...said, also: [['2: the check says what stops being written, before the press', (o) => /Stops writing Brand B\. Frames set to it change to Prism3\./.test(o.before)]] };
await openWorld();
for (const f of [
  themeAlone,
  becomes(adding, '1: the file has the new brand\'s modes', (n) => /brand-3/.test(n)),
  becomes(renaming, '1: the file\'s modes carry the new name', (n) => /brand-c/i.test(n) && !/brand-b/i.test(n)),
  removing,
]) await runFlow(f);
await closeWorld();
finish();
