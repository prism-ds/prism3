/**
 * THE ICON SIZE CAP (#5123, owner decision 6 of 2026-12-07): no icon-set glyph is bound or drawn above 56px.
 *
 *   npx tsx packages/engine/lint-icon-cap.ts
 *
 * Prism3's icons are UI icons: one master on a 24-unit grid, drawn at the sizes a control needs. Above about 48–56px a
 * UI icon stops reading as one and starts reading as an illustration, where a different drawing is wanted (Material
 * Symbols' optical sizes stop at 48dp). The owner set the cap at 56px and left the `icon.size` ladder alone (research
 * D1, not D2): `icon.size.2xl` (64) stays, because Avatar binds it for its BOX, never for a glyph. So the cap is held
 * where a glyph is drawn, not on the ladder.
 *
 * ── WHAT IS MEASURED ────────────────────────────────────────────────────────────────────────────────────────
 *
 * Every projected def, every member, every node that draws an icon-set glyph:
 *
 *   · an instance of an icon component (`nestTarget` `icon/<glyph>`: a part whose glyph is in the icon set, #2380);
 *   · a slot that holds one (`INSTANCE_SWAP` whose `swapTarget` is `icon/…`: a leading icon, a close button's glyph);
 *   · the icon set's own glyph (the `icon` def's `GLYPH`).
 *
 * Each node's size is, in order: its literal `glyphPx`; the px its bound width or height variable resolves to in the
 * brand (the larger of the two); for an instance the def does not size itself (checkbox's inset mark), the nearest
 * sized ancestor's px times its `glyphInset`; and for the icon set's own glyph, its artboard. A node with none of these
 * fails as UNMEASURED: a size this gate cannot read is one it would pass.
 *
 * In EVERY example brand (`example-registry.ts`) at EVERY density, because a binding such as Switch's
 * `control.size.md.thumb` moves with density, and a brand's ladder may differ.
 *
 * A glyph a component owns (`component-glyphs.ts`: the spinner, the progress ring, the tooltip arrow, Image's "no
 * image" and "image unavailable" marks) is not an icon and is not capped. Image's 180px marker is one since #5123 (the
 * same decision): it was an instance of `icon/image`, and this gate would fail it if it became one again.
 *
 * ── INDEPENDENCE (docs/34) ────────────────────────────────────────────────────────────────────────────────
 *
 * EXPECTED is `CAP_PX`, typed here from the owner's decision, never read from the ladder (shape 1: a cap derived from
 * the token it caps cannot fail). ACTUAL is the projection the plugin builds and the px the brand's emitted tree
 * gives each bound variable. The scope is held by `MUST_MEASURE`, typed: each kind of glyph node is represented by
 * name, so a walk that silently stopped finding one kind fails instead of reporting a clean run over fewer nodes.
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { componentDefs } from './components/index';
import { figmaAnatomySet, type FigmaNodePlan } from './anatomy-figma';
import { brandTheme } from './theme';
import { buildTree } from './tree';
import { parseDesignMd } from './design-md';
import { EXAMPLE_IDS } from './example-registry';

const HERE = dirname(fileURLToPath(import.meta.url));

/** The owner's cap, in px (#5123, decision 6). Typed, never read from `icon.size`. */
export const CAP_PX = 56;

/** The swap target the plugin passes (`apps/plugin/src/build-deps.ts`), so every icon slot projects as one. */
const SWAP_TARGET = 'icon/placeholder';

/** Each kind of glyph node, represented by one named part (`<def>.<part>`): an instance, a slot, an inset instance, a
 *  density-bound instance, and the set's own glyph. */
const MUST_MEASURE = ['icon.glyph', 'banner.dangerGlyph', 'button.leadingVisual', 'checkbox-control.glyph', 'switch-control.onGlyph', 'avatar.personGlyph'];

const DENSITIES = ['compact', 'comfortable', 'spacious'] as const;

type Brand = { label: string; tree: Record<string, unknown>; root: string };
const brands: Brand[] = [];
for (const name of EXAMPLE_IDS) {
  const input = parseDesignMd(readFileSync(resolve(HERE, 'examples', `${name}.design.md`), 'utf8')).input;
  for (const density of DENSITIES) {
    const built = buildTree(brandTheme({ ...input, density }));
    brands.push({ label: `${name}@${density}`, tree: built.tree as Record<string, unknown>, root: Object.keys(built.tree)[0] });
  }
}
if (brands.length < 9) throw new Error(`lint-icon-cap: ${brands.length} brand build(s), expected every example brand at three densities`);

/** A bound Figma variable (`icon/size/md`) → its px in a brand's emitted tree, or undefined where it has none. */
const pxOf = (b: Brand, variable: string | undefined): number | undefined => {
  if (!variable) return undefined;
  let node: any = b.tree[b.root];
  for (const seg of variable.split('/')) { node = node?.[seg]; if (node === undefined) return undefined; }
  const px = node?.$extensions?.prism3?.px;
  return typeof px === 'number' ? px : undefined;
};

const failures: string[] = [];
const measured = new Map<string, number>();
let nodes = 0;

for (const def of componentDefs) {
  if (!def.figmaProperties) continue;
  let plans;
  // A def that cannot project is a failure, never a skip: "I could not look" is not "I looked and found nothing" (docs/34 shape 9).
  try { plans = figmaAnatomySet(def, { swapTarget: SWAP_TARGET }); } catch (e) { failures.push(`UNPROJECTED ${def.id}: ${(e as Error).message}`); continue; }
  for (const b of brands) {
    for (const plan of plans) {
      const walk = (n: FigmaNodePlan, sized: number | undefined): void => {
        const bw = pxOf(b, n.bound?.width), bh = pxOf(b, n.bound?.height);
        const own = n.glyphPx ?? (bw !== undefined || bh !== undefined ? Math.max(bw ?? 0, bh ?? 0) : undefined);
        const isInstance = typeof n.nestTarget === 'string' && n.nestTarget.startsWith('icon/');
        const isSlot = n.type === 'INSTANCE_SWAP' && typeof n.swapTarget === 'string' && n.swapTarget.startsWith('icon/');
        const isSetGlyph = def.id === 'icon' && n.type === 'GLYPH';
        if (isInstance || isSlot || isSetGlyph) {
          nodes++;
          const px = own
            ?? (isInstance && sized !== undefined ? sized * (typeof n.glyphInset === 'number' ? n.glyphInset : 1) : undefined)
            ?? (isSetGlyph && n.glyphViewBox ? Math.max(...n.glyphViewBox) : undefined);
          const key = `${def.id}.${n.name}`;
          const where = `${key} in ${b.label} at ${JSON.stringify(plan.coord)}`;
          if (px === undefined) failures.push(`UNMEASURED ${where}: draws ${n.nestTarget ?? n.swapTarget ?? 'the icon set\'s glyph'} at no size this gate can read (bound ${JSON.stringify(n.bound ?? {})})`);
          else {
            measured.set(key, Math.max(measured.get(key) ?? 0, px));
            if (px > CAP_PX) failures.push(`OVER THE CAP ${where}: draws ${n.nestTarget ?? n.swapTarget ?? 'the icon set\'s glyph'} at ${px}px${n.glyphPx !== undefined ? ' (a literal glyphPx)' : n.bound?.width ? ` (bound to ${n.bound.width})` : ''}, above the ${CAP_PX}px cap. Bind a smaller rung, or, for art drawn that large, make it a glyph the component owns (component-glyphs.ts).`);
          }
        }
        for (const c of n.children ?? []) walk(c, own ?? sized);
      };
      walk(plan.root, undefined);
    }
  }
}

for (const key of MUST_MEASURE) if (!measured.has(key)) failures.push(`SCOPE NOT REPRESENTED: '${key}' drew no icon glyph this gate measured. If it was removed on purpose, drop it from MUST_MEASURE in the same PR; otherwise a clean run here means nothing.`);

const largest = [...measured.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
console.log(`Icon cap — ${nodes} glyph node(s) across ${measured.size} part(s), ${brands.length} brand build(s), cap ${CAP_PX}px`);
console.log(`  largest: ${largest.map(([k, v]) => `${k} ${v}px`).join(', ')}`);
if (failures.length) {
  const shown = [...new Set(failures)];
  console.error(`\n✗ ${shown.length} icon-cap failure(s):`);
  for (const f of shown.slice(0, 40)) console.error(`  · ${f}`);
  if (shown.length > 40) console.error(`  … and ${shown.length - 40} more`);
  process.exit(1);
}
console.log(`✓ no icon-set glyph is bound or drawn above ${CAP_PX}px`);
