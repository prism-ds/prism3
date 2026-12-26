/**
 * Usage panels wait until a new `_Doc-block` example shows the component it is set to (#4900).
 *
 *   npx tsx apps/plugin/test-specimen-shown.ts
 *
 * The host here is written from two runs on the owner's Mac. JOB 128: a new instance listed the Specimen property only some
 * turns after the template was built. JOB 133: it listed the property and took a value, and its `specimen` layer still
 * showed the template's Badge. `listed` and `follows` are the turn each starts working.
 *
 * Mutations this fails by name, in `src/doc-block.ts`: `specimenReady` true once the property is listed → `wait/a layer that
 * follows late…`, `wait/never…`; the probe set to the default → `wait/a layer that follows late…`; the probe left → `wait/…no
 * probe…`; `specimenShows` always true → `wait/…`, `read/…`.
 */
import { LISTED_TRIES, docBlockListed, specimenShows } from './src/doc-block';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}${detail ? ` (${detail})` : ''}`);
  else { failed++; console.error(`  ✗ ${label}${detail ? `\n      got: ${detail}` : ''}`); }
};

const file = (o: { listed: number; follows: number; template?: boolean }) => {
  let turn = 0, probes = 0;
  const component = (id: string, name: string): Any => ({ id, name, type: 'COMPONENT', children: [] });
  const badge = component('1:1', 'type=status'), tag = component('2:1', 'type=select');
  const block: Any = { ...component('3:1', 'Type=Specimen, Size=sm'), createInstance: () => {
    probes++;
    let value = badge.id, shown = badge;
    const layer = { name: 'specimen', type: 'INSTANCE', children: [], getMainComponentAsync: async () => shown };
    return {
      children: [{ name: 'stage', type: 'FRAME', children: [layer] }],
      get componentProperties() { return turn >= o.listed ? { 'Specimen#9:0': { type: 'INSTANCE_SWAP', value } } : {}; },
      setProperties: (p: Any) => { value = p['Specimen#9:0']; if (turn >= o.follows) shown = [badge, tag].find((c) => c.id === value); },
      remove: () => { probes--; },
    };
  } };
  const set = (name: string, children: Any[]): Any => ({ name, type: 'COMPONENT_SET', children });
  const sets = [set('badge', [badge]), set('tag', [tag]), ...(o.template === false ? [] : [set('_Doc-block', [block])])];
  return { api: { root: { findAllWithCriteria: () => sets } } as Any, block, tag, badge, wait: async () => { turn++; }, turns: () => turn, left: () => probes };
};

const main = async (): Promise<void> => {
  console.log('\nthe wait before the first panel');
  const run = async (o: Parameters<typeof file>[0]) => { const f = file(o); const ready = await docBlockListed(f.api, f.wait); return { ready, turns: f.turns(), left: f.left() }; };
  const now = await run({ listed: 0, follows: 0 });
  ok(now.ready && now.turns === 0, 'wait/a template that works at once: no wait', `${now.turns} turns`);
  const listed = await run({ listed: 3, follows: 0 });
  ok(listed.ready && listed.turns === 3, 'wait/a property listed late: until it is', `${listed.turns} turns`);
  const follows = await run({ listed: 1, follows: 5 });
  ok(follows.ready && follows.turns === 5, 'wait/a layer that follows late: until the example shows what it is set to, not only until the property is listed', `${follows.turns} turns`);
  const never = await run({ listed: 0, follows: Infinity });
  ok(!never.ready && never.turns === LISTED_TRIES, 'wait/never: it gives up and says so', `${never.turns} turns`);
  ok([now, listed, follows, never].every((r) => r.left === 0), 'wait/no probe is left in the file');
  ok((await run({ listed: Infinity, follows: Infinity, template: false })).ready, 'wait/no template: nothing to wait for');

  console.log('\nreading an example');
  for (const [name, f, want] of [['followed', file({ listed: 0, follows: 0 }), true], ['did not follow', file({ listed: 0, follows: Infinity }), false]] as const) {
    const i = f.block.createInstance();
    i.setProperties({ 'Specimen#9:0': f.tag.id });
    ok(await specimenShows(i, f.tag.id) === want && i.componentProperties['Specimen#9:0'].value === f.tag.id, `read/an example that ${name}, though its property holds the new value either way`);
  }
  ok(await specimenShows({ children: [] }, '2:1'), 'read/an example that cannot be read is not called wrong');

  if (failed) { console.error(`\n${failed} example check(s) failed`); process.exit(1); }
  console.log(`\nusage panel examples: all checks pass — ${executed} assertions executed`);
};
void main();
