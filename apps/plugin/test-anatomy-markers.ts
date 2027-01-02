/**
 * WHERE THE ANATOMY'S NUMBERS LAND (#6847): on every component that has an Anatomy, laid out (`sheet-layout.ts`), no disc and no
 * leader crosses any words, a control or another marker, and every dot is on something its part draws. What is in the way is read
 * here from the drawing itself, and never asked of `part-markers.ts`. Each failure names the component, the number, its part and
 * what it crosses. Then the placing alone, on boxes typed by hand.
 *
 *   npx tsx apps/plugin/test-anatomy-markers.ts
 *
 * Mutations, each failing the line named:
 *   nothing drawn is in a leader's way (`others` empty)                 → `clear/dialog`, `clear/text-field`, …; `route/…`
 *   end a leader at a text's box and not at its words (`wordsOf`)       → `clear/text-field`: 8 points at empty space
 *   never turn a leader                                                 → `clear/counter`, `clear/slider`, `route/turns`
 *   leave the other markers out of what is in the way                   → `clear/card-row`: 6 meets the marker of part 7
 *   leave the right gutter's room out                                   → `clear/choice-tile-group`: its disc is outside its frame
 *   `USAGE_FORMAT` left at 1                                            → `#6847 due/…` in `test-usage-place.ts`
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { componentDefs } from '@prism3/engine/components';
import { wholeFile } from './docs-shim';
import { setInDocs } from './plan-set';
import { layOut } from './sheet-layout';
import { leadsPanel } from './src/doc-panel';
import { ensureDocsParts, stagePart } from './src/docs-parts';
import { routeMarks, type Box, type Thing } from './src/part-markers';
import { planUsage } from './src/usage-plan';
import { drawUsage } from './src/usage-sheet';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
let failed = 0, count = 0;
const ok = (cond: boolean, label: string, why = ''): void => { count++; if (cond) console.log(`  ✓ #6847 ${label}`); else { failed++; console.error(`  ✗ #6847 ${label}${why ? `\n      ${why}` : ''}`); } };
const is = (got: unknown, want: unknown, label: string): void => { const g = JSON.stringify(got), w = JSON.stringify(want); ok(g === w, label, `want ${w}\n      got  ${g}`); };
const HERE = dirname(fileURLToPath(import.meta.url));
const names = (id: string): string => componentDefs.find((d) => d.id === id)?.name ?? id;

/** Two boxes that share more than a hair. `by` below 0 lets them stand that far apart. */
const meets = (a: Box, b: Box, by = 0.5): boolean => a.x < b.x + b.width - by && b.x < a.x + a.width - by && a.y < b.y + b.height - by && b.y < a.y + a.height - by;
const holds = (a: Box, b: Box): boolean => a.x <= b.x + 0.5 && a.y <= b.y + 0.5 && a.x + a.width >= b.x + b.width - 0.5 && a.y + a.height >= b.y + b.height - 0.5;
const box = (n: Any): Box => n.absoluteBoundingBox;
const paint = (n: Any): boolean => [n.fills, n.strokes].some((all) => Array.isArray(all) && all.some((p: Any) => p.visible !== false && p.opacity !== 0));
/** What a person sees in a drawing: its words, and every layer with a color, each with the layers it is in. */
interface Seen { node: Any; up: Any[]; words: boolean; box: Box }
const seenIn = (n: Any, up: Any[] = [n]): Seen[] => (n._kids as Any[]).flatMap((c): Seen[] => {
  if (c.visible === false || c.opacity === 0) return [];
  if (c.type === 'TEXT') return String(c.characters).trim() ? [{ node: c, up, words: true, box: c.absoluteRenderBounds }] : [];
  return [...(paint(c) ? [{ node: c, up, words: false, box: box(c) }] : []), ...seenIn(c, [...up, c])];
});
const findIn = (n: Any, name: string): Any => { for (const c of n._kids) { const hit = c.name === name ? c : findIn(c, name); if (hit) return hit; } return undefined; };

/** A part that draws nothing by itself, so its dot is on its box: typed here, so one more is a decision. */
const DRAWS_NOTHING = new Set([
  'banner body content',                              // a slot with nothing in it
  'card-number-field cardMark', 'sign-in-button mark', 'wallet-button container', 'wallet-button mark',   // a mark this host leaves out (`plan-set.ts`)
  'badge dot', 'progress rest', 'progress lead', 'slider spaceStart', 'slider spaceEnd',
]);
const nothing = new Set<string>();

/** What is wrong with the numbers of one component's Anatomy. */
const wrongIn = (id: string, frame: Any, marks: readonly { n: number; part: string; path: string[]; container: boolean }[]): string[] => {
  const out: string[] = [], drawn: number[] = [];
  for (const room of frame.findAll((n: Any) => n.name === 'Numbered')) {
    const spec = room.findAll((n: Any) => n.name === 'specimen')[0], groups = room._kids.filter((n: Any) => /^part \d+$/.test(n.name)), all = seenIn(spec);
    const of = (g: Any, name: string): Box[] => g._kids.filter((n: Any) => n.name === name).map(box);
    for (const g of groups) {
      const m = marks.find((x) => `part ${x.n}` === g.name)!, part = m.path.reduce((at: Any, step) => findIn(at, step), spec), who = `${m.n} (${m.part})`;
      const discs = of(g, 'marker'), leader = of(g, 'leader'), dots = of(g, 'end');
      drawn.push(m.n);
      if (discs.length !== 1 || dots.length !== 1 || !leader.length || leader.length > 2) { out.push(`${who}: ${discs.length} discs, ${leader.length} lines, ${dots.length} dots`); continue; }
      const [disc] = discs, [dot] = dots, body = [disc, ...leader];
      for (const s of all) {
        // Its own part, what is in it, a rule a line may cross, and what the part lies on.
        if (s.node === part || s.up.includes(part)) continue;
        if (!s.words && (Math.min(s.box.width, s.box.height) <= 2 || holds(s.box, box(part)))) continue;
        if (body.some((b) => meets(b, s.box))) out.push(`${who} crosses ${s.words ? `the words “${s.node.characters}”` : s.node.name}`);
      }
      for (const o of groups) if (o !== g && body.some((b) => o._kids.some((k: Any) => meets(b, box(k), 0.2)))) out.push(`${who} meets the marker of ${o.name}`);
      if (meets(disc, box(spec))) out.push(`${who}: its disc is on the example`);
      if (!holds(box(room), disc)) out.push(`${who}: its disc is outside its frame`);
      if (dot.width !== 4 || dot.height !== 4) out.push(`${who}: its dot is ${dot.width} by ${dot.height}`);
      const mine = [...(paint(part) ? [box(part)] : part.type === 'TEXT' ? [part.absoluteRenderBounds] : []), ...all.filter((s) => s.up.includes(part)).map((s) => s.box)];
      if (!mine.length) nothing.add(`${id} ${m.part}`);
      // A container is marked on its own edge, which its first layer can stand back from.
      if (![...(m.container || !mine.length ? [box(part)] : mine)].some((b) => meets(dot, b, -1.5))) out.push(`${who} points at empty space`);
      const at = { x: dot.x + 2, y: dot.y + 2 };
      if (!leader.some((l) => meets(l, { ...at, width: 0, height: 0 }, -1))) out.push(`${who}: its leader doesn’t reach its dot`);
      for (const n of [...g._kids]) if (n.strokes?.length || n.effects?.length || n.fills?.[0]?.boundVariables) out.push(`${who}: ${n.name} has a stroke, an effect or a brand’s color`);
    }
  }
  const lost = marks.filter((m) => drawn.filter((n) => n === m.n).length !== 1);
  if (lost.length) out.push(`not drawn once: ${lost.map((m) => m.n).join(', ')}`);
  return [...new Set(out)];
};

const leads = componentDefs.filter((d) => leadsPanel(d.id));
let asked = 0, numbers = 0, turned = 0;
// Two brands' sizes, and a narrow and a wide face, so no place is right for one width of words only.
for (const [brand, advance] of [['harbor', 0.5], ['aurora', 0.62]] as const) {
  const host = wholeFile((f) => JSON.parse(readFileSync(join(HERE, '../../packages/engine/out/figma', brand, f), 'utf8')));
  const page = host.page('Components'), parts = host.page('↳ File Components');
  host.current = page;
  await ensureDocsParts(host.api, parts, [stagePart]);
  for (const def of leads) {
    const whole = planUsage(def, { names }), section = whole.sheets.flatMap((s) => s.sections).find((s) => s.id === 'anatomy');
    if (!section?.marks?.length) continue;
    const set = setInDocs(host, page, def.id, (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>)[brand]);
    // A glyph's outline, which Figma holds as a layer of its own color.
    for (const n of set.findAll((x: Any) => x._own.svg)) n._own.fills = n._own.svgInk;
    const d = await drawUsage(host.api, parts, set, { ...whole, sheets: [{ id: 'overview', notes: [], sections: [{ ...section, rows: [] }] }] }, { modes: new Map(), links: {}, brand: null });
    const frame = d.frame as Any, rooms = frame.findAll((n: Any) => n.name === 'Numbered'), lay = (): void => { for (const r of rooms) layOut(r, advance); };
    // Twice: the first pass makes the gutters' room, which Figma lays out by itself.
    lay(); await d.mark();
    for (const g of frame.findAll((n: Any) => /^part \d+$/.test(n.name))) g.remove();
    lay(); await d.mark(); lay();
    const wrong = wrongIn(def.id, frame, section.marks);
    ok(!wrong.length, `clear/${def.id}, ${brand}: ${section.marks.length} numbers, none across words, a control or another marker, each on its part`, wrong.join('\n      '));
    turned += frame.findAll((n: Any) => /^part \d+$/.test(n.name) && n._kids.filter((k: Any) => k.name === 'leader').length > 1).length;
    asked++; numbers += section.marks.length;
    set.remove(); frame.remove();
  }
}
// Written when 47 components had one: one added since is asked too, without this line moving.
ok(asked >= 90, `every/each component with an Anatomy is asked, in both brands (${asked})`);
is([...nothing].filter((x) => !DRAWS_NOTHING.has(x)), [], 'every/the parts that draw nothing are the ones known');
// A turn is for a part with no straight way in, so it stays rare.
ok(turned > 0 && turned <= numbers * 0.04, `every/a leader turns only where nothing straight is clear (${turned} of ${numbers})`);

// ── the placing alone, on boxes typed by hand ──
{
  const b = (x: number, y: number, width: number, height: number): Box => ({ x, y, width, height });
  const P = b(100, 100, 400, 200);
  const at = (land: Box, things: Thing[], more: { container?: boolean; outer?: boolean; drawn?: Box[] } = {}): Any => { const r = routeMarks(P, [{ land, container: false, ...more }], things)[0]; return [r.side, r.at, r.end.x, r.end.y, r.clear]; };
  is(at(b(120, 120, 80, 20), []), ['top', 60, 60, 20, true], 'route/a part in the top half: from above, at its middle');
  is(at(b(120, 260, 80, 20), []), ['bottom', 60, 60, 180, true], 'route/one in the lower half: from below');
  is(at(b(100, 100, 400, 200), [], { container: true, outer: true }), ['left', 192, 0, 192, true], 'route/the outermost container: from the left, near its bottom corner');
  is(at(b(120, 160, 80, 20), [{ box: b(120, 120, 60, 20), text: true }]).slice(0, 2), ['top', 90], 'route/words above it: past their end, with room kept');
  is(at(b(120, 160, 80, 20), [{ box: b(120, 120, 300, 20), text: true }])[0], 'bottom', 'route/words above all of it: from below');
  is(at(b(120, 160, 80, 20), [{ box: b(120, 120, 300, 20), text: true }, { box: b(100, 220, 400, 40) }])[0], 'left', 'route/a control below it too: from the left');
  is(at(b(120, 160, 80, 20), [{ box: b(110, 110, 380, 180) }])[0], 'top', 'route/what holds it is no obstacle');
  // Things on all four sides, with a space between the words above and the row it is in.
  const round: Thing[] = [{ box: b(100, 110, 400, 20), text: true }, { box: b(100, 160, 100, 20) }, { box: b(400, 160, 100, 20) }, { box: b(100, 220, 400, 40) }];
  is(at(b(280, 160, 40, 20), round), ['left', 45, 200, 60, true], 'route/turns: a part with others on every side is reached through the space between them');
  is(at(b(280, 160, 40, 20), [{ box: b(100, 100, 400, 58) }, { box: b(100, 160, 178, 20) }, { box: b(322, 160, 178, 20) }, { box: b(100, 182, 400, 118) }]).pop(), false, 'route/nothing clear: it says so');
  // Banner's content and text column share one box beside its icon, and the second one's line used to run through the icon (#5047).
  {
    const icon = b(116, 116, 24, 24), text = b(152, 116, 300, 52), pair = routeMarks(b(100, 100, 400, 84), [{ land: text, container: true }, { land: text, container: true }], [{ box: icon }, { box: b(152, 116, 200, 52), text: true }]);
    ok(pair.every((r) => r.clear && (r.side !== 'left' || r.at >= 44)) && pair[0].side === 'left' && pair[1].side === 'right', 'route/#5047 two parts that share a box beside an icon: one from the left, under the icon, and one from the right', JSON.stringify(pair));
  }
  is(at(b(120, 260, 360, 20), [], { drawn: [b(120, 260, 100, 20), b(380, 260, 100, 20)] })[1], 116, 'route/a row with a space in its middle: on what is drawn, and not on the space');
}
console.log(`    ${asked} drawings, ${numbers} numbers, ${turned} with a turn`);
console.log(failed ? `\n${failed} FAILED of ${count}` : `\n✅ ALL PASS — ${count} assertions executed`);
if (failed) process.exit(1);
