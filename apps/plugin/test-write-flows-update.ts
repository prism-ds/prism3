/**
 * UPDATES' UPDATE FILE, THROUGH EVERY SITUATION (#6786), through the built plugin and the built panel (`flow-world.ts`).
 *
 *   npx tsx apps/plugin/test-write-flows-update.ts            # every row
 *   npx tsx apps/plugin/test-write-flows-update.ts closed     # one
 *
 * THE FILE: set up, Theme written, Tag, Divider, Link and Badge built, then Density changed, which leaves Tag, Divider and
 * Link due. The person hand-edits a Tag variant; the panel's brand color is then changed, so Theme is due too.
 *
 * INDEPENDENCE (docs/34): each row's words, rows and due sets are typed here. The four checks are `flow-table.ts`'s.
 */
import { atProgress, closeWorld, editBrandColor, finish, go, openUpdates, openWorld, rowWord, runFlow, settled, stop, untick, type Flow, type Observed, type Row } from './flow-table';
import { dim, FOUR, setNamed } from './flow-files';
import { BASELINE_KEY } from './src/member-baseline';
import { BUILT_BY_KEY } from './src/build-stamp';
import { writeRecord } from './src/file-record';
import { NS } from './src/persist-figma';

const press = async (r: Row): Promise<void> => { await go(r).click(); await settled(r); };
/** Holds the run where `when` says, does `then`, and lets it go on. */
const during = async (r: Row, when: Parameters<Row['holdAfter']>[0], then: () => Promise<unknown>): Promise<void> => {
  const h = r.holdAfter(when);
  await go(r).click();
  await h.reached;
  await then();
  h.release();
  await settled(r);
};
const DONE = /^File updated$/;
/** Stop, pressed, and gone from the panel to the plugin's side of the bridge: the click alone can return before it has. */
const pressStop = async (r: Row): Promise<void> => {
  await stop(r).click();
  for (const end = Date.now() + 10_000; !r.asked.some((m) => m.type === 'update-stop'); await new Promise((q) => setTimeout(q, 10))) if (Date.now() > end) throw new Error('premise: the panel never sent its Stop');
};
const ALL = { 'Variables and styles': 'Applied', Tag: 'Updated', Divider: 'Updated', Link: 'Updated' };
const THEME_ONLY = { 'Variables and styles': 'Applied', Tag: 'Not run', Divider: 'Not run', Link: 'Not run' };
const kept: readonly [string, (o: Observed) => boolean] = ['2: the edit is said to be kept', (o) => /your edit was kept/.test(o.drawer) && /Tag \| 1 edit kept/.test(o.drawer)];

const updates: Flow = {
  name: 'Updates › Update file',
  before: FOUR,
  edit: dim,
  ready: async (r) => { await editBrandColor(r); await openUpdates(r); },
  situations: {
    run: { act: press, expect: { title: DONE, history: 'Done', rows: ALL, due: [], also: [kept] } },
    'stop-theme': {
      act: (r) => during(r, atProgress('apply-theme', 'work', 1), () => stop(r).click()),
      expect: { title: /^Stopped after Theme$/, history: 'With problems', rows: THEME_ONLY, due: ['divider', 'link', 'tag'] },
    },
    'stop-check': {
      act: (r) => during(r, atProgress('update', 'check'), () => pressStop(r)),
      expect: { title: /^Stopped after the check$/, history: 'With problems', rows: THEME_ONLY, due: ['divider', 'link', 'tag'] },
    },
    'stop-between': {
      act: (r) => during(r, atProgress('update', 'work', 1), () => pressStop(r)),
      expect: { title: /^Stopped after Divider$/, history: 'With problems', rows: { Tag: 'Updated', Divider: 'Updated', Link: 'Not run' }, due: ['link'], also: [kept] },
    },
    'stop-last': {
      // Stop is pressed while the second set is written and reaches the plugin only once it has announced the last one, which it then leaves.
      act: (r) => {
        r.holdBack((m) => m.type === 'update-stop', atProgress('update', 'work', 2));
        return during(r, atProgress('update', 'work', 1), () => pressStop(r));
      },
      expect: {
        title: /^Stopped after Divider$/, history: 'With problems', rows: { Tag: 'Updated', Divider: 'Updated' }, due: ['link'],
        also: [kept, ['2: the set it announced and then left reads Not run', (o) => rowWord(o.drawer, 'Link') === 'Not run', '#7242']],
      },
    },
    closed: {
      // Figma ends the plugin when its panel closes: the held call is never let go.
      act: async (r) => { const h = r.holdAfter(atProgress('update', 'work', 1)); await go(r).click(); await h.reached; await r.close(); await new Promise((q) => setTimeout(q, 500)); },
      expect: { title: null, history: null, due: ['divider', 'link', 'tag'], also: [['3: the fresh panel offers them again, the edit still named', (o) => /Tag \| Hand-edited/.test(o.fresh)]] },
    },
    waits: {
      plant: (r) => setNamed(r, 'divider').children[0].setSharedPluginData(NS, BASELINE_KEY, ''),
      act: press,
      expect: {
        title: DONE, history: 'Done', rows: { Tag: 'Updated', Link: 'Updated', Divider: null }, due: [],
        also: [['2: the set that waits says so before the press', (o) => /Waits for you: Prism3 has no record of 1 variant/.test(o.before)],
          ['3: and after it', (o) => /Waits for you: Prism3 has no record of 1 variant/.test(o.fresh)]],
      },
    },
    unreadable: {
      plant: (r) => { Object.defineProperty(setNamed(r, 'link'), 'componentPropertyDefinitions', { configurable: true, get() { throw new Error('in get_componentPropertyDefinitions: Component set has existing errors'); } }); },
      act: press,
      expect: {
        title: DONE, history: 'Done', rows: { Tag: 'Updated', Divider: 'Updated', Link: null }, due: [],
        also: [['2: the set that can\'t be read is named before the press', (o) => /Link \| Figma can’t read its properties/.test(o.before)],
          ['3: and after it', (o) => /Link \| Figma can’t read its properties/.test(o.fresh)]],
      },
    },
    refused: {
      plant: (r) => { writeRecord(r.figma.root, BUILT_BY_KEY, JSON.stringify({ x: { engine: '9.9.9', rev: 999, at: Math.floor(Date.now() / 1000) + 3600 } })); },
      act: async (r) => { await r.page.waitForTimeout(500); },
      expect: {
        title: null, history: null, due: [], nothing: true,
        also: [['2: the panel says a newer release wrote the file', (o) => /A newer release of Prism3/.test(o.drawer) && /won't change it|won’t change it/.test(o.drawer)]],
      },
    },
    'not-ticked': {
      act: async (r) => { await untick(r, 'remove-due=divider'); await press(r); },
      expect: { title: DONE, history: 'Done', rows: { Tag: 'Updated', Link: 'Updated', Divider: null }, due: ['divider'], also: [kept] },
    },
    'window-before': {
      act: async (r) => {
        const before = r.read();
        const other = await r.window();
        const c = await other.answer({ type: 'update-check-request', defs: ['tag'] }, 'update-check');
        await other.answer({ type: 'update-sets', defs: ['tag'], previewHash: c.previewHash, handEdits: 'keep' }, 'component-update-result');
        await new Promise((q) => setTimeout(q, 600));
        const theirs = r.read();
        await press(r);
        return [theirs, before];
      },
      expect: {
        title: /^Stopped at the update$/, history: 'Failed', rows: THEME_ONLY, due: ['divider', 'link'],
        also: [['2: and says the file changed since the check', (o) => /the file changed since the check\. Run Update file again/.test(o.history)]],
      },
    },
    'window-during': {
      act: async (r) => {
        const other = await r.window();
        await during(r, atProgress('update', 'work', 1), async () => { const a = await other.answer({ type: 'build-components', def: 'spinner' }, 'component-result'); if (!a.ok) throw new Error(`premise: the other window built nothing: ${a.headline ?? a.message}`); });
        return 'all';
      },
      expect: { title: DONE, history: 'Done', rows: ALL, due: [], also: [kept, ['1: what the other window built is still there', (o) => o.r.read().includes('spinner/medium')]] },
    },
    'window-after': {
      act: async (r) => {
        const before = r.read();
        await press(r);
        const mine = r.read();
        const other = await r.window();
        await other.answer({ type: 'build-components', def: 'spinner' }, 'component-result');
        await new Promise((q) => setTimeout(q, 600));
        return [mine, before];
      },
      expect: { title: DONE, history: 'Done', rows: ALL, due: [], also: [kept] },
    },
  },
  cannot: {
  },
};

await openWorld();
await runFlow(updates);
await closeWorld();
finish();
