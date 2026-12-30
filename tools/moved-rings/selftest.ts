/**
 * THE MOVED-RINGS SCRIPT, OVER SETS THE REAL EXECUTOR BUILDS (#6294).   npx tsx tools/moved-rings/selftest.ts
 *
 * The host it is given throws on every write, so "reads only" is what ran, not what the script says of itself. Places are typed here.
 */
import { readFileSync } from 'node:fs';
import { componentDefs, figmaAnatomySet, planBoundVars, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan } from '@prism3/engine/components';
import { makeShim, type Page } from '../../apps/plugin/component-shim';
import { applyComponentPlan } from '../../apps/plugin/src/write-components';

let failed = 0;
const say = console.log, ok = (c: boolean, l: string): void => { if (!c) failed++; say(`  ${c ? '✓' : '✗'} ${l}`); };
const src = readFileSync(new URL('./moved-rings.js', import.meta.url), 'utf8');
type P = AnatomyPlan['root'];
type L = any; // eslint-disable-line @typescript-eslint/no-explicit-any -- the shim's nodes, read by name
const comps = (n: P): string[] => [...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => String(o.value)), ...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []), ...n.children.flatMap(comps)];
const page: Page = { children: [] };
const ringed = componentDefs.filter((d) => d.figmaProperties && !d.figmaProperties.emitAsComponents).map((d) => figmaAnatomySet(d, { swapTarget: 'placeholder' }).filter((p) => /"absoluteInset":/.test(JSON.stringify(p.root))).slice(0, 4)).filter((l) => l.length);
const all = ringed.flat();
const shim = makeShim({ vars: [...new Set(all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))], styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))], comps: [...new Set(['placeholder', 'focus-ring', ...all.flatMap((p) => comps(p.root))])], page, liveRoot: true, identities: true } as Parameters<typeof makeShim>[0]) as L;
console.log = () => {};
for (const plans of ringed) await applyComponentPlan(plans, shim);

/** The same thing, read through: any write, and any method that isn't a read, throws. */
const READS = new Set(['loadAllPagesAsync', 'findAllWithCriteria', 'getSharedPluginData']);
const seen = new WeakMap<object, L>();
const locked = (o: L): L => {
  if (o === null || typeof o !== 'object' || o instanceof Promise) return o;
  if (Array.isArray(o)) return o.map(locked);
  if (!seen.has(o)) seen.set(o, new Proxy({}, {
    get: (_t, k) => { const v = o[k]; if (typeof v !== 'function') return locked(v); if (!READS.has(String(k))) throw new Error(`not a read: ${String(k)}`); return (...a: unknown[]) => locked(v.apply(o, a)); },
    set: (_t, k) => { throw new Error(`a write: ${String(k)}`); }, defineProperty: () => { throw new Error('a write'); }, deleteProperty: () => { throw new Error('a write'); },
  }));
  return seen.get(o);
};
const members = page.children.flatMap((s: L) => s.type === 'COMPONENT_SET' ? s.children : []) as L[];
const root = { findAllWithCriteria: () => members };
const run = async (): Promise<{ said: string; r: L }> => {
  let said = '';
  // As `run-code` takes it, with `return` in front. A console runs the same text without.
  const r = await new Function('figma', 'console', `return ${src}`)(locked({ root, loadAllPagesAsync: async () => {} }), { log: (x: string) => { said = x; } });
  return { said, r };
};
const ringOf = (m: L): L => { for (const c of m.children ?? []) { if (c.name === 'focusRing') return c; const d = c.type === 'INSTANCE' ? null : ringOf(c); if (d) return d; } return null; };

const clean = await run();
ok(ringed.length >= 20 && clean.r.rings >= 60 && !clean.r.unread.length, `reads: ${clean.r.rings} rings in ${ringed.length} sets, with no write tried`);
ok(clean.r.moved.length === 0 && clean.r.resized.length === 0, `untouched: none is listed (${[...clean.r.moved, ...clean.r.resized].map((x: L) => x.set).join()})`);
const m = members.find((x) => ringOf(x) && x.parent.name === 'tag'), ring = ringOf(m), was = [ring.x, ring.y];
ring.x = 7; ring.y = 9;
const after = await run();
ok(after.r.moved.length === 1 && after.r.moved[0].variant === m.name && after.r.moved[0].left === 7 && after.said.includes(`tag › ${m.name} › focusRing: left 7, top 9`), 'moved: a ring somebody moved is the one listed, by set, variant and place');
[ring.x, ring.y] = was;
ring.resize(300, 60);
const sized = await run();
ok(sized.r.moved.length === 0 && sized.r.resized.length === clean.r.resized.length + 1 && sized.r.resized.some((x: L) => x.id === ring.id), 'resized: one somebody resized is in the second list, not the first');
m.setSharedPluginData('prism3', 'memberStamp', '');
ok(!(await run()).r.resized.some((x: L) => x.id === ring.id), 'not Prism3’s: a variant with no Prism3 stamp is passed over');
let threw = ''; try { locked(ring).x = 1; } catch (e) { threw = (e as Error).message; }
ok(threw === 'a write: x', 'the host really refuses a write');
say(failed ? `\n${failed} failed` : '\nall passed');
process.exit(failed ? 1 : 0);
