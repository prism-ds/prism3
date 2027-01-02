/**
 * Write-adapter test: the inbound half (#1840).
 *
 *   npx tsx apps/studio/test-write-adapter.ts
 *
 * (The outbound half, #1720's `cssVarAdapter`, went with the adapter in #2487 PR 6: nothing in the UI used it.)
 *
 * `toHostMessage`, the validator every `MainToUi` message crosses, driven with
 * literal messages and literal expected `HostMessage`s. Mutation that declares `restore-input-empty` `null`
 * in the adapter's `INBOUND` table fails `accepts restore-input-empty` BY NAME.
 */
import { toHostMessage } from './src/write-adapter';
import type { DocsEdited, DocsRow } from '../plugin/src/messages';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

// ─── Inbound validation (#1840) ─────────────────────────────────────────────────────────────────────────
// `toHostMessage` is the boundary every `MainToUi` message crosses before the UI sees it. Its accepted
// kinds are keyed by the `MainToUi` union at compile time (a new kind fails typecheck until handled); what
// this checks is the runtime half: each accepted kind still produces the UI's `HostMessage`, and each kind
// that is not the shared UI's, or not a kind at all, is still dropped. Every expected value is a literal.
console.log('\ninbound validation (#1840)');
const wire = (pluginMessage: unknown): unknown => ({ pluginMessage });
const same = (got: unknown, want: unknown): boolean => JSON.stringify(got) === JSON.stringify(want);
const accepts = (label: string, msg: unknown, want: unknown): void => {
  const got = toHostMessage(wire(msg));
  ok(same(got, want), `accepts ${label}` + (same(got, want) ? '' : ` — got ${JSON.stringify(got)}`));
};
const drops = (label: string, data: unknown): void => {
  const got = toHostMessage(data);
  ok(got === null, `drops ${label}` + (got === null ? '' : ` — got ${JSON.stringify(got)}`));
};

accepts('apply-result', { type: 'apply-result', ok: true, headline: '✓ 12 written', summary: 'counts' },
  { kind: 'apply-result', ok: true, headline: '✓ 12 written', summary: 'counts' , lines: null, collisions: null, chosen: null, brandMoved: null });
accepts('apply-result without a headline (older host)', { type: 'apply-result', ok: false, summary: 'x' },
  { kind: 'apply-result', ok: false, headline: '✗ apply failed', summary: 'x' , lines: null, collisions: null, chosen: null, brandMoved: null });
// `completed` (UI redesign S8.2, owner decision C1): carried as the host sends it, and never inferred from `ok`: a
// post without it (a contract break, since `messages.ts` requires it) reads as a build that did not finish.
accepts('component-result', { type: 'component-result', ok: true, completed: true, headline: '✓ 48 built', summary: 's' },
  { kind: 'component-result', ok: true, headline: '✓ 48 built', summary: 's', completed: true , lines: null, causes: null });
accepts('component-result without completed is not read off ok', { type: 'component-result', ok: true, headline: '✓ 48 built', summary: 's' },
  { kind: 'component-result', ok: true, headline: '✓ 48 built', summary: 's', completed: false , lines: null, causes: null });
accepts('component-result without a headline', { type: 'component-result', ok: true, completed: true, summary: 's' },
  { kind: 'component-result', ok: true, headline: '✓ built', summary: 's', completed: true , lines: null, causes: null });
accepts('component-result that completed with misses', { type: 'component-result', ok: false, completed: true, headline: '⚠ 48, 2 missed', summary: 's' },
  { kind: 'component-result', ok: false, headline: '⚠ 48, 2 missed', summary: 's', completed: true , lines: null, causes: null });
// #2265: the update check's verdict, its own kind, so it can never be read as a build's.
accepts('component-update-result', { type: 'component-update-result', ok: true, headline: 'Would change 1 of 26', summary: 's', lines: ['a: 1 to update.', 'b: up to date.'] },
  { kind: 'component-update-result', ok: true, headline: 'Would change 1 of 26', summary: 's', lines: ['a: 1 to update.', 'b: up to date.'], publish: null, causes: null, completed: false });
// #5866: carried only when the host says it.
accepts('#5866 component-update-result that left something to look at', { type: 'component-update-result', ok: true, headline: '✓ updated 3 in place', summary: 's', look: true },
  { kind: 'component-update-result', ok: true, headline: '✓ updated 3 in place', summary: 's', lines: null, publish: null, causes: null, completed: false, look: true });
accepts('component-update-result without a headline', { type: 'component-update-result', ok: false, summary: 's' },
  { kind: 'component-update-result', ok: false, headline: '✗ check failed', summary: 's', lines: null, publish: null, causes: null, completed: false });
// #2858: an Update's publish description is carried; anything but a non-empty string is dropped.
accepts('component-update-result with a publish description', { type: 'component-update-result', ok: true, headline: '✓ updated 3 in place', summary: 's', lines: ['a'], publish: 'Prism3 updated tag. Engine 0.237.0.' },
  { kind: 'component-update-result', ok: true, headline: '✓ updated 3 in place', summary: 's', lines: ['a'], publish: 'Prism3 updated tag. Engine 0.237.0.', causes: null, completed: false });
accepts('component-update-result with a malformed publish description', { type: 'component-update-result', ok: true, headline: 'h', summary: 's', publish: 42 },
  { kind: 'component-update-result', ok: true, headline: 'h', summary: 's', lines: null, publish: null, causes: null, completed: false });
// #3711 (Q-UF3 A): an applied update that went through every set says so; anything but `true` reads false.
accepts('component-update-result that completed with sets to check', { type: 'component-update-result', ok: false, completed: true, headline: '⚠ Updated 47 sets · 2 to check', summary: 's', lines: ['s'] },
  { kind: 'component-update-result', ok: false, headline: '⚠ Updated 47 sets · 2 to check', summary: 's', lines: ['s'], publish: null, causes: null, completed: true });
// #4067: the applied update's count of sets written to, the run line's number; a value that is not a count is dropped.
accepts('component-update-result with its sets count', { type: 'component-update-result', ok: false, completed: true, headline: '⚠ Updated 37 sets · 1 to check', summary: 's', lines: ['s'], sets: 37 },
  { kind: 'component-update-result', ok: false, headline: '⚠ Updated 37 sets · 1 to check', summary: 's', lines: ['s'], publish: null, causes: null, completed: true, sets: 37 });
accepts('#6883 component-update-result that set a canvas color', { type: 'component-update-result', ok: true, headline: 'h', summary: 's', canvas: 38 },
  { kind: 'component-update-result', ok: true, headline: 'h', summary: 's', lines: null, publish: null, causes: null, completed: false, canvas: 38 });
accepts('component-update-result with a malformed sets count', { type: 'component-update-result', ok: true, headline: 'h', summary: 's', sets: '37' },
  { kind: 'component-update-result', ok: true, headline: 'h', summary: 's', lines: null, publish: null, causes: null, completed: false });
accepts('component-update-result with a malformed completed', { type: 'component-update-result', ok: false, completed: 'yes', headline: '✗ x', summary: 's' },
  { kind: 'component-update-result', ok: false, headline: '✗ x', summary: 's', lines: null, publish: null, causes: null, completed: false });
accepts('component-result that stopped before the set', { type: 'component-result', ok: false, completed: false, headline: '✗ unknown def', summary: 's' },
  { kind: 'component-result', ok: false, headline: '✗ unknown def', summary: 's', completed: false , lines: null, causes: null });
accepts('component-result with a malformed completed', { type: 'component-result', ok: false, completed: 'yes', headline: '✗ x', summary: 's' },
  { kind: 'component-result', ok: false, headline: '✗ x', summary: 's', completed: false , lines: null, causes: null });
accepts('file-setup-result', { type: 'file-setup-result', ok: true, headline: '✓ 9 pages', summary: 'p' },
  { kind: 'file-setup-result', ok: true, headline: '✓ 9 pages', summary: 'p' });
// #6016 (mutation: `completed` dropped from the adapter's `file-setup-result` → this arm): partly refused, and run to its end.
accepts('#6016 file-setup-result that completed with a part refused', { type: 'file-setup-result', ok: false, completed: true, headline: '⚠ file partly set up', summary: 'p' },
  { kind: 'file-setup-result', ok: false, headline: '⚠ file partly set up', summary: 'p', completed: true });
accepts('file-setup-result without a headline', { type: 'file-setup-result', ok: false, summary: 'p' },
  { kind: 'file-setup-result', ok: false, headline: '✗ setup failed', summary: 'p' });
accepts('style-guide-result', { type: 'style-guide-result', ok: true, headline: '✓ 4 tables', summary: 't' },
  { kind: 'style-guide-result', ok: true, headline: '✓ 4 tables', summary: 't' , lines: null, retired: [] });
// #2177: a verdict's items, one line each in the Activity drawer. Every entry a string, or the list is dropped whole and
// the drawer shows the summary as its one line.
accepts('apply-result with its lines', { type: 'apply-result', ok: true, headline: '✓ applied', summary: 'a, b', lines: ['a', 'b'] },
  { kind: 'apply-result', ok: true, headline: '✓ applied', summary: 'a, b', lines: ['a', 'b'], collisions: null, chosen: null, brandMoved: null });
// #3326: a verdict's causes, each field checked; a list with one malformed entry is dropped whole, and an empty list kept.
const CAUSE = { kind: 'warn', subject: 'badge', what: 'built with problems', reasons: ['No usage sheets drawn.'] };
accepts('component-result with its causes', { type: 'component-result', ok: false, completed: true, headline: '⚠ built', summary: 's', lines: ['s'], causes: [CAUSE, { kind: 'bad', subject: null, what: 'check failed', reasons: [], todo: 'Run it again.' }] },
  { kind: 'component-result', ok: false, headline: '⚠ built', summary: 's', completed: true, lines: ['s'], causes: [CAUSE, { kind: 'bad', subject: null, what: 'check failed', reasons: [], todo: 'Run it again.' }] });
// Every optional field, when a string, is carried through as sent.
accepts('component-result with a cause holding every field', { type: 'component-result', ok: false, completed: true, headline: '⚠ built', summary: 's', lines: ['s'], causes: [{ ...CAUSE, step: 'Build', why: 'w', stays: 'The set stays as it was.', todo: 't' }] },
  { kind: 'component-result', ok: false, headline: '⚠ built', summary: 's', completed: true, lines: ['s'], causes: [{ ...CAUSE, step: 'Build', why: 'w', stays: 'The set stays as it was.', todo: 't' }] });
accepts('component-update-result with no causes found', { type: 'component-update-result', ok: true, headline: '✓ updated 3 in place', summary: 's', lines: ['s'], causes: [] },
  { kind: 'component-update-result', ok: true, headline: '✓ updated 3 in place', summary: 's', lines: ['s'], publish: null, causes: [], completed: false });
// #3326 PR 2 (Q3390.3 A): `note` is a cause kind, carried through on any verdict, a clean one included.
accepts('component-update-result with a note', { type: 'component-update-result', ok: true, headline: '✓ updated 4 in place', summary: 's', lines: ['s'], causes: [{ ...CAUSE, kind: 'note', subject: null }] },
  { kind: 'component-update-result', ok: true, headline: '✓ updated 4 in place', summary: 's', lines: ['s'], publish: null, causes: [{ ...CAUSE, kind: 'note', subject: null }], completed: false });
for (const [label, bad] of [['an unknown kind', { ...CAUSE, kind: 'info' }], ['a numeric subject', { ...CAUSE, subject: 3 }], ['a reason not a string', { ...CAUSE, reasons: ['a', 2] }], ['no what', { ...CAUSE, what: undefined }], ['a todo not a string', { ...CAUSE, todo: 1 }],
  // #3326 PR 1 review N3: each optional field is checked, so `causesOf` losing any one of them fails its arm by name.
  ['a step not a string', { ...CAUSE, step: 1 }], ['a why not a string', { ...CAUSE, why: 1 }], ['a stays not a string', { ...CAUSE, stays: 1 }]] as const) {
  accepts(`component-result whose causes hold ${label}`, { type: 'component-result', ok: false, completed: true, headline: '⚠ built', summary: 's', lines: ['s'], causes: [CAUSE, bad] },
    { kind: 'component-result', ok: false, headline: '⚠ built', summary: 's', completed: true, lines: ['s'], causes: null });
}
accepts('component-result with its lines', { type: 'component-result', ok: true, completed: true, headline: '✓ built', summary: 's. t', lines: ['s', 't'] },
  { kind: 'component-result', ok: true, headline: '✓ built', summary: 's. t', completed: true, lines: ['s', 't'], causes: null });
// #3359: the sets a build made first, as ids, carried to the panel's run; a malformed list is dropped whole.
accepts('component-result with the sets it built first', { type: 'component-result', ok: true, completed: true, headline: '✓ built', summary: 's', alsoBuilt: ['tag', 'divider'] },
  { kind: 'component-result', ok: true, headline: '✓ built', summary: 's', completed: true, lines: null, causes: null, alsoBuilt: ['tag', 'divider'] });
accepts('component-result whose sets built first hold a number', { type: 'component-result', ok: true, completed: true, headline: '✓ built', summary: 's', alsoBuilt: ['tag', 3] },
  { kind: 'component-result', ok: true, headline: '✓ built', summary: 's', completed: true, lines: null, causes: null });
accepts('style-guide-result with its lines', { type: 'style-guide-result', ok: true, headline: '✓ 4 tables', summary: 't. u', lines: ['t', 'u'] },
  { kind: 'style-guide-result', ok: true, headline: '✓ 4 tables', summary: 't. u', lines: ['t', 'u'], retired: [] });
accepts('apply-result with a malformed lines leaves them off', { type: 'apply-result', ok: true, headline: '✓ applied', summary: 'a, b', lines: ['a', 2] },
  { kind: 'apply-result', ok: true, headline: '✓ applied', summary: 'a, b', lines: null, collisions: null, chosen: null, brandMoved: null });
accepts('style-guide-result without a headline', { type: 'style-guide-result', ok: true, summary: 't' },
  { kind: 'style-guide-result', ok: true, headline: '✓ style guide written', summary: 't' , lines: null, retired: [] });
// #3189: an agent's Capture baseline and Adopt readings reach the strip; an unknown run is dropped.
accepts('run-progress from Capture baseline', { type: 'run-progress', run: 'capture', phase: 'work', item: 'button', done: 2, total: 60 },
  { kind: 'run-progress', run: 'capture', phase: 'work', item: 'button', done: 2, total: 60, throttled: false });
accepts('run-progress from Adopt', { type: 'run-progress', run: 'adopt', phase: 'check', item: null, done: 0, total: 60 },
  { kind: 'run-progress', run: 'adopt', phase: 'check', item: null, done: 0, total: 60, throttled: false });
drops('run-progress from an unknown run', wire({ type: 'run-progress', run: 'paint', phase: 'work', item: null, done: 0, total: 1 }));
accepts('component-progress', { type: 'component-progress', phase: 'wire', done: 3.7, total: 10, chunkMs: 41 },
  { kind: 'component-progress', phase: 'wire', done: 3, total: 10, chunkMs: 41, throttled: false });
accepts('style-guide-progress', { type: 'style-guide-progress', done: 6.4, total: 22, tableMs: 900 },
  { kind: 'style-guide-progress', done: 6, total: 22, throttled: false });
// #4476: `throttled` is carried only as the host's literal `true`; anything else is not throttled. Mutation: the adapter
// dropping the field (or coercing it) → these three `throttled` arms fail by name.
accepts('component-progress, throttled', { type: 'component-progress', phase: 'build', done: 3, total: 10, chunkMs: 41, throttled: true },
  { kind: 'component-progress', phase: 'build', done: 3, total: 10, chunkMs: 41, throttled: true });
accepts('style-guide-progress, throttled', { type: 'style-guide-progress', done: 28, total: 45, tableMs: 900, throttled: true },
  { kind: 'style-guide-progress', done: 28, total: 45, throttled: true });
accepts('run-progress, throttled', { type: 'run-progress', run: 'update', phase: 'work', item: 'button', done: 2, total: 9, throttled: true },
  { kind: 'run-progress', run: 'update', phase: 'work', item: 'button', done: 2, total: 9, throttled: true });
accepts('style-guide-progress, throttled as a word, not throttled', { type: 'style-guide-progress', done: 1, total: 2, tableMs: 1, throttled: 'yes' },
  { kind: 'style-guide-progress', done: 1, total: 2, throttled: false });
accepts('agent-progress (a style guide\'s table reading)', { type: 'agent-progress', id: 'a1', progress: { at: 't', phase: 'table', done: 6, total: 22, chunkMs: 900 } },
  { kind: 'agent-progress', id: 'a1', phase: 'table', done: 6, total: 22 });
accepts('prune-result (preview)', { type: 'prune-result', ok: true, applied: false, count: 5, summary: 'r' },
  { kind: 'prune-result', ok: true, applied: false, count: 5, summary: 'r' });
accepts('prune-result (preview, with the hash its delete echoes, #3697 R6)', { type: 'prune-result', ok: true, applied: false, count: 5, summary: 'r', previewHash: 'abcdef01' },
  { kind: 'prune-result', ok: true, applied: false, count: 5, summary: 'r', previewHash: 'abcdef01' });
accepts('prune-result (agent preview, pillOnly)', { type: 'prune-result', ok: true, applied: false, count: 2, summary: 'r', pillOnly: true },
  { kind: 'prune-result', ok: true, applied: false, count: 2, summary: 'r', pillOnly: true });
accepts('seed-info', { type: 'seed-info', ok: false, present: true, summary: 'ours', failed: 2 },
  { kind: 'seed-info', ok: false, summary: 'ours', present: true, failed: 2 });
accepts('seed-info without present or failed (older host)', { type: 'seed-info', ok: true, summary: 'ours' },
  { kind: 'seed-info', ok: true, summary: 'ours', present: false, failed: 0 });
accepts('seed-info with a malformed failed count', { type: 'seed-info', ok: false, present: true, summary: 'ours', failed: '2' },
  { kind: 'seed-info', ok: false, summary: 'ours', present: true, failed: 0 });
accepts('restore-input', { type: 'restore-input', input: { name: 'b' } },
  { kind: 'restore-input', input: { name: 'b' } });
accepts('restore-input-empty', { type: 'restore-input-empty' }, { kind: 'restore-input-empty' });
// #2879: the file check's two messages. The library answer is validated at the boundary: counts are whole and not
// negative, versions are semvers, a blank name is no name, and one that states no evidence is dropped.
accepts('restore-input-reading', { type: 'restore-input-reading' }, { kind: 'restore-input-reading' });
accepts('restore-input-library', { type: 'restore-input-library', library: { name: ' Product Library ', versions: ['0.231.0', 'x', 7, '0.237.0'], instances: 12, bindings: 3.5, styles: 2 } },
  { kind: 'restore-input-library', library: { name: 'Product Library', versions: ['0.231.0', '0.237.0'], instances: 12, bindings: 0, styles: 2 } });
accepts('restore-input-library with no name', { type: 'restore-input-library', library: { name: '  ', versions: [], instances: 0, bindings: 4 } },
  { kind: 'restore-input-library', library: { name: null, versions: [], instances: 0, bindings: 4, styles: 0 } });
accepts('restore-input-library with styles alone', { type: 'restore-input-library', library: { name: null, versions: [], instances: 0, bindings: 0, styles: 1 } },
  { kind: 'restore-input-library', library: { name: null, versions: [], instances: 0, bindings: 0, styles: 1 } });
accepts('restore-input-library with no evidence, as restore-input-empty (the start window, never a hanging "Reading this file")',
  { type: 'restore-input-library', library: { name: 'Product Library', versions: ['0.237.0'], instances: 0, bindings: -2 } }, { kind: 'restore-input-empty' });
accepts('restore-input-library with no library, as restore-input-empty', { type: 'restore-input-library' }, { kind: 'restore-input-empty' });
accepts('restore-input-error', { type: 'restore-input-error', message: 'old shape' },
  { kind: 'restore-input-error', message: 'old shape' });
// #4808: Reset's read of the file's brand. A brand passes through for the panel to validate; none, or a value that is not
// an object, is no brand; a read the host could not make carries its reason.
accepts('saved-input', { type: 'saved-input', input: { name: 'b' } }, { kind: 'saved-input', input: { name: 'b' }, error: null });
accepts('saved-input with no brand', { type: 'saved-input', input: null }, { kind: 'saved-input', input: null, error: null });
accepts('saved-input with a brand that is not an object, and the host\'s reason', { type: 'saved-input', input: 'x', error: 'old shape' },
  { kind: 'saved-input', input: null, error: 'old shape' });
accepts('font-list, with a non-string family dropped together with its count', { type: 'font-list', families: ['Inter', 7, 'Roboto'], styles: [9, 3, 36] },
  { kind: 'font-list', families: ['Inter', 'Roboto'], styles: [9, 36] });
// #3138: the style names, zipped with the families, so a dropped family takes its names with it.
accepts('font-list with style names, a non-string family dropped together with its names', { type: 'font-list', families: ['Instrument Serif', 7, 'Inter'], styles: [2, 1, 18], styleNames: [['Regular', 'Italic'], ['X'], ['Regular', 5, 'Bold']] },
  { kind: 'font-list', families: ['Instrument Serif', 'Inter'], styles: [2, 18], styleNames: [['Regular', 'Italic'], ['Regular', 'Bold']] });
accepts('font-list without styles (older host)', { type: 'font-list', families: ['Inter'] },
  { kind: 'font-list', families: ['Inter'], styles: [0] });

accepts('agent-link-state, the part Start reads (#6310)', { type: 'agent-link-state', state: { on: true, since: 'T', check: '4827', heard: { at: 'T', cmd: 'status', read: true }, build: 'x' } },
  { kind: 'agent-link-state', state: { on: true, standby: false, since: 'T', check: '4827', heard: { at: 'T', cmd: 'status', read: true } } });
accepts('agent-link-state on standby with no bridge (#4539)', { type: 'agent-link-state', state: { on: true, standby: true, transports: { mailbox: false, bridge: false }, since: 'T', check: '4827', heard: null } },
  { kind: 'agent-link-state', state: { on: true, standby: true, since: 'T', check: '4827', heard: null } });
drops('agent-link-state with no switch', wire({ type: 'agent-link-state', state: {} }));
drops('agent-result', wire({ type: 'agent-result', result: { id: 'a' } }));
// UI redesign S11: the agent's runs, which the Activity drawer shows.
accepts('agent-started', { type: 'agent-started', id: 'a1', cmd: 'apply-theme' }, { kind: 'agent-started', id: 'a1', cmd: 'apply-theme' });
accepts('agent-started naming its set (#2087)', { type: 'agent-started', id: 'b1', cmd: 'build-components', def: 'tag' }, { kind: 'agent-started', id: 'b1', cmd: 'build-components', def: 'tag' });
accepts('agent-started with an unusable set id, the id dropped (#2087)', { type: 'agent-started', id: 'b1', cmd: 'build-components', def: 7 }, { kind: 'agent-started', id: 'b1', cmd: 'build-components' });
accepts('agent-finished', { type: 'agent-finished', id: 'a1', cmd: 'apply-theme' }, { kind: 'agent-finished', id: 'a1' });
accepts('agent-progress', { type: 'agent-progress', id: 'b1', progress: { phase: 'build', done: 24.6, total: 648, chunkMs: 40 } },
  { kind: 'agent-progress', id: 'b1', phase: 'build', done: 24, total: 648 });
accepts('agent-progress (#5823: an update\'s sets, with the set it is on)', { type: 'agent-progress', id: 'u1', progress: { at: 't', phase: 'update', done: 1, total: 4, chunkMs: 0 }, item: 'button' },
  { kind: 'agent-progress', id: 'u1', phase: 'update', done: 1, total: 4, item: 'button' });
accepts('agent-progress (#5823: Apply Theme\'s stages)', { type: 'agent-progress', id: 't1', progress: { at: 't', phase: 'apply-theme', done: 0, total: 7, chunkMs: 0 } },
  { kind: 'agent-progress', id: 't1', phase: 'apply-theme', done: 0, total: 7 });
drops('agent-progress with no reading', wire({ type: 'agent-progress', id: 'a', progress: {} }));
drops('agent-started with no id', wire({ type: 'agent-started', cmd: 'apply-theme' }));
drops('agent-log', wire({ type: 'agent-log', id: 'a', line: 'x' }));
// #1957: a second write of a running operation, declined by the main thread.
accepts('refused', { type: 'refused', code: 'busy', cmd: 'apply-theme', agent: false, message: 'Update file is already running. Try again when it finishes.' },
  { kind: 'refused', code: 'busy', cmd: 'apply-theme', agent: false, message: 'Update file is already running. Try again when it finishes.' });
accepts('refused, naming the write that holds the file (#3697 R7)', { type: 'refused', code: 'busy', cmd: 'build-components', agent: true, message: 'm', held: 'apply-theme' },
  { kind: 'refused', code: 'busy', cmd: 'build-components', agent: true, message: 'm', held: 'apply-theme' });
drops('refused with another code', wire({ type: 'refused', code: 'nope', cmd: 'apply-theme', agent: false, message: 'm' }));
drops('refused with no message', wire({ type: 'refused', code: 'busy', cmd: 'apply-theme', agent: false }));
drops('refused with no caller', wire({ type: 'refused', code: 'busy', cmd: 'apply-theme', message: 'm' }));
drops('an unknown type', wire({ type: 'apply-results', ok: true, summary: 's' }));
drops('an inherited key as type (toString)', wire({ type: 'toString' }));
drops('a message with no type', wire({ ok: true, summary: 's' }));
drops('a non-object pluginMessage', wire('apply-result'));
drops('an event with no pluginMessage', { type: 'apply-result' });
drops('null data', null);
drops('restore-input with no input', wire({ type: 'restore-input' }));
drops('font-list with no families array', wire({ type: 'font-list', families: 'Inter' }));
drops('component-progress with total 0', wire({ type: 'component-progress', phase: 'build', done: 0, total: 0, chunkMs: 1 }));
drops('component-progress with an unknown phase', wire({ type: 'component-progress', phase: 'paint', done: 1, total: 2, chunkMs: 1 }));
drops('style-guide-progress with total 0', wire({ type: 'style-guide-progress', done: 0, total: 0, tableMs: 0 }));
drops('style-guide-progress past its total', wire({ type: 'style-guide-progress', done: 23, total: 22, tableMs: 0 }));
drops('prune-result with a negative count', wire({ type: 'prune-result', ok: true, applied: false, count: -1, summary: 'r' }));

// ─── UI redesign S11.2: the Build style guides page ─────────────────────────────────────────────────────
console.log('\nthe Build style guides page (S11.2)');
const CATALOG = {
  setUp: true,
  collections: [
    { id: 'C:1', name: 'color', modes: ['light', 'dark'], items: [{ name: 'color/text/primary', table: 0, value: '#111111' }, { name: 'color/opacity/50', table: -1, value: '50' }] },
    { id: 'text-styles', name: 'Text styles', modes: [], textStyles: true, items: [{ name: 'body/md', table: 1, value: '' }] },
    { id: 'effect-styles', name: 'Effect styles', modes: [], effectStyles: true, items: [{ name: 'shadow/sm', table: 2, value: '' }] },
    { id: 'gradient-styles', name: 'Gradient styles', modes: [], gradientStyles: true, items: [{ name: 'gradient/brand', table: 3, value: '' }] },
    { id: 'grid-styles', name: 'Grid styles', modes: [], gridStyles: true, items: [{ name: 'grid/desktop', table: 4, value: '' }] },
    { id: 'animation-styles', name: 'Animation styles', modes: [], animationStyles: true, items: [{ name: 'Toast/enter', table: 5, value: '' }, { name: 'Toast/exit', table: 5, value: '' }] },
  ],
  tables: [{ key: 'color|C:1|color/text', title: 'Text', kind: 'color', page: 'Semantic tokens', rows: 1 }, { key: 'typography|text-styles|body', title: 'Text styles', kind: 'text', page: 'Semantic tokens', rows: 1 },
    { key: 'shadow|effect-styles|', title: 'Effect styles', kind: 'effect', page: 'Semantic tokens', rows: 1 }, { key: 'gradient|gradient-styles|', title: 'Gradient styles', kind: 'gradient', page: 'Semantic tokens', rows: 1 },
    { key: 'grid|grid-styles|', title: 'Grid styles', kind: 'grid', page: 'Semantic tokens', rows: 1 }, { key: 'animation|animation-styles|', title: 'Animation styles', kind: 'animation', page: 'Semantic tokens', rows: 2 }],
  notes: ['Not drawn until a later phase: 1 opacity variable'],
};
accepts('style-guide-catalog', { type: 'style-guide-catalog', catalog: CATALOG }, { kind: 'style-guide-catalog', catalog: CATALOG, error: null });
// #4815: the grid and animation flags survive the adapter. (mutation: the flag dropped from the validator → by name)
{
  const got = toHostMessage(wire({ type: 'style-guide-catalog', catalog: CATALOG }));
  const flags = got && got.kind === 'style-guide-catalog' ? got.catalog.collections.slice(-2).map((c) => [c.gridStyles === true, c.animationStyles === true]) : null;
  ok(same(flags, [[true, false], [false, true]]), `#4815 style-guide-catalog: the grid and animation flags survive the adapter (${JSON.stringify(flags)})`);
}
// #4882: the sheet a table is on reaches the page, which counts sheets; one that isn't a name is dropped.
accepts('style-guide-catalog: a table\'s sheet', { type: 'style-guide-catalog', catalog: { setUp: true, collections: [], notes: [], tables: [{ ...CATALOG.tables[0], group: 'semantic-colors' }, { ...CATALOG.tables[1], group: 7 }] } },
  { kind: 'style-guide-catalog', catalog: { setUp: true, collections: [], tables: [{ ...CATALOG.tables[0], group: 'semantic-colors' }, CATALOG.tables[1]], notes: [] }, error: null });
// #4882: what each Docs output is in the file, checked row by row. (mutations: a row that isn't one let through → `docs-state: a row
// missing`; an unknown reason let through → `docs-state: each row`)
{
  const row = { choice: 'all', drawn: ['a'], toDraw: [], stale: [{ id: 'b', why: ['values'] }] };
  accepts('docs-state: each row', { type: 'docs-state', seq: 3, state: { guides: { ...row, drawn: ['a', 7], stale: [{ id: 'b', why: ['values', 'made-up'] }, { why: [] }] }, usage: { ...row, unknown: ['c'], off: ['d'], failed: [{ id: 'e', reason: 'why' }, { reason: 'whole' }, { id: 'f' }] },
    specs: { ...row, edited: [{ layer: '1:2', name: 'Badge', id: 'badge', aside: true }, { name: 'no layer' }] }, cover: { ...row, choice: 'some' } } },
  { kind: 'docs-state', seq: 3, state: { guides: row, usage: { ...row, unknown: ['c'], off: ['d'], failed: [{ id: 'e', reason: 'why' }, { reason: 'whole' }] },
    specs: { ...row, edited: [{ layer: '1:2', name: 'Badge', id: 'badge', aside: true }] }, cover: { drawn: ['a'], toDraw: [], stale: [{ id: 'b', why: ['values'] }] } }, busy: false, error: null });
  // #6877: every field a row can hold comes through. `Required` makes a new field fail to compile until it is here.
  const whole: Required<DocsRow> = { choice: 'none', drawn: ['cover'], toDraw: ['t'], stale: [{ id: 's', why: ['look'] }], unknown: ['u'], off: ['o'], waits: ['w'],
    failed: [{ id: 'f', reason: 'r' }], edited: [{ layer: '1:2', name: 'n', id: 'e', aside: true, unsure: true, written: true, elsewhere: true } as Required<DocsEdited>], stays: true };
  accepts('docs-state: every field of a row, the cover that Clean up leaves too (#6877)', { type: 'docs-state', seq: 6, state: { guides: row, usage: row, specs: row, cover: whole } },
    { kind: 'docs-state', seq: 6, state: { guides: row, usage: row, specs: row, cover: whole }, busy: false, error: null });
  accepts('docs-state: a row missing', { type: 'docs-state', seq: 4, state: { guides: row, usage: row, specs: row } }, { kind: 'docs-state', seq: 4, state: null, busy: false, error: null });
  const edit = { id: '', member: '', variant: 'color/text', fields: [{ what: 'dark', yours: '#112233', prism3: 'core/palette/neutral/900', yoursColor: '#112233' }] };
  accepts('theme-edits: one edit, with no set\'s variant to stop listing', { type: 'theme-edits', list: [edit], print: 'a1', unsure: true, styles: 1, contrast: 'Low.' }, { kind: 'theme-edits', edits: { list: [{ id: '', variant: 'color/text', fields: edit.fields }], print: 'a1', unsure: true, styles: 1, contrast: 'Low.' } });
  accepts('theme-edits: none found is not the same as can\'t tell', { type: 'theme-edits', list: [] }, { kind: 'theme-edits', edits: { list: [], print: '', styles: 0, contrast: '' } });
  accepts('theme-edits: can\'t tell', { type: 'theme-edits', list: null }, { kind: 'theme-edits', edits: null });
  accepts('layers-gone: ids alone', { type: 'layers-gone', ids: ['1:2', 7] }, { kind: 'layers-gone', ids: ['1:2'] });
  accepts('docs-state: a held file', { type: 'docs-state', seq: 5, state: null, busy: true }, { kind: 'docs-state', seq: 5, state: null, busy: true, error: null });
}
accepts('style-guide-catalog with the host\'s error', { type: 'style-guide-catalog', catalog: { setUp: false, collections: [], tables: [], notes: [] }, error: 'no read' },
  { kind: 'style-guide-catalog', catalog: { setUp: false, collections: [], tables: [], notes: [] }, error: 'no read' });
// An item that names a table the host did not list reads as one no phase draws, so the page cannot offer it.
accepts('style-guide-catalog: an item pointing past the tables reads as not drawn', { type: 'style-guide-catalog', catalog: { setUp: 'yes', collections: [{ id: 'C:1', name: 'c', modes: ['m', 3], items: [{ name: 'c/a', table: 7, value: '#000000' }, { name: 5 }] }], tables: [], notes: [] } },
  { kind: 'style-guide-catalog', catalog: { setUp: false, collections: [{ id: 'C:1', name: 'c', modes: ['m'], items: [{ name: 'c/a', table: -1, value: '#000000' }] }], tables: [], notes: [] }, error: null });
drops('style-guide-catalog with no tables array', wire({ type: 'style-guide-catalog', catalog: { setUp: true, collections: [] } }));
accepts('style-guide-tables', { type: 'style-guide-tables', tables: [{ key: 'k1', title: 'Primary', page: 'Primitive tokens' }] },
  { kind: 'style-guide-tables', tables: [{ key: 'k1', title: 'Primary', page: 'Primitive tokens' }] });
drops('style-guide-tables with a malformed entry (every later index would shift)', wire({ type: 'style-guide-tables', tables: [{ key: 'k1', title: 'Primary' }, { key: 'k2', title: 'Neutral', page: 'Primitive tokens' }] }));
accepts('style-guide-table drawing', { type: 'style-guide-table', index: 3, status: 'drawing' }, { kind: 'style-guide-table', index: 3, status: 'drawing', reason: null });
accepts('style-guide-table failed, with its reason', { type: 'style-guide-table', index: 3, status: 'failed', reason: 'Accent refused' },
  { kind: 'style-guide-table', index: 3, status: 'failed', reason: 'Accent refused' });
drops('style-guide-table with an unknown status', wire({ type: 'style-guide-table', index: 0, status: 'waiting' }));
drops('style-guide-table with no index', wire({ type: 'style-guide-table', status: 'done' }));
accepts('style-guide-result stopped by Cancel', { type: 'style-guide-result', ok: true, headline: '✓ style guide: 3 tables', summary: 's', stopped: { done: 3, total: 22 } },
  { kind: 'style-guide-result', ok: true, headline: '✓ style guide: 3 tables', summary: 's', stopped: { done: 3, total: 22 } , lines: null, retired: [] });
// Q412 A: the cleanup offer, an id and a name each; an entry that is not one is dropped.
accepts('style-guide-result with its cleanup offer', { type: 'style-guide-result', ok: true, headline: '✓ x', summary: 's', retired: [{ id: '1:2', name: 'Style guide — Inverse' }, { id: 7, name: 'x' }, null] },
  { kind: 'style-guide-result', ok: true, headline: '✓ x', summary: 's', lines: null, retired: [{ id: '1:2', name: 'Style guide — Inverse' }] });
accepts('style-guide-cleanup-result', { type: 'style-guide-cleanup-result', ok: true, removed: ['1:2', 3], summary: '1 table removed: Style guide — Inverse' },
  { kind: 'style-guide-cleanup-result', ok: true, summary: '1 table removed: Style guide — Inverse', removed: ['1:2'] });
accepts('style-guide-result with a malformed stopped leaves it off', { type: 'style-guide-result', ok: true, headline: '✓ x', summary: 's', stopped: { done: 9, total: 3 } },
  { kind: 'style-guide-result', ok: true, headline: '✓ x', summary: 's' , lines: null, retired: [] });
// #2831: a checked set's consumer-breaking line crosses as given; one that is not a string is left off, the set kept.
{
  const base = { def: 'button', hash: 'h', members: 4, update: 2, add: 0, drop: 1, handEdited: 0, edits: '', noBaseline: 0, blocked: false, upToDate: false };
  // #6631: which hand edits a set holds. With no print, its count stands in, so a choice is never held to nothing.
  // #6823 (mutation: `endsOf` answering `{}` → this arm)
  accepts('update-check with the wait Overwrite ends', { type: 'update-check', previewHash: 'H', missing: [], refused: [], sets: [{ ...base, rebuilds: 'W.', overwriteEnds: { line: 'W.', needs: ['nav-item'] } }, { ...base, overwriteEnds: { line: 'W.', needs: [] } }] } as never, { kind: 'update-check', previewHash: 'H', missing: [], sets: [{ ...base, rebuilds: 'W.', overwriteEnds: { line: 'W.', needs: ['nav-item'] } }, base], error: null });
  accepts('update-check with no print of the hand edits reads their count', { type: 'update-check', previewHash: 'H', missing: [], refused: [], sets: [{ ...base, handEdited: 3, edits: 7 }] } as never, { kind: 'update-check', previewHash: 'H', missing: [], sets: [{ ...base, handEdited: 3, edits: '3' }], error: null });
  // #4100: the icon offer. A malformed one offers nothing: a delete is never offered on a guess. (mutation: `iconOfferOf`
  // passing `offer` through unchecked → `update-check with a malformed icon offer`)
  const RT = { offer: [{ id: '1:1', name: 'icon/plus' }], kept: [{ name: 'icon/check', why: 'edited by hand' }] };
  accepts('update-check with an icon offer', { type: 'update-check', previewHash: 'H', missing: [], refused: [], sets: [], retire: RT }, { kind: 'update-check', previewHash: 'H', missing: [], sets: [], error: null, retire: RT });
  accepts('update-check with a malformed icon offer', { type: 'update-check', previewHash: 'H', missing: [], refused: [], sets: [], retire: { offer: [{ name: 'icon/plus' }, { id: 7, name: 'icon/minus' }, null], kept: 'x' } } as never, { kind: 'update-check', previewHash: 'H', missing: [], sets: [], error: null });
  // #5556: the sizes a removal takes, and a line for each kept. A row with no set, no size or no count offers nothing.
  // (mutation: `sizesOfferOf` passing `offer` through unchecked → `update-check with a malformed sizes offer`)
  const SZ = { offer: [{ def: 'button', sizes: ['small', 'large'], variants: 288 }], kept: ['tag large kept (15 variants): 1 instance uses it (Filters on Cards).'] };
  accepts('update-check with a sizes offer', { type: 'update-check', previewHash: 'H', missing: [], refused: [], sets: [], sizes: SZ }, { kind: 'update-check', previewHash: 'H', missing: [], sets: [], error: null, sizes: SZ });
  accepts('update-check with a malformed sizes offer', { type: 'update-check', previewHash: 'H', missing: [], refused: [], sets: [], sizes: { offer: [{ def: 'button', sizes: [], variants: 2 }, { def: 'tag', sizes: ['large'], variants: 0 }, { sizes: ['large'], variants: 1 }, null], kept: [7] } } as never, { kind: 'update-check', previewHash: 'H', missing: [], sets: [], error: null });
  accepts('update-check with a published set\'s breaks line', { type: 'update-check', previewHash: 'H', missing: [], refused: [], sets: [{ ...base, breaks: '2 changes affect files that use this library: 2 Button members retired. Their instances keep working and show as deprecated.' }, base] },
    { kind: 'update-check', previewHash: 'H', missing: [], sets: [{ ...base, breaks: '2 changes affect files that use this library: 2 Button members retired. Their instances keep working and show as deprecated.' }, base], error: null });
  accepts('update-check with a malformed breaks line leaves it off', { type: 'update-check', previewHash: 'H', missing: [], refused: [], sets: [{ ...base, breaks: 7 }] },
    { kind: 'update-check', previewHash: 'H', missing: [], sets: [base], error: null });
  // #5466: the layers an update rebuilds, on one line, cross the same way.
  accepts('update-check with a rebuilds line', { type: 'update-check', previewHash: 'H', missing: [], refused: [], sets: [{ ...base, rebuilds: 'content/label (1 variant) · Rebuilt with a new id: overrides on placed instances may reset.' }, { ...base, rebuilds: 7 }] },
    { kind: 'update-check', previewHash: 'H', missing: [], sets: [{ ...base, rebuilds: 'content/label (1 variant) · Rebuilt with a new id: overrides on placed instances may reset.' }, base], error: null });
  // #3711 (Q-UF2 A): a set's changes for the callout cross as a count above 0 and every line a string; anything else is
  // left off, the set kept.
  const CH = { count: 2, lines: ['Button · variant=a · retired — its instances in files that use this library keep working and show as deprecated.', 'Button · variant=b · retired — its instances in files that use this library keep working and show as deprecated.'] };
  accepts('update-check with a published set\'s changes', { type: 'update-check', previewHash: 'H', missing: [], refused: [], sets: [{ ...base, changes: CH }] },
    { kind: 'update-check', previewHash: 'H', missing: [], sets: [{ ...base, changes: CH }], error: null });
  for (const [label, bad] of [['a zero count', { ...CH, count: 0 }], ['a count not a number', { ...CH, count: '2' }], ['no lines', { ...CH, lines: [] }], ['a line not a string', { ...CH, lines: ['a', 3] }], ['no object', 'x']] as const) {
    accepts(`update-check whose changes hold ${label} leaves them off`, { type: 'update-check', previewHash: 'H', missing: [], refused: [], sets: [{ ...base, changes: bad }] },
      { kind: 'update-check', previewHash: 'H', missing: [], sets: [base], error: null });
  }
  // #4481: the changes' split by kind crosses when each part is a count and the parts add up to the set's count; else
  // the split alone is left off, the changes kept, so the summary never states a split the host didn't send. Literals.
  const K = { breaks: 0, retired: 2, leaves: 0 };
  accepts('update-check with the changes split by kind', { type: 'update-check', previewHash: 'H', missing: [], refused: [], sets: [{ ...base, changes: { ...CH, kinds: K } }] },
    { kind: 'update-check', previewHash: 'H', missing: [], sets: [{ ...base, changes: { ...CH, kinds: K } }], error: null });
  for (const [label, bad] of [['parts that don\'t add up', { breaks: 1, retired: 2, leaves: 0 }], ['a part not a number', { ...K, leaves: '0' }], ['a part missing', { breaks: 0, retired: 2 }], ['no object', 'x']] as const) {
    accepts(`update-check whose split holds ${label} leaves the split off`, { type: 'update-check', previewHash: 'H', missing: [], refused: [], sets: [{ ...base, changes: { ...CH, kinds: bad } }] },
      { kind: 'update-check', previewHash: 'H', missing: [], sets: [{ ...base, changes: CH }], error: null });
  }
  // #3302: the check's progress: its counts, the set being checked now, and the one just checked; a count of the wrong
  // type, or more done than in all, drops the reading, and a set that does not read as one is left off it.
  // #3713: a blocked set carries its reasons; a set not blocked carries none, and a reason of the wrong type is left off.
  const blk = { ...base, blocked: true };
  accepts('update-check with a blocked set\'s reasons', { type: 'update-check', previewHash: 'H', missing: [], refused: [], sets: [{ ...blk, reasons: ['the axes change', 7] }] },
    { kind: 'update-check', previewHash: 'H', missing: [], sets: [{ ...blk, reasons: ['the axes change'] }], error: null });
  accepts('update-check with reasons on a set not blocked leaves them off', { type: 'update-check', previewHash: 'H', missing: [], refused: [], sets: [{ ...base, reasons: ['x'] }] },
    { kind: 'update-check', previewHash: 'H', missing: [], sets: [base], error: null });
  // #5011: a set the check refused (two sets share its name) reaches the drawer with its reason; a malformed entry is left
  // off, and a check that refused nothing carries no `refused` at all (the cases above).
  accepts('update-check with a refused set (#5011)', { type: 'update-check', previewHash: 'H', missing: [], refused: [{ def: 'popover', reason: '2 sets are named Popover' }, { def: 'tag' }, { def: 7, reason: 'x' }], sets: [base] },
    { kind: 'update-check', previewHash: 'H', missing: [], sets: [base], error: null, refused: [{ def: 'popover', reason: '2 sets are named Popover' }] });
  accepts('update-check whose refused entries are all malformed carries none (#5011)', { type: 'update-check', previewHash: 'H', missing: [], refused: [{ def: 'tag', reason: '' }, null], sets: [base] },
    { kind: 'update-check', previewHash: 'H', missing: [], sets: [base], error: null });
  accepts('update-check-progress with the set just checked', { type: 'update-check-progress', done: 1, total: 2, next: 'select', set: base },
    { kind: 'update-check-progress', done: 1, total: 2, next: 'select', set: base });
  accepts('update-check-progress before any set, with a malformed set left off', { type: 'update-check-progress', done: 0, total: 2, next: 'button', set: { def: 'x' } },
    { kind: 'update-check-progress', done: 0, total: 2, next: 'button', set: null });
  drops('update-check-progress with more done than in all', { type: 'update-check-progress', done: 3, total: 2, next: null });
  drops('update-check-progress with a count of the wrong type', { type: 'update-check-progress', done: '1', total: 2, next: null });
}
// #3082 Q811 A: an engine update's due reading carries what moved; the executor's has no list; malformed entries in the
// list are dropped and the set still reads due.
{
  const moved = { parts: [{ part: 'focus-ring', facets: ['size'] }], added: ['icon'], dropped: [], set: false };
  accepts('file-sets with an engine and an executor due reading', { type: 'file-sets', present: ['button', 'tag'], setUp: true, due: { button: { state: 'due', reason: 'engine', moved }, tag: { state: 'due', reason: 'executor' } } },
    { kind: 'file-sets', present: ['button', 'tag'], setUp: true, error: null, due: { button: { state: 'due', reason: 'engine', moved }, tag: { state: 'due', reason: 'executor' } }, queued: [] });
  accepts('file-sets with a malformed moved list keeps the set due and drops the bad entries', { type: 'file-sets', present: ['button'], setUp: true, due: { button: { state: 'due', reason: 'engine', moved: { parts: [{ part: 'label', facets: ['nope'] }, { part: 3, facets: ['size'] }], added: [7, 'x'], set: 'yes' } } } },
    { kind: 'file-sets', present: ['button'], setUp: true, error: null, due: { button: { state: 'due', reason: 'engine', moved: { parts: [], added: ['x'], dropped: [], set: false } } }, queued: [] });
  // #3090 finding 1: an entry recorded with no print reads due for the engine with no list, and keeps none.
  accepts('file-sets with an engine due reading and no moved list keeps the set due with none', { type: 'file-sets', present: ['button'], setUp: true, due: { button: { state: 'due', reason: 'engine' } } },
    { kind: 'file-sets', present: ['button'], setUp: true, error: null, due: { button: { state: 'due', reason: 'engine' } }, queued: [] });
}

// #3110: the flags the host sets on a read at open cross intact, so the panel can tell the ledger's answer and a read after
// open from an answer it asked for; a flag that is not `true` is left off, the answer kept.
// #3467 (Q3 A, Q4 A): the read's setup-incomplete list reaches the panel, its non-string entries dropped; absent stays absent.
// (mutation: the adapter's `setupIncomplete` spread removed → `file-sets keeps setupIncomplete`)
accepts('file-sets keeps setupIncomplete', { type: 'file-sets', present: [], setUp: true, due: {}, setupIncomplete: ['_Label', 7, '_Doc-block'] },
  { kind: 'file-sets', present: [], setUp: true, error: null, due: {}, queued: [], setupIncomplete: ['_Label', '_Doc-block'] });
accepts('file-sets at open, the ledger\'s alone, keeps partial and atOpen', { type: 'file-sets', present: ['button'], setUp: false, due: {}, partial: true, atOpen: true },
  { kind: 'file-sets', present: ['button'], setUp: false, error: null, due: {}, queued: [], partial: true, atOpen: true });
accepts('file-sets with a malformed partial and atOpen leaves both off', { type: 'file-sets', present: ['button'], setUp: true, due: {}, partial: 'yes', atOpen: 1 },
  { kind: 'file-sets', present: ['button'], setUp: true, error: null, due: {}, queued: [] });
// #3129 Q833 A: the add queue crosses on file-sets, file-due and a queue write's answer; ids that are not strings are
// dropped, a queue that is not a list reads as empty, and the panel's own add-queue request (no queue list) is dropped.
accepts('file-sets with the add queue', { type: 'file-sets', present: [], setUp: true, due: {}, queued: ['tag', 7, 'badge'] },
  { kind: 'file-sets', present: [], setUp: true, error: null, due: {}, queued: ['tag', 'badge'] });
accepts('file-due with the add queue', { type: 'file-due', seq: 2, present: [], theme: false, due: {}, queued: 'tag' },
  { kind: 'file-due', seq: 2, present: [], theme: false, themeDetail: null, error: null, due: {}, queued: [] });
// #5198 slice 2: the Theme detail crosses whole, or not at all: a row of an unknown status, a changed row with no old value,
// or a style of an unknown kind drops the detail (the drawer then draws no chevron). Mutation: the row check's
// changed-needs-from clause dropped → `#5198 slice 2 file-due drops a changed value with no old value`.
{
  const row = { name: 'p/color/a', status: 'changed', kind: 'c', mode: 'light', others: ['dark'], from: '#000000', to: '#111111' };
  const good = { collections: [{ name: 'color', total: 3, rows: [row, { ...row, name: 'p/color/b', status: 'added', from: null, others: [] }] }], styles: [{ kind: 'text', total: 2, rows: [{ name: 'x', status: 'changed' }] }] };
  const base = { type: 'file-due', seq: 5, present: [], theme: true, due: {}, queued: [] };
  const got = (detail: unknown) => (toHostMessage(wire({ ...base, themeDetail: detail })) as { themeDetail?: unknown } | null)?.themeDetail;
  ok(JSON.stringify(got(good)) === JSON.stringify(good), `#5198 slice 2 file-due carries a well-formed Theme detail whole (${JSON.stringify(got(good))})`);
  ok(got({ ...good, collections: [{ ...good.collections[0], rows: [{ ...row, status: 'moved' }] }] }) === null, '#5198 slice 2 file-due drops a detail with a row of an unknown status');
  ok(got({ ...good, collections: [{ ...good.collections[0], rows: [{ ...row, from: null }] }] }) === null, '#5198 slice 2 file-due drops a changed value with no old value');
  ok(got({ ...good, styles: [{ kind: 'sound', total: 1, rows: [{ name: 'x', status: 'changed' }] }] }) === null, '#5198 slice 2 file-due drops a detail with a style kind Theme does not write');
  ok(got(undefined) === null && got('x') === null, '#5198 slice 2 file-due with no detail, or not an object, reads as none');
}
accepts('add-queue, the answer to a queue write', { type: 'add-queue', queued: ['tag'] }, { kind: 'add-queue', queued: ['tag'], error: null });
drops('the panel\'s own add-queue request, which carries no queue', wire({ type: 'add-queue', ids: ['tag'], on: true }));
// #3119: whether the file holds a set. Only `inFile: true` reads as in the file, so the drawer never offers a set it
// cannot show; an answer with no set is dropped. Mutation `m.inFile === true` → `m.inFile !== false` (`write-adapter.ts`)
// fails `accepts set-in-file with a non-boolean inFile reads as not in the file`, by name.
accepts('set-in-file true', { type: 'set-in-file', def: 'badge', inFile: true }, { kind: 'set-in-file', def: 'badge', inFile: true });
accepts('set-in-file false', { type: 'set-in-file', def: 'badge', inFile: false }, { kind: 'set-in-file', def: 'badge', inFile: false });
accepts('set-in-file with a non-boolean inFile reads as not in the file', { type: 'set-in-file', def: 'badge', inFile: 'yes' }, { kind: 'set-in-file', def: 'badge', inFile: false });
drops('set-in-file that names no set', wire({ type: 'set-in-file', inFile: true }));

console.log(`\n${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
