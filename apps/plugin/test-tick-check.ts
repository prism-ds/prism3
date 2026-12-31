/**
 * #6790: A TICK IN UPDATES READS NO SET AGAIN UNLESS SOMETHING MOVED, THROUGH THE REAL `main.ts` AND STUDIO'S OWN SCOPE RULES.
 *
 *   npx tsx apps/plugin/test-tick-check.ts
 *
 * A tick asks the plugin for a check of the sets now in, against the brand now in. It read every set from the start, 2.5 to 4
 * minutes on the template. The check protects a person's edits, so a set's read is used again only while nothing at all has moved.
 *
 * THE WORLD: focus ring, Link and nav item as an earlier Prism3 built them (`merged-edits-world.ts`). WHAT IS COUNTED is the stand-in's
 * own: each time the first variant of a set is asked its `layoutGrow`, which a read of the set does once and nothing else in a check does
 * (`premise`). An edit lands on the node, and what Figma would say of it is sent to the listener `main.ts` registered.
 *
 * INDEPENDENCE (docs/34): the edits, the counts and what Figma reports are typed here. Each answer is held to one worked out with every
 * kept read dropped, and to being another answer than before the edit, so an edit ignored can't pass.
 *
 * Mutations this fails by name:
 *   · the check keeping nothing (`beginView` keeping no read) → `tick/…`;
 *   · a change Figma reports ignored (`dropFor`) → `edit/…`; one outside every component let by, as before → `edit/a frame beside the sets`;
 *   · the saved brand left out of the print (`printViews`) → `moved/the saved brand`; the variables → `moved/a variable`;
 *   · no print after each set (`beginView`) → `moved/a variable and back`;
 *   · the mode a set stands in not compared (`viewOf`) → `moved/the page's mode`;
 *   · a check that used a dropped read not started over (`checkScoped`) → `late/…`;
 *   · a write dropping nothing (`guarded`) → `moved/a write`;
 *   · the hand edits left out of the hash (`dryRunSet`) → `apply/artwork…`, `apply/words…`;
 *   · the apply laid against a kept read (`applyUpdate`), and a write dropping nothing → `apply/…`. Either alone changes nothing: a
 *     write drops every kept read before the apply looks;
 *   · one change in a batch let by for another's sake (`every` → `some`, `dropFor`) → `edit/one of two…`; any change to the document let by
 *     (`documentData`) → `edit/the document itself…`;
 *   · no look at the variables as a check ends (`checkScoped`) → `late/a variable`;
 *   · the check a tick replaces not stopped (`checkSets`, `over`) → `ticks/…`.
 */
import { ok, chain, fresh, plansOf, below, send, posted, setOf, shim, page, red, sharedData, done } from './merged-edits-world';
import type { AnatomyPlan } from '@prism3/engine/components';
import { EXAMPLE_BRANDS_JSON as exampleBrands, serializeBrandInput } from '@prism3/engine';
import { applyComponentPlan } from './src/write-components';
import { writeBaseline } from './src/member-baseline';
import { watchViews } from './src/member-views';
import { checkScopeOf } from '../studio/src/state/update-scope';
import { choicesHeld, seenOf } from '../studio/src/state/update-file';

type Any = any;
const SETS = ['focus-ring', 'link', 'nav-item'];
const setNamed = (id: string): Any => (page.children as Any[]).find((n) => n.type === 'COMPONENT_SET' && n.name === id);
const brand = exampleBrands['aurora'], other = exampleBrands[Object.keys(exampleBrands).find((k) => k !== 'aurora')!];

/* ── what the stand-in counts, and what a person can do while a set is read ── */
const reads = new Map<string, number>();
let onRead: ((id: string) => void) | null = null;
const count = (): void => {
  reads.clear();
  for (const id of SETS) {
    const m = setNamed(id).children[0];
    let held = m.layoutGrow;
    Object.defineProperty(m, 'layoutGrow', { configurable: true, enumerable: true, get: () => { reads.set(id, (reads.get(id) ?? 0) + 1); onRead?.(id); return held; }, set: (v) => { held = v; } });
  }
};
const readNow = (): string => SETS.filter((id) => reads.get(id)).join(', ') || 'none';
const heard: ((e: unknown) => void)[] = [];
shim.on = (ev: string, fn: (e: unknown) => void): void => { if (ev === 'documentchange') heard.push(fn); };
const figmaSays = (...documentChanges: unknown[]): void => { for (const fn of heard) fn({ documentChanges }); };
/** One variable more than the sets bind, whose value is typed here. */
const mine = { id: 'V:mine', name: 'mine/size', resolvedType: 'FLOAT', valuesByMode: { 'm:0': 1 } as Record<string, number> };
const theirs = shim.variables.getLocalVariablesAsync;
shim.variables = { ...shim.variables, getLocalVariablesAsync: async () => [...await theirs(), mine] };

let seq = 0;
const check = async (defs: readonly string[] = SETS, input?: unknown): Promise<Any> => { reads.clear(); return send({ type: 'update-check-request', defs, seq: ++seq, ...(input ? { input } : {}) }, ['update-check']); };
/** The answer with no kept read behind it. */
const anew = async (defs: readonly string[] = SETS, input?: unknown): Promise<Any> => { watchViews(false); watchViews(true); return check(defs, input); };
const said = (m: Any): string => JSON.stringify({ ...m, seq: 0 });
/** The file, read once by a check of every set. */
const opened = async (): Promise<Any> => { await chain(); count(); onRead = null; mine.valuesByMode = { 'm:0': 1 }; sharedData.set('prism3:brandInput', serializeBrandInput(brand as never)); return anew(); };

console.log('A tick in Updates reads no set again unless something moved (#6790)');
await chain();
await send({ type: 'file-sets-request' }, ['file-sets']);
ok(heard.length === 1, `premise: main.ts listens to the file once its sets are read (${heard.length})`);

await opened();
ok(SETS.every((id) => reads.get(id) === 1), `premise: a check with nothing kept reads each set once (${JSON.stringify([...reads])})`);

/* ── A TICK ── */
{
  // Usage panels ticked: nav item joins. Then a Kept edits set given Overwrite, then the same put back on Keep.
  const due = ['focus-ring', 'link'], scope = (panels: boolean, kept?: 'overwrite'): string[] => checkScopeOf(due, { panels, kept: new Map(kept ? [['nav-item', kept]] : []) }, panels ? ['nav-item'] : [], ['nav-item']);
  await opened();
  const first = await anew(scope(false)), a = readNow();
  const more = await check(scope(true)), b = readNow();
  const fewer = await check(scope(false)), c = readNow();
  const over = await check(scope(false, 'overwrite')), d = readNow();
  ok(a === 'focus-ring, link' && b === 'nav-item' && c === 'none' && d === 'none', `tick/the sets in: only the set a tick adds is read, and none when one leaves (${a}; then ${b}; ${c}; ${d})`);
  ok(said(fewer) === said(first) && said(more) === said(await anew(scope(true))) && said(over) === said(more), 'tick/the sets in: each answer is a fresh read\'s');
}
{
  const own = await opened();
  const theme = await check(SETS, other), a = readNow(), back = await check(), b = readNow();
  ok(a === 'none' && b === 'none' && said(back) === said(own) && said(theme) === said(await anew(SETS, other)), `tick/Theme: the brand the sets are laid against changes, and no set is read again (${a}; ${b})`);
}

/* ── AN EDIT FIGMA REPORTS: every set is read again, and the answer has it ── */
const change = (node: Any, properties: string[], origin = 'LOCAL'): unknown => ({ type: 'PROPERTY_CHANGE', id: node.id, origin, node, properties });
const nav = (): Any => setOf().children[0], frame = (): Any => { const f = shim.createFrame(); f.name = 'a screen'; page.appendChild(f); return f; };
const EDITS: [what: string, () => unknown, seen: boolean][] = [
  ['a variant recolored by this person', () => { red(nav()); return change(nav(), ['fills']); }, true],
  ['a variant recolored by another person', () => { red(nav()); return change(nav(), ['fills'], 'REMOTE'); }, true],
  ['a set nested in another, recolored', () => { const m = setNamed('link').children[0]; red(m); return change(m, ['fills']); }, true],
  ['a variant deleted', () => { const m = setOf().children[1]; m.remove(); return { type: 'DELETE', id: m.id, origin: 'LOCAL', node: { removed: true, id: m.id, type: 'COMPONENT' } }; }, true],
  ['a layer added in a variant', () => { const f = shim.createFrame(); f.name = 'my note'; nav().appendChild(f); return { type: 'CREATE', id: f.id, origin: 'LOCAL', node: f }; }, true],
  ['a style changed, and the variant it colors', () => { red(nav()); return { type: 'STYLE_PROPERTY_CHANGE', id: 'S:1', origin: 'LOCAL', style: null, properties: ['paint'] }; }, true],
  ['one of two in a batch, the other the queue', () => { red(nav()); return [change(shim.root, ['pluginData']), change(nav(), ['fills'])]; }, true],
  ['the document itself, renamed', () => change(shim.root, ['name']), false],
  ['a frame beside the sets', () => change(frame(), ['width']), false],
];
for (const [what, edit, seen] of EDITS) {
  const was = await opened();
  const e = edit();
  count();
  figmaSays(...(Array.isArray(e) ? e : [e]));
  const now = await check(), n = readNow(), fresh = await anew();
  ok(n === SETS.join(', ') && said(now) === said(fresh) && (!seen || said(now) !== said(was)), `edit/${what}: every set is read again, and the answer is a fresh read's (${n}; ${said(now) === said(was) ? 'as before' : 'changed'})`);
}
{
  // An Undo, and a restored version, put a file back: the nodes are as they were, and Figma reports each that moved.
  const was = await opened();
  const m = nav(), fills = m.fills;
  red(m); figmaSays(change(m, ['fills']));
  const edited = await check();
  m.fills = fills; figmaSays(change(m, ['fills']));
  const back = await check(), n = readNow();
  ok(said(edited) !== said(was) && said(back) === said(was) && n === SETS.join(', '), `edit/an Undo or a restored version: every set is read again, and the edit is gone from the answer (${n})`);
}
{
  await opened();
  figmaSays(change(shim.root, ['pluginData']));
  await check();
  ok(readNow() === 'none', `kept/data a plugin leaves on the document, such as the queue: no set is read again (${readNow()})`);
}

/* ── WHAT FIGMA DOESN'T REPORT ── */
const MOVED: [what: string, () => void | Promise<unknown>][] = [
  ['a variable', () => { mine.valuesByMode = { 'm:0': 2 }; }],
  ['the saved brand', () => { sharedData.set('prism3:brandInput', serializeBrandInput(other as never)); figmaSays(change(shim.root, ['pluginData'], 'REMOTE')); }],
  ["the page's mode", () => { for (const id of SETS) setNamed(id).resolvedVariableModes = { 'c:0': 'm:dark' }; }],
  ['a write', () => send({ type: 'update-sets', defs: ['no-such-set'], previewHash: 'none', handEdits: 'keep' }, ['component-update-result'])],
];
for (const [what, move] of MOVED) {
  await opened();
  await move();
  await check();
  ok(readNow() === SETS.join(', '), `moved/${what}: every set is read again (${readNow()})`);
}
{
  // Changed while Link is read and put back before the check ends: Link was read under the other value.
  await opened();
  watchViews(false); watchViews(true);
  onRead = (id) => { if (id === 'link') mine.valuesByMode = { 'm:0': 2 }; else if (id === 'nav-item') mine.valuesByMode = { 'm:0': 1 }; };
  await check();
  onRead = null;
  await check();
  ok(readNow().includes('link'), `moved/a variable and back: a set read under another value is read again (${readNow()})`);
}

/* ── A CHANGE HEARD LATE: Figma sends its changes in batches ── */
{
  const was = await opened();
  red(nav());
  const m = nav();
  // The first reading of the check says a set was laid against its kept read; what Figma sends then is of the edit before it.
  const post = shim.ui.postMessage;
  let told = false;
  shim.ui.postMessage = (x: Any) => { post(x); if (!told && x?.type === 'update-check-progress' && x.done === SETS.length) { told = true; figmaSays(change(m, ['fills'])); } };
  const now = await check(), n = readNow();
  shim.ui.postMessage = post;
  ok(told && n === SETS.join(', ') && said(now) !== said(was) && said(now) === said(await anew()), `late/heard once the sets were laid against their kept reads: the check starts over, and its answer has the edit (${n})`);
}

{
  // A variable's value moves once the check has begun on its kept reads, and the variant it sizes with it. Figma says nothing.
  const was = await opened();
  const post = shim.ui.postMessage;
  let told = false;
  shim.ui.postMessage = (x: Any) => { post(x); if (!told && x?.type === 'update-check-progress' && x.done === SETS.length) { told = true; mine.valuesByMode = { 'm:0': 2 }; red(nav()); } };
  const now = await check(), n = readNow();
  shim.ui.postMessage = post;
  ok(told && n === SETS.join(', ') && said(now) !== said(was), `late/a variable changed while a check uses its kept reads: the check starts over (${n})`);
}

/* ── UPDATE FILE RESTS ON ITS OWN READ. Overwrite was chosen over what the check showed, and an edit made since stays (#6907) ──
   One for a layer's own fields, and one for each reading a record holds beside them: the drawing of its vectors, and, on a nested part, the ink on its
   words and the words on what it nests. `first`: nothing was edited before. `again`: edited, Overwrite chosen, and edited again. A tick's
   check then uses its kept reads, since Figma hasn't said a word of the last edit. `no tick`: Update file is pressed straight after it. */
type Twice = { def: string; edit: (m: Any, n: 1 | 2) => void; holds: (m: Any) => string };
/** What is set inside the nested part of the variant edited, listed on it as Figma lists it (`overrides`). The stand-in's own instance
 *  lists only what is set on itself. */
let set1: { of: Any; field: string } | null = null;
const lists = (m: Any): boolean => {
  const at = m.children.findIndex((n: Any) => n.type === 'INSTANCE');
  if (at < 0) return false;
  m.children[at] = new Proxy(m.children[at], { get: (t, k) => (k === 'overrides' ? (set1 ? [{ id: set1.of.id, overriddenFields: [set1.field] }] : []) : k === 'findAll' ? (f: (v: Any) => boolean) => (set1 ? [set1.of] : []).filter(f) : Reflect.get(t, k, t)), set: (t, k, v) => Reflect.set(t, k, v, t) });
  return true;
};
const vector = (m: Any): Any => below(m).find((n) => n.type === 'VECTOR');
const TWICE: Record<string, Twice> = {
  'a layer recolored': { def: 'tooltip', edit: (m, n) => { below(m)[0]!.fills = [{ type: 'SOLID', color: { r: n / 4, g: 0, b: 0 }, opacity: 1, visible: true }]; }, holds: (m) => JSON.stringify(below(m)[0]!.fills) },
  'artwork redrawn': { def: 'tooltip', edit: (m, n) => { vector(m).vectorPaths = [{ windingRule: 'NONZERO', data: `M 0 0 L ${n} ${n} Z` }]; }, holds: (m) => JSON.stringify(vector(m).vectorPaths) },
  'words recolored in a nested part': { def: 'flush-icon-button', edit: (_m, n) => { set1 = { of: { id: 'I:t', type: 'TEXT', fills: [{ type: 'SOLID', color: { r: n / 4, g: 0, b: 0 } }] }, field: 'fills' }; }, holds: () => JSON.stringify(set1) },
  'words typed on a part inside a nested part': { def: 'flush-icon-button', edit: (_m, n) => { set1 = { of: { id: 'I:i', type: 'INSTANCE', name: 'label', componentProperties: { 'label#1:0': { type: 'TEXT', value: `Mine ${n}` } } }, field: 'componentProperties' }; }, holds: () => JSON.stringify(set1) },
};
for (const [what, { def, edit, holds }] of Object.entries(TWICE)) for (const how of ['control', 'first', 'again', 'no tick'] as const) {
  await fresh();
  page.children.splice(0);
  const plans = plansOf(def).slice(0, 4), older = JSON.parse(JSON.stringify(plans)) as AnatomyPlan[];
  const loosen = (n: Any): void => { for (const k of Object.keys(n.bound ?? {})) n.bound[k] = 'space/0'; (n.children ?? []).forEach(loosen); };
  older.forEach((p) => loosen(p.root));
  await applyComponentPlan(older, shim as never);
  const set = setNamed(def), m = set.children[0];
  set.parent = page;
  // A host that lists overrides, so the record holds that nothing is set inside.
  set1 = null;
  if (lists(m)) await writeBaseline(m);
  if (how !== 'first') edit(m, 1);
  const saw = await anew([def]);
  if (how !== 'control') edit(m, 2);
  const mine = holds(m), last = how === 'first' || how === 'again' ? await check([def]) : saw;
  const { sets } = choicesHeld({ [def]: 'overwrite' }, saw.sets, last.sets);
  const res = await send({ type: 'update-sets', defs: [def], previewHash: last.previewHash, handEdits: 'keep', sets, seen: seenOf([def], saw.sets, last.sets) }, ['component-update-result']);
  const line = String((res.lines ?? []).find((l: string) => l.startsWith(`${def}: `)) ?? ''), left = line.includes('changed in the file since the check');
  if (how === 'control') ok(saw.sets[0].handEdited === 1 && sets[def] === 'overwrite' && !left && /1 hand edit overwritten/.test(line), `apply/${what}, control: with no edit since, the choice stands and the update goes ahead (${line})`);
  else ok(sets[def] === 'overwrite' && left && holds(m) === mine, `apply/${what}, ${how}: the last edit stays, and the set waits (${line.slice(0, 90)})`);
}

/* ── TICKS ONE AFTER ANOTHER ── */
{
  await opened();
  watchViews(false); watchViews(true);
  reads.clear();
  posted.length = 0;
  const ask = (defs: string[]): number => { shim.ui.onmessage({ type: 'update-check-request', defs, seq: ++seq }); return seq; };
  const first = ask(SETS);
  for (let i = 0; i < 4000 && !reads.get('focus-ring'); i++) await new Promise((r) => setTimeout(r, 0));
  const second = ask(SETS);
  for (let i = 0; i < 8000 && !posted.some((m) => m?.type === 'update-check' && m.seq === second); i++) await new Promise((r) => setTimeout(r, 1));
  await new Promise((r) => setTimeout(r, 100));
  const answers = posted.filter((m) => m?.type === 'update-check').map((m) => m.seq), most = Math.max(...SETS.map((id) => reads.get(id) ?? 0));
  ok(answers.join() === String(second) && !posted.some((m) => m?.type === 'update-check-progress' && m.seq === first && m.done === SETS.length) && most <= 2, `ticks/one replaced: the earlier check stops, and only the last answers (${answers.length} answered; no set read more than ${most} times)`);
}
done();
