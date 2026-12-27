/**
 * EVERY PART FITS THE BOX THAT HOLDS IT, MEASURED ON EVERY BUILT COMPONENT (#6200).
 *
 * Figma doesn't clip a frame by default, so a child larger than its cell draws past it and nothing says so. The audit of
 * 2026-12-23 found two in real Figma: List item's 32px icon in a cell 27 tall, and Switch row's 32px control in one 21 tall.
 *
 * This builds every component through the real executor into the stand-in, at the default brand's own px
 * and again at the spacious density, where controls outgrow their lines (`layout-file.ts`), and compares each visible part in the flow with the room inside its parent:
 *
 *  ── every part ── one more than half a pixel larger, on an axis its parent doesn't stretch it across, is named by component
 *     and layer path. A parent that clips is skipped: it cuts what doesn't fit, on purpose. `ON_PURPOSE` names the parts that
 *     may, each with its reason, and one no longer found is stale.
 *  ── held ── a switch taller than its cell stays inside its row, at each size and density, so the switches of two rows in
 *     a column never touch. The numbers are the engine's own tokens, built at each density.
 *  ── list item ── an icon item's icon is inside the item and centered on the text's first line, at every size.
 *
 * INDEPENDENCE (docs/34). The boxes are what the stand-in lays out from the built layers; no definition says it overhangs.
 * LIMITS: a part out of the flow (a focus ring, a pinned bar) takes no cell and is not judged. The text is the default text.
 */
import { applySpacingDensity, componentDefs } from '@prism3/engine/components';
import { brandTheme, buildTree, type BrandInput } from '@prism3/engine';
import { file, kidsOf, named, projected, setOf } from './layout-file';
import type { Node } from './component-shim';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const EPS = 0.5;
const N = (v: unknown): number => (typeof v === 'number' ? v : 0);
const pad = (n: Node, k: string): number => (n.boundVariables as Record<string, { value?: number }>)[k]?.value ?? N(n[k]);
const say = (v: number): number => Math.round(v * 10) / 10;

/** The parts that may be larger than their box, by component and layer path, each with its reason. */
const ON_PURPOSE: Readonly<Record<string, string>> = {
  'switch-row/controlCell/control': 'the cell is one line tall so the switch centers on the text without making the row taller; `held` below keeps it inside the row',
  'banner/closeCell/closeLine': 'an invisible line of text that puts Close on the message\'s first line; nothing of it is drawn',
  'slider/field/control/track/thumb': 'the thumb rides on a track 2 to 6px tall',
  'slider/field/control/track/thumbMin': 'the thumb rides on a track 2 to 6px tall',
  'number-input/control/steppers/decrementSpan/decrementCell/decrement': 'the cell is as wide as a field\'s icon so the button centers on the icons above and below it; it reaches 1 or 2px past each side, inside the field\'s padding',
  'number-input/control/steppers/incrementCell/increment': 'the cell is as wide as a field\'s icon so the button centers on the icons above and below it; it reaches 1 or 2px past each side, inside the field\'s padding',
  'choice-tile-group/descriptionCell/description': 'the text starts 4px above its box, to sit 4px under the question (#6509); `test-choice-group-description.ts` holds both spaces',
  '_slider-thumb/pressHalo': 'the halo is drawn around the thumb, and takes no room',
};

const f = file();
for (const d of projected) await f.add(d);
const roomy = file('spacious');
for (const d of projected) await roomy.add(d);
for (const [label, { page }] of [['the default brand', f], ['spacious', roomy]] as const) {
  let members = 0, cells = 0;
  const found = new Map<string, string>();
  for (const d of projected) for (const m of kidsOf(setOf(page, d.id))) {
    members++;
    const walk = (n: Node, path: string): void => {
      if (n.type === 'INSTANCE') return;
      const row = n.layoutMode === 'HORIZONTAL';
      const w = N(n.width) - pad(n, 'paddingLeft') - pad(n, 'paddingRight'), h = N(n.height) - pad(n, 'paddingTop') - pad(n, 'paddingBottom');
      for (const c of kidsOf(n)) {
        const here = path ? `${path}/${String(c.name)}` : String(c.name);
        if ((row || n.layoutMode === 'VERTICAL') && n.clipsContent !== true && c.visible !== false && c.layoutPositioning !== 'ABSOLUTE') {
          cells++;
          // An axis the parent gives the child is the parent's own size, never larger.
          const givenW = row ? c.layoutGrow === 1 : c.layoutAlign === 'STRETCH', givenH = row ? c.layoutAlign === 'STRETCH' : c.layoutGrow === 1;
          const key = `${d.id}/${here}`;
          if (((!givenW && N(c.width) > w + EPS) || (!givenH && N(c.height) > h + EPS)) && !found.has(key))
            found.set(key, `${String(m.name)}: ${say(N(c.width))}×${say(N(c.height))} in ${say(w)}×${say(h)}`);
        }
        walk(c, here);
      }
    };
    walk(m, '');
  }
  const bad = [...found].filter(([k]) => !(k in ON_PURPOSE)).map(([k, v]) => `${k} (${v})`);
  const stale = Object.keys(ON_PURPOSE).filter((k) => !found.has(k));
  ok(members > 1000 && cells > 1000, `premise: ${label}: every component is built and read back (${members} members, ${cells} parts in a box)`);
  ok(bad.length === 0, `#6200 cell fit, ${label}: no part is larger than the box that holds it, but the ones on purpose (${bad.length} — ${bad.join(' | ') || 'none'})`);
  ok(stale.length === 0, `#6200 cell fit, ${label}: every part on purpose is still found (stale: ${stale.join(', ') || 'none'})`);
}

// ── A SWITCH STAYS INSIDE ITS ROW ──
{
  const off: string[] = [];
  const read: string[] = [];
  for (const density of ['compact', 'comfortable', 'spacious'] as const) {
    const root = Object.values(buildTree(brandTheme({ id: 'fit', root: 'fit', density, modes: ['light'], primary: { l: 0.55, c: 0.15, h: 262 }, neutral: { hue: 262, chroma: 0.006, auto: true } } as unknown as BrandInput)).tree as Record<string, unknown>)[0];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- a DTCG tree walked by path
    const px = (ref: string): number => (ref.split('.').reduce((n: any, k) => n?.[k], root) as any)?.$extensions?.prism3?.px;
    const t = applySpacingDensity(componentDefs.find((d) => d.id === 'switch-row')!, density).tokens as Record<string, string>;
    for (const size of ['small', 'medium']) {
      const v = (k: string): number => px(t[`size.${size}.${k}`]);
      const row = Math.max(v('min-height'), v('control-box') + 2 * v('pad-y'));
      read.push(`${density} ${size} ${v('control')} in ${row}`);
      if (!(v('control') <= row)) off.push(`${density} ${size}: a ${v('control')} switch in a row ${row} tall`);
    }
  }
  ok(read.length === 6 && off.length === 0, `#6200 held: a switch taller than its one-line cell stays inside its row at each size and density (${off.join(' | ') || read.join(', ')})`);
}

// ── LIST ITEM ──
{
  const off: string[] = [];
  let icons = 0;
  for (const m of kidsOf(setOf(f.page, 'list-item'))) {
    if (!/type=icon/.test(String(m.name))) continue;
    icons++;
    const cell = named(m, 'markerBox')!, icon = named(m, 'icon')!, box = named(m, 'textCell'), label = named(m, 'title')!;
    const iconMid = pad(cell, 'paddingTop') + (N(cell.height) - pad(cell, 'paddingTop')) / 2, lineMid = (box ? pad(box, 'paddingTop') : 0) + N(label.height) / 2;
    if (N(m.height) < N(icon.height) - 0.01) off.push(`${String(m.name)}: the item is ${say(N(m.height))} tall around a ${N(icon.height)} icon`);
    if (Math.abs(iconMid - lineMid) > 0.01) off.push(`${String(m.name)}: the icon's middle is at ${say(iconMid)}, the line's at ${say(lineMid)}`);
  }
  ok(icons === 4 && off.length === 0, `#6200 list item: at all ${icons} sizes the icon is inside its item and centered on the text's line (${off.join(' | ') || 'none off'})`);
}

console.log(failed ? `\n❌ ${failed} FAILED — ${executed} assertions executed` : `\n✅ cell fit: ALL PASS — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
