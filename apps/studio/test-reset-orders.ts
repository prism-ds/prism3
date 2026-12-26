/**
 * WHAT A GRADIENT SET ASIDE COMES BACK AS, IN ANY ORDER (#4472, #6183, #6532): generated runs of the edits, saves and Resets a
 * person can make, against the real store and engine.
 *
 *   npx tsx apps/studio/test-reset-orders.ts            the gate's seeds
 *   npx tsx apps/studio/test-reset-orders.ts 17         one seed, with every step printed
 *   npx tsx apps/studio/test-reset-orders.ts 1-400      a wider sweep, after a change to the rule
 *
 * THE RULE. A stop is on its own color, or on primary with the Reset saying so. It is never on another color.
 *
 * INDEPENDENT OF WHAT IT CHECKS (docs/34). The model below keeps its own colors, each with a number of its own, and its own copy
 * of the file as numbers. It learns a name only from the brand on screen, right after the edit that made it, and never reads the
 * store's record. Every color has a hue no other has had, so a stop on the wrong one can't look right. While only this window has written the
 * file, a stop must be right, not only said, so a rule that always falls back fails too.
 *
 * MUTATIONS, each failing by name: a stop placed by name alone in `resetToSaved` (`canonical(h) === canonical(c)` made
 * `h.name === c.name`) → `never another color`; `fell` left empty → `said`; `file.holds = holds` dropped from `modesPosted`, and
 * `r.file = had.file` dropped → `right in one window`; `moveColors` dropped from `renameBrand` → `right in one window`.
 */
import type { BrandInput } from '@prism3/engine';
import * as store from './src/state/store';
import * as FB from './src/state/file-brands';
import * as P from './src/state/palette-input';
import { setGradientsOn } from './src/state/fills-input';
import { BLANK_BRAND } from './src/state/start-input';
import { assertEngineTakes } from './src/state/engine-takes';

/** The seeds the gate runs: a stretch in which each kind of step comes up. */
const SEEDS = '33-58', STEPS = 14;
type Stop = number | 'primary';
type Color = { name: string; hue: number };
type Brand = Map<number, Color>;
const [from, to] = (process.argv[2] ?? SEEDS).split('-').map(Number) as [number, number?], one = to === undefined ? from : null;
const bad: Record<string, string[]> = { 'never another color': [], said: [], 'right in one window': [], 'the switch and Undo': [], 'the engine takes it': [] };
const did: Record<string, number> = {};

// The smallest brand, in Light alone: what a stop comes back as has nothing to do with the rest, and each edit asks the engine.
const base: BrandInput = { ...BLANK_BRAND(), modes: ['light'], gradients: false };
base.brandColors = [{ name: 'blue', oklch: { l: 0.6, c: 0.1, h: 1 } }, { name: 'light-blue', oklch: { l: 0.6, c: 0.1, h: 2 } }];
// Two added brands, each color with a hue of its own, so the orders that matter start at the first step.
store.initSession(structuredClone(base), { kind: 'file' });
FB.addBrandCopy('Prism3'); FB.addBrandCopy('Prism3'); FB.renameBrand('brand-3', 'Summer', 'Prism3');
store.brandState.brandColors!.forEach((c, i) => { c.oklch.h = i + 1; });
const start = structuredClone(store.brandState), COLORS = start.brandColors!.length;

const run = (seed: number): void => {
  let r = seed * 0x9e3779b1 >>> 0;
  const rnd = (n: number): number => { r = (r + 0x6d2b79f5) >>> 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; };
  const pick = <T>(xs: readonly T[]): T => xs[rnd(xs.length)]!;
  const steps: string[] = [];
  const fail = (what: string, why: string): void => { bad[what]!.push(`seed ${seed}: ${why}, after ${steps.join(', ')}`); };
  // The gradient steps and a recolor leave the engine for the next step that asks it, and a post always does.
  store.initSession(structuredClone(start), { kind: 'file' });
  const S = () => store.brandState, list = () => S().brandColors ?? [];

  // The model: the colors on screen, the gradient as shown and as set aside, and the file, each color by its number.
  let id = 0, hue = COLORS;
  const now: Brand = new Map(list().map((c) => [++id, { name: c.name, hue: c.oklch.h }]));
  let shown: Stop[] | null = null, aside: Stop[] | null = null;
  let file: { input: BrandInput; colors: Brand; ours: boolean } = { input: structuredClone(S()), colors: new Map([...now].map(([k, c]) => [k, { ...c }])), ours: true };
  let out: { land: ReturnType<typeof store.modesPosted>; input: BrandInput; colors: Brand } | null = null;
  const copy = (b: Brand): Brand => new Map([...b].map(([k, c]) => [k, { ...c }]));
  const at = (name: string): number | undefined => [...now].find(([, c]) => c.name === name)?.[0];
  /** Give every color that arrived a number and a hue of its own, on screen and in the model. */
  const arrive = (): void => { for (const c of list()) if (at(c.name) === undefined) { c.oklch = { ...c.oklch, h: ++hue }; now.set(++id, { name: c.name, hue }); } store.rebuild(); };
  const leave = (): void => { for (const [k, c] of [...now]) if (!list().some((x) => x.name === c.name)) { now.delete(k); shown = shown?.map((s) => (s === k ? 'primary' : s)) ?? null; } };
  const drawn = (): (number | 'primary')[] => { const g = S().gradients; return Array.isArray(g) ? g[0]!.stops.map((s) => (s.palette === 'primary' ? 'primary' : list().find((c) => c.name === s.palette)?.oklch.h ?? -1)) : []; };
  const looks = (stops: readonly Stop[]): (number | 'primary')[] => stops.map((s) => (s === 'primary' || !now.has(s) ? 'primary' : now.get(s)!.hue));
  const same = (a: readonly unknown[], b: readonly unknown[]): boolean => JSON.stringify(a) === JSON.stringify(b);
  /** The stops as turning Gradients on would draw them now, with nothing changed by looking. */
  const peek = (): (number | 'primary')[] => { const was = S().gradients; if (was === false) setGradientsOn(true); const d = drawn(); if (was === false) S().gradients = false; return d; };

  const ops: Record<string, () => string | null> = {
    'add a color': () => { if (now.size > COLORS + 3) return null; const n = P.addBrandColor(); arrive(); return n; },
    'add a brand': () => { if (now.size > COLORS + 3 || FB.addedBrands().length > 2) return null; const s = FB.addBrandCopy('Prism3'); if (s === null) return null; arrive(); return s; },
    'rename a color': () => {
      if (!now.size) return null;
      const [k, c] = pick([...now]), to = pick(['blue', 'light-blue', 'sky', 'accent3', 'accent4', 'brand-2-blue']);
      if (FB.addedBrands().some((b) => c.name.startsWith(`${b}-`)) || P.renameBrandColor(list().findIndex((x) => x.name === c.name), to) !== null) return null;
      store.rebuild(); const was = c.name; now.get(k)!.name = to; return `${was} to ${to}`;
    },
    'rename a brand': () => {
      const bs = FB.addedBrands(); if (!bs.length) return null;
      const from = pick(bs), to = pick(['Brand 2', 'Brand 2', 'Brand 2 Light', 'Brand 2 Light', 'Brand 2 Light Light', 'Summer', 'Brand 3']), order = list().map((c) => at(c.name)!);
      const got = FB.renameBrand(from, to, 'Prism3'); if (got.slug === from) return null;
      // A rename leaves the colors in their order, so the place says which is which.
      store.rebuild(); list().forEach((c, i) => { now.get(order[i]!)!.name = c.name; }); return `${from} to ${got.slug}`;
    },
    'remove a color': () => {
      if (!now.size) return null; const c = pick([...now.values()]).name;
      if (FB.addedBrands().some((b) => c.startsWith(`${b}-`)) || P.removeBrandColor(list().findIndex((x) => x.name === c)) !== null) return null;
      store.rebuild(); leave(); return c;
    },
    'remove a brand': () => {
      const bs = FB.addedBrands(); if (!bs.length) return null;
      const b = pick(bs), before = { now: copy(now), shown: shown && [...shown] }, keep = store.editWithUndo(b, () => FB.removeBrand(b)); if (!keep) return null;
      leave();
      if (rnd(2)) return b;
      const mid = out && rnd(2) ? ops['the update finishes']!() : null;
      store.restoreInput(keep.input, keep.provenance, keep.lastGood, true);
      now.clear(); for (const [k, c] of before.now) now.set(k, c); shown = before.shown;
      return `${b}${mid === null ? '' : ', the update finishes'}, Undo remove`;
    },
    recolor: () => { if (!now.size) return null; const c = pick([...now.values()]); P.setBrandColor(list().findIndex((x) => x.name === c.name), '#336699'); list().find((x) => x.name === c.name)!.oklch.h = c.hue = ++hue; return c.name; },
    'draw a gradient': () => {
      const ks = [...now.keys()]; if (ks.length < 2) return null;
      const stops = [pick(ks), pick(ks)];
      S().gradients = [{ name: 'dawn', stops: stops.map((k, i) => ({ palette: now.get(k)!.name, step: 600, position: i })) }] as never;
      shown = stops; return stops.map((k) => now.get(k)!.name).join(' ');
    },
    'set aside': () => { if (!shown) return null; setGradientsOn(false); aside = shown; shown = null; return ''; },
    'switch on': () => { if (shown || !aside) return null; setGradientsOn(true); shown = aside.map((s) => (s !== 'primary' && now.has(s) ? s : 'primary')); return ''; },
    'post an update': () => { if (out) return null; store.rebuild(); out = { land: store.modesPosted(), input: structuredClone(S()), colors: copy(now) }; return ''; },
    'the update finishes': () => { if (!out) return null; file = { input: out.input, colors: out.colors, ours: true }; out.land('written'); out = null; return ''; },
    'the update stops part-way': () => { if (!out) return null; out.land('part'); out = null; return ''; },
    save: () => { if (out) return null; ops['post an update']!(); return ops['the update finishes']!(); },
    // Another window opened the same file, and saves its own edit: a rename, a swap of two names, a recolor or a removal.
    'another window saves': () => {
      const b = structuredClone(file.input), colors = copy(file.colors), cs = b.brandColors ?? []; if (cs.length < 2 || Array.isArray(b.gradients)) return null;
      const how = rnd(4);
      const own = cs.filter((c) => !Object.values(b.modePalettes ?? {}).some((m) => Object.values(m ?? {}).includes(c.name))); if (how % 2 && own.length < 2) return null;
      const from = how % 2 ? own : cs, x = pick(from), y = pick(from.filter((c) => c !== x)), kx = [...colors].find(([, c]) => c.name === x.name)![0], ky = [...colors].find(([, c]) => c.name === y.name)![0];
      if (how === 0) { [x.oklch, y.oklch] = [y.oklch, x.oklch]; colors.get(kx)!.name = y.name; colors.get(ky)!.name = x.name; }
      else if (how === 1) { x.name = `${x.name}-x`; colors.get(kx)!.name = x.name; }
      else if (how === 2) { x.oklch.h = colors.get(kx)!.hue = ++hue; }
      else { b.brandColors = cs.filter((c) => c !== x); colors.delete(kx); y.name = x.name; colors.get(ky)!.name = y.name; }
      try { assertEngineTakes(b); } catch { return null; }
      file = { input: b, colors, ours: false }; return ['swaps two names', 'renames', 'recolors', 'removes one and gives another its name'][how]!;
    },
    Reset: () => {
      const before = { now: copy(now), shown: shown && [...shown] }, saw = aside && peekAside(), ours = file.ours;
      const undo = store.resetToSaved(structuredClone(file.input), 'x');
      const wasFile = file;
      now.clear(); for (const [k, c] of copy(file.colors)) now.set(k, c);
      shown = null; file = { ...file, ours: true };
      if (Array.isArray(file.input.gradients)) {   // the save's own gradient, which nothing set aside replaces
        shown = file.input.gradients[0]!.stops.map((s) => at(s.palette) ?? 'primary'); aside = null;
      } else if (aside) {
        const got = peek(), want = looks(aside), fell = undo?.fell?.includes('dawn') ?? false;
        got.forEach((g, i) => {
          if (g !== want[i] && g !== 'primary') fail('never another color', `stop ${i + 1} is hue ${g}, want ${want[i]}`);
          if (g !== want[i] && g === 'primary' && !fell) fail('said', `stop ${i + 1} fell to primary from ${want[i]} and the Reset said nothing`);
          if (want[i] === 'primary' && saw![i] !== 'primary' && !fell) fail('said', `stop ${i + 1} went from hue ${saw![i]} to primary and the Reset said nothing`);
          if (ours && g !== want[i]) fail('right in one window', `stop ${i + 1} is ${g}, want ${want[i]}`);
          did[g === want[i] ? 'right' : 'fell'] = (did[g === want[i] ? 'right' : 'fell'] ?? 0) + 1;
          if (g !== want[i]) aside![i] = 'primary';
        });
        if (!ours) { // a color Studio can't match is a new one from here on
          aside = aside.map((s, i) => (got[i] === 'primary' ? 'primary' : s));
        }
      }
      if (undo && rnd(3) === 0) {
        store.restoreInput(undo.input, undo.provenance, undo.lastGood, true);
        now.clear(); for (const [k, c] of before.now) now.set(k, c); shown = before.shown; aside = asideWas; file = wasFile;
        return 'then Undo reset';
      }
      return '';
    },
  };
  let asideWas: Stop[] | null = null;
  const peekAside = (): (number | 'primary')[] => { asideWas = [...aside!]; return looks(aside!); };
  const names = Object.keys(ops), often = [...names, 'save', 'save', 'save', 'Reset', 'set aside', 'set aside', 'switch on', 'rename a brand', 'rename a brand', 'rename a brand',
    'rename a brand', 'rename a color', 'rename a color', 'rename a color', 'remove a color', 'remove a color', 'remove a brand', 'post an update', 'post an update', 'the update finishes', 'the update finishes',
    'the update stops part-way', 'the update stops part-way', 'another window saves', 'another window saves', 'recolor'];
  for (let i = 0; i < STEPS; i++) {
    // Each run draws a gradient and sets it aside, before its other steps or among them.
    const op = i === 0 ? 'draw a gradient' : i === 1 && rnd(3) || i === STEPS - 2 ? 'set aside' : i === STEPS - 1 ? 'Reset' : pick(often); if (op === 'Reset') asideWas = aside && [...aside];
    const done = ops[op]!(); if (done === null) continue;
    did[op] = (did[op] ?? 0) + 1; steps.push(done ? `${op} (${done})` : op);
    if (one !== null) console.log(`  ${steps.at(-1)}  → on screen ${JSON.stringify([...now.values()].map((c) => `${c.name}:${c.hue}`))}, drawn ${JSON.stringify(shown ? drawn() : aside ? peek() : [])}`);
    if (store.lastError !== null) fail('the engine takes it', store.lastError);
    if (!same(list().map((c) => `${c.name}:${c.oklch.h}`).sort(), [...now.values()].map((c) => `${c.name}:${c.hue}`).sort())) throw new Error(`the model lost the brand: seed ${seed} after ${steps.join(', ')}`);
    const stops = shown ?? aside; if (stops && !same(shown ? drawn() : peek(), looks(stops))) { fail('the switch and Undo', `the stops are ${JSON.stringify(shown ? drawn() : peek())}, want ${JSON.stringify(looks(stops))}`); return; }
  }
};

const t0 = Date.now();
for (let s = from; s <= (to ?? from); s++) run(s);
let executed = 0, failed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
console.log(`\nGradients set aside, in ${(to ?? from) - from + 1} generated orders (${Date.now() - t0} ms): ${JSON.stringify(did)}`);
for (const [rule, found] of Object.entries(bad)) ok(!found.length, `#4472 orders, ${rule}${found.length ? ` (${found.length}): ${found.sort((a, b) => a.length - b.length)[0]}` : ''}`);
if (one === null) ok(['add a color', 'add a brand', 'rename a color', 'rename a brand', 'remove a color', 'remove a brand', 'recolor', 'set aside', 'switch on', 'save', 'post an update', 'the update stops part-way', 'another window saves', 'Reset', 'right', 'fell'].every((k) => (did[k] ?? 0) >= 2), '#4472 orders, each kind of step ran at least twice');
console.log(`\n${executed - failed}/${executed} reset-orders assertions passed.`);
if (failed) process.exit(1);
