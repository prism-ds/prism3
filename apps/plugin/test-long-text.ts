/**
 * LONG TEXT WRAPS INSIDE ITS COMPONENT, MEASURED ON EVERY BUILT COMPONENT (#6199).
 *
 * The house rule is that text wraps (#1758). In Figma a text layer that hugs its width never does: it runs past whatever holds
 * it. The audit of 2026-12-23 read a 60-character label running out of Banner, three option rows and Segment.
 *
 * This builds every component through the real executor into the stand-in (`layout-file.ts`), gives each variant its smallest
 * width as a designer would, types 60 characters into every text the content model says wraps or grows, and reads the text back:
 *
 *  ── every text ── one wider than the component is named by component and layer path. `ONE_LINE` names the labels that stay on
 *     one line in Figma, each with its reason, and one that no longer does is stale.
 *  ── banner ── at its 320 minimum the body stays inside the banner and takes several lines, on every variant.
 *
 * INDEPENDENCE (docs/34). Which texts wrap is the content model's own statement. Whether they do is what the stand-in lays out
 * from the built layers. The smallest width is the root's `minWidth`, else the width it is built at.
 * LIMITS: a text inside a nested component is judged in that component. The stand-in counts 6px a letter.
 */
import type { ComponentDef } from '@prism3/engine/components';
import { file, kidsOf, named, projected, setOf } from './layout-file';
import type { Node } from './component-shim';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const LONG = 'This label is sixty characters long, so it has to wrap here.';
const EPS = 0.5;
const N = (v: unknown): number => (typeof v === 'number' ? v : 0);

const HUGS = 'the component is as wide as its label in Figma, and wraps it in code';
const ROW = 'the row hugs its label in Figma (#4473, owner decision A) and wraps it in code; a long one is asked on #6199 (Q6199.1)';
/** The labels that stay on one line in Figma, by component and layer path, each with its reason. */
const ONE_LINE: Readonly<Record<string, string>> = {
  'button/label': HUGS, 'button-destructive/label': HUGS, 'button-neutral/label': HUGS, 'toggle-button/label': HUGS,
  'badge/label': HUGS, 'tag/content/labelCheck/label': HUGS, 'link/label': HUGS, 'breadcrumb-item/label': HUGS,
  'tab-item/content/labelBox/label': 'one line by contract: a tab list scrolls rather than wraps',
  'checkbox-row/content/textStack/label': ROW, 'radio-row/content/textStack/label': ROW, 'switch-row/textStack/label': ROW,
  'segmented-control-segment/indicator/content/labelBox/label': 'one line: the control becomes a select when labels stop fitting; what Figma shows is asked on #6199 (Q6199.2)',
};

/** Sets a variant to a width, as a designer resizing an instance does. */
const setWidth = (m: Node, w: number): void => {
  m[m.layoutMode === 'HORIZONTAL' ? 'primaryAxisSizingMode' : 'counterAxisSizingMode'] = 'FIXED';
  (m.resize as (w: number, h: number) => void)(w, N(m.height));
};

const f = file();
for (const d of projected) await f.add(d);
const found = new Map<string, string>();
let texts = 0;
for (const d of projected as ComponentDef[]) {
  const wraps = Object.entries(d.figmaProperties?.texts ?? {})
    .filter(([k]) => ['wrap', 'grow'].includes(String((d.contentModel?.[k] as { overflow?: string } | undefined)?.overflow))).map(([, t]) => t.part);
  if (!wraps.length) continue;
  const root = d.anatomy!.parts[d.anatomy!.root] as { placementWidth?: number; minWidth?: number };
  for (const m of kidsOf(setOf(f.page, d.id))) {
    const w = root.minWidth ?? root.placementWidth ?? N(m.width);
    setWidth(m, w);
    const walk = (n: Node, path: string): void => {
      for (const c of kidsOf(n)) {
        if (c.type === 'INSTANCE') continue;
        const here = path ? `${path}/${String(c.name)}` : String(c.name);
        if (c.type === 'TEXT' && wraps.includes(String(c.name)) && c.visible !== false) {
          texts++;
          c.characters = LONG;
          const key = `${d.id}/${here}`;
          if (N(c.width) > w + EPS && !found.has(key)) found.set(key, `${String(m.name)}: ${Math.round(N(c.width))} wide in ${Math.round(w)}`);
        }
        walk(c, here);
      }
    };
    walk(m, '');
  }
}
const bad = [...found].filter(([k]) => !(k in ONE_LINE)).map(([k, v]) => `${k} (${v})`);
const stale = Object.keys(ONE_LINE).filter((k) => !found.has(k));
ok(LONG.length === 60 && texts > 1000, `premise: ${LONG.length} characters are typed into every text that wraps or grows (${texts} texts)`);
ok(bad.length === 0, `#6199 long text: none runs past its component at its smallest width, but the labels that stay on one line (${bad.length} — ${bad.join(' | ') || 'none'})`);
ok(stale.length === 0, `#6199 long text: every label listed as one line still is (stale: ${stale.join(', ') || 'none'})`);

// ── BANNER ──
{
  const off: string[] = [];
  const members = kidsOf(setOf(f.page, 'banner'));
  for (const m of members) {
    setWidth(m, 320);
    const body = named(m, 'bodyText')!, column = named(m, 'textColumn')!;
    const before = N(body.height);
    body.characters = 'x';
    const line = N(body.height);
    body.characters = LONG;
    if (N(m.width) !== 320 || N(body.width) > N(column.width) + EPS || N(column.width) > 320 || !(before > line + EPS)) off.push(`${String(m.name)}: body ${N(body.width)}×${before} in a ${N(column.width)} column, one line ${line}`);
  }
  ok(members.length === 10 && off.length === 0, `#6199 banner: at 320 wide a 60-character body stays in its column and takes several lines, on all ${members.length} variants (${off.slice(0, 2).join(' | ') || 'none off'})`);
}

console.log(failed ? `\n❌ ${failed} FAILED — ${executed} assertions executed` : `\n✅ long text: ALL PASS — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
