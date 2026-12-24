/**
 * Each font asked for once a build (#6121): the executor handed a host whose `loadFontAsync` is the run's own
 * (`host-lookups.ts`), as `main.ts` hands it, draws and says exactly what it does with Figma's.
 *
 *   npx tsx apps/plugin/test-build-fonts.ts
 *
 * The oracle is the executor itself, run on the plain host. The shim refuses a character write in a font that was never
 * loaded, as Figma does, so a load skipped wrongly leaves a text empty and a miss behind.
 *
 * Mutations this fails by name, each in `src/host-lookups.ts`: a face Figma refused kept as loaded, or a font
 * remembered by its family alone → `refused/same`; nothing remembered → `<set>/once`.
 */
import { componentDefs, figmaAnatomySet, planBoundVars, planEffectStyles, planPaintVars, planTextStyles } from '@prism3/engine/components';
import { makeShim, STYLE_FONT, type Node } from './component-shim';
import { SWAP_TARGET } from './src/build-deps';
import { facade } from './src/host-facade';
import { fontLoader } from './src/host-lookups';
import { applyComponentPlan } from './src/write-components';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
type Host = Record<string, unknown> & { loadFontAsync(f: { family: string; style: string }): Promise<void> };
/** Every layer as the host holds it, in order: each value it was given, a link to another layer as that layer's id. */
const drawn = (n: Node): unknown => {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(n)) {
    if (k === 'parent' || k === 'children' || typeof v === 'function') continue;
    out[k] = v && typeof v === 'object' && 'type' in v && 'id' in v && 'children' in v ? `→ ${String((v as { id: unknown }).id)}` : v;
  }
  return [out, ((n.children as Node[] | undefined) ?? []).map(drawn)];
};
const seen = (v: unknown): string => { const been = new WeakSet<object>(); return JSON.stringify(v, (_k, x) => { if (x && typeof x === 'object') { if (been.has(x)) return '(again)'; been.add(x); } return typeof x === 'symbol' ? String(x) : x; }); };
const build = async (id: string, once: boolean, over: Record<string, unknown> = {}): Promise<{ page: string; said: string; loads: string[]; texts: number }> => {
  const plans = figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET });
  const page: { children: Node[] } = { children: [] };
  const host = makeShim({
    vars: [...new Set(plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))], styles: [...new Set(plans.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))], comps: [SWAP_TARGET, 'focus-ring', 'icon/close', 'icon/check'], page, liveRoot: true, ...over,
  }) as unknown as Host;
  const loads: string[] = [];
  const counted = facade(host, { loadFontAsync: (f: { family: string; style: string }) => { loads.push(`${f.family} ${f.style}`); return host.loadFontAsync(f); } });
  const { ms: _ms, ...said } = await applyComponentPlan(plans, (once ? facade(counted, { loadFontAsync: fontLoader(counted) }) : counted) as never) as unknown as Record<string, unknown>;
  let texts = 0;
  const count = (n: Node): void => { if (n.type === 'TEXT' && n.characters) texts++; ((n.children as Node[] | undefined) ?? []).forEach(count); };
  page.children.forEach(count);
  return { page: seen(page.children.map(drawn)), said: seen(said), loads, texts };
};

for (const id of ['tag', 'text-field']) {
  const slow = await build(id, false), fast = await build(id, true);
  ok(slow.texts > 10 && fast.page === slow.page && fast.said === slow.said, `${id}/same: the set and what the build says are the plain host's (${fast.texts} texts written, ${slow.texts} there; ${fast.page.length} and ${slow.page.length} characters of layers)`);
  ok(slow.loads.length > 10 && fast.loads.length === new Set(slow.loads).size, `${id}/once: each font is asked for once (${fast.loads.length} loads, ${slow.loads.length} on the plain host)`);
}
{
  // The other weight of the same family loads, so a font remembered by its family would hide each refusal after it.
  const over = { unavailableFonts: [STYLE_FONT] };
  const asks = (b: { loads: string[] }): number => b.loads.filter((f) => f === `${STYLE_FONT.family} ${STYLE_FONT.style}`).length;
  const slow = await build('tag', false, over), fast = await build('tag', true, over);
  ok(slow.said.includes('REFUSED') && fast.said === slow.said && fast.page === slow.page && asks(fast) > 10 && asks(fast) === asks(slow), `refused/same: a font Figma refuses is asked for by each text, and each says so, as on the plain host (${asks(fast)} and ${asks(slow)} asked)`);
}
if (failed) { console.error(`\n${failed} build font check(s) failed`); process.exit(1); }
console.log(`\nbuild fonts: all checks pass — ${executed} assertions executed`);
