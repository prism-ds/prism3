/**
 * A COMPONENT'S PICTURE, DRAWN FROM ITS LAYOUT PLAN (#5484 round two, PR A). `drawPicture`, `pictureVars` and
 * `pictureSource`, read as data; `test-picture-paint.mjs` measures the same pictures in a browser.
 *
 *   npx tsx test-plan-picture.ts
 *
 * WHAT IT ASSERTS, each failure starting with the name a mutation must produce:
 *   DRAWS     every set draws, in every example brand, at every value of every axis, and every member of every set
 *             draws in the default brand. The count of sets is typed.
 *   NAMED     every custom property a picture reads exists in that brand, in every mode the brand has.
 *   VALUES    every color and size `pictureVars` gives equals the one in the committed Figma emission
 *             (`out/figma/<brand>/`), and every type style and shadow equals its style there. The emission is written by
 *             other code (`emit-figma-*.ts`) from the same theme, so the two are separate derivations (docs/34).
 *   MODE      a mode is an input: Dark's values are Dark's, and a mode the brand doesn't have is refused.
 *   SAFE      a picture is spans and drawings only, holds no `id` a page could trip on, and escapes its words.
 *   ICON      an icon-only button shows an icon, never the library's FPO stand-in.
 *   FONT      a brand's own face leads the family, quoted, with a generic family last.
 *   SETTING   a component setting changes the picture before any file is updated.
 *   MEMBER    a value the set doesn't have is refused by name; a member the set leaves out answers null.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  brandTheme, buildTree, drawPicture, isStandardDesignMd, parseDesignMd, parseStandardDesignMd, pictureVarNames, pictureVars,
  standardToBrandInput, type BrandInput,
} from '@prism3/engine';
import { brandMaterializer, componentDefs, pictureSource, type PictureCoord } from '@prism3/engine/components';

const engine = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'packages', 'engine');
let executed = 0, failed = 0;
const ok = (pass: boolean, name: string): void => { executed++; if (!pass) { failed++; console.error(`✗ ${name}`); } };

const inputs = readdirSync(join(engine, 'examples')).filter((f) => f.endsWith('.design.md')).sort()
  .map((f): [string, BrandInput] => {
    const md = readFileSync(join(engine, 'examples', f), 'utf8');
    return [f.replace('.design.md', ''), isStandardDesignMd(parseStandardDesignMd(md)) ? standardToBrandInput(parseStandardDesignMd(md)).input : parseDesignMd(md).input];
  });
ok(inputs.length === 5, `DRAWS: five example brands were read (${inputs.length})`);
ok(componentDefs.length === 77, `DRAWS: the catalog holds 77 sets (${componentDefs.length}); update this number with the catalog`);

/** Every member's coordinate, by the names the set shows. */
const product = (axes: Record<string, readonly string[]>): PictureCoord[] =>
  Object.entries(axes).reduce<Record<string, string>[]>((acc, [a, vals]) => acc.flatMap((c) => vals.map((v) => ({ ...c, [a]: v }))), [{}]);
/** One coordinate for each value of each axis, the rest at the sample. */
const each = (axes: Record<string, readonly string[]>): PictureCoord[] => [{}, ...Object.entries(axes).flatMap(([a, vals]) => vals.map((v) => ({ [a]: v })))];

let members = 0;
for (const [brand, input] of inputs) {
  const theme = brandTheme(input);
  const { tree } = buildTree(theme);
  const root = Object.keys(tree).find((k) => !k.startsWith('$'))!;
  const source = pictureSource(brandMaterializer(input, theme));
  const read = new Set<string>();
  const drew: string[] = [];
  for (const def of componentDefs) {
    let n = 0;
    try {
      for (const coord of (brand === 'prism3' ? product : each)(source.axes(def.id))) {
        const node = source.member(def.id, coord);
        if (!node) continue;
        const html = drawPicture(node);
        for (const v of pictureVarNames(html)) read.add(v);
        if (/undefined|NaN|\[object/.test(html)) throw new Error(`a missing value in ${JSON.stringify(coord)}`);
        n++;
      }
      if (n) drew.push(def.id);
    } catch (e) { ok(false, `DRAWS: ${brand} ${def.id}: ${(e as Error).message}`); }
    if (brand === 'prism3') members += n;
  }
  ok(drew.length === componentDefs.length, `DRAWS: ${brand} draws every set (${drew.length} of ${componentDefs.length})`);

  // The modes come from the committed files where the brand has them, never from the function under test.
  const figma = join(engine, 'out', 'figma', brand);
  const modes = existsSync(figma) ? readdirSync(figma).flatMap((f) => /^color\.(.+)\.json$/.exec(f)?.[1] ?? []) : ['light'];
  ok(modes.includes('light'), `NAMED: ${brand} has a light mode to draw in`);
  for (const mode of modes) {
    const vars = pictureVars(tree, mode);
    const gone = [...read].filter((v) => !(v in vars));
    ok(gone.length === 0, `NAMED: ${brand} ${mode} holds every value its pictures read (missing: ${gone.slice(0, 5).join(', ')})`);
    if (!existsSync(figma)) continue;

    const hex = (c: { r: number; g: number; b: number; a: number }): string => [c.r, c.g, c.b, c.a].map((x) => Math.round(x * 255)).join(' ');
    const rgba = (s: string): string => {
      const h = /^#(..)(..)(..)(..)?$/.exec(s);
      if (h) return [h[1], h[2], h[3], h[4] ?? 'ff'].map((x) => parseInt(x!, 16)).join(' ');
      const [r, g, b, a] = (s.match(/[\d.]+/g) ?? []).map(Number);
      return [r, g, b, Math.round((a ?? 1) * 255)].join(' ');
    };
    let held = 0; const off: string[] = [];
    const cmp = (name: string, want: string, got: string | undefined): void => { held++; if (got !== want) off.push(`${name}: emitted ${want}, drawn ${got}`); };
    for (const f of [`color.${mode}`, 'space', 'size', 'control', 'icon', 'border-width', 'focus', 'radius']) {
      if (!existsSync(join(figma, `${f}.json`))) continue;
      const file = JSON.parse(readFileSync(join(figma, `${f}.json`), 'utf8')) as { variables: { name: string; resolvedType: string; value: never }[] };
      for (const x of file.variables) {
        const name = x.name.replace(`${root}/`, ''), got = vars[`--pv-${name.replace(/\//g, '-')}`];
        if (x.resolvedType === 'COLOR') cmp(name, hex(x.value), got && rgba(got));
        else if (x.resolvedType === 'FLOAT') cmp(name, `${x.value}px`, got);
      }
    }
    ok(off.length === 0 && held > 350, `VALUES: ${brand} ${mode} draws the emitted colors and sizes (${held} compared; ${off.slice(0, 3).join('; ')})`);

    const shadows = JSON.parse(readFileSync(join(figma, 'shadow-styles.json'), 'utf8')) as { styles: { name: string; effects: { type: string; color: never; offset: { x: number; y: number }; radius: number; spread: number }[] }[] };
    const set = mode.includes('dark') ? 'shadow-dark/' : 'shadow/';
    let shades = 0; const offShade: string[] = [];
    for (const s of shadows.styles.filter((x) => x.name.startsWith(set) && x.effects.every((e) => e.type === 'DROP_SHADOW'))) {
      const want = s.effects.map((e) => `${e.offset.x}px ${e.offset.y}px ${e.radius}px ${e.spread}px ${hex(e.color)}`).join(' | ');
      const got = (vars[`--pv-shadow-${s.name.replace(set, '')}`] ?? '').split(/,(?=-?\d)/).map((l) => { const m = /^(.*?px .*?px .*?px .*?px) (.*)$/.exec(l); return m ? `${m[1]} ${rgba(m[2]!)}` : l; }).join(' | ');
      shades++; if (got !== want) offShade.push(`${s.name}: emitted ${want}, drawn ${got}`);
    }
    ok(shades > 3 && !offShade.length, `VALUES: ${brand} ${mode} draws the emitted shadows (${shades} compared; ${offShade[0] ?? ''})`);
  }
}
ok(members > 5000, `DRAWS: every member of every set drew in the default brand (${members})`);

const by = new Map(inputs);
const aurora = by.get('aurora')!, auroraTheme = brandTheme(aurora), tree = buildTree(auroraTheme).tree;
const pictures = pictureSource(brandMaterializer(aurora, auroraTheme));
const light = pictureVars(tree), dark = pictureVars(tree, 'dark');
// Typed from `out/aurora.base.tokens.json` and its Dark overlay, 2026-12-26.
ok(light['--pv-color-interactive-primary-fill-hover'] === '#006194' && dark['--pv-color-interactive-primary-fill-hover'] === '#006ea7', 'MODE: Aurora hovers in #006194, and in #006ea7 in Dark');
ok(light['--pv-type-label-md-emphasis']!.startsWith('500 14px/') && light['--pv-size-md-height'] === '44px', 'VALUES: Aurora\'s button label is 500 at 14px, in a 44px button');
let refused = ''; try { pictureVars(tree, 'sepia'); } catch (e) { refused = (e as Error).message; }
ok(/no 'sepia' mode/.test(refused), 'MODE: a mode the brand does not have is refused by name');

const all = componentDefs.map((d) => [d.id, drawPicture(pictures.member(d.id)!)] as const);
const tags = new Set(all.flatMap(([, h]) => [...h.matchAll(/<([a-zA-Z]+)/g)].map((m) => m[1]!)));
ok([...tags].every((t) => ['span', 'svg', 'path', 'defs', 'linearGradient', 'radialGradient', 'stop', 'g', 'rect', 'circle', 'clipPath'].includes(t)), `SAFE: a picture is spans and drawings only (${[...tags].join(', ')})`);
ok(all.every(([, h]) => [...h.matchAll(/ id="([^"]+)"/g)].every((m) => h.includes(`#${m[1]})`))), 'SAFE: a picture holds no id but one its own drawing points at');
ok(drawPicture({ name: 'x', type: 'TEXT', textStyle: 'body/md/default', characters: '<img src=x onerror="a">', bound: {}, children: [] }).includes('&lt;img src=x onerror=&quot;a&quot;&gt;'), 'SAFE: a component\'s words are escaped');

// The first few points of each icon's outline, typed from `icons/heart-line.svg` and `icons/fpo-default-icon.svg`.
const HEART = /d="M12\.001 4\.52853/i;
const heart = readFileSync(join(engine, 'icons', 'heart-line.svg'), 'utf8'), fpo = / d="([^"]{24})/.exec(readFileSync(join(engine, 'icons', 'fpo-default-icon.svg'), 'utf8'))![1]!;
ok(HEART.test(heart), 'ICON: the typed outline is the heart\'s');
for (const id of ['icon-button', 'icon-button-destructive', 'icon-button-neutral', 'flush-icon-button', 'toggle-icon-button'])
  ok(HEART.test(all.find(([x]) => x === id)![1]), `ICON: ${id} shows an icon`);
ok(all.every(([id, h]) => id === 'icon' || !h.includes(fpo)), 'ICON: no picture shows the FPO stand-in');

const faced: BrandInput = { ...aurora, typography: { ...aurora.typography, families: { ...aurora.typography?.families, label: ['Acme Grotesk 2'] } } } as BrandInput;
const label = pictureVars(buildTree(brandTheme(faced)).tree)['--pv-type-label-md-emphasis']!;
ok(/^\d+ 14px\/[\d.]+ "Acme Grotesk 2",/.test(label) && /,sans-serif$/.test(label), `FONT: a brand's face leads, quoted, with a generic last (${label})`);

const underline: BrandInput = { ...aurora, tagStyle: 'underline' };
const tag = drawPicture(pictures.member('tag')!), lined = drawPicture(pictureSource(brandMaterializer(underline)).member('tag')!);
ok(tag !== lined && tag.includes('--pv-radius-round') && !lined.includes('--pv-radius-round'), 'SETTING: Tag set to Underline loses its pill in the picture');

// #5730. Mutation: `n.minHeight` out of `picture-draw.ts`'s `sizeOf` → this row.
const smallSignIn = (density: 'compact' | 'comfortable'): string => drawPicture(pictureSource(brandMaterializer({ ...aurora, density })).member('sign-in-button', { size: 'small' })!);
ok(smallSignIn('compact').includes('min-height:36px') && smallSignIn('comfortable').includes('min-height:var(--pv-size-sm-height)'), "SETTING: a compact brand's small sign-in button is drawn 36px high, and a default brand's at its own height");

let bad = ''; try { pictures.member('button', { size: 'huge' }); } catch (e) { bad = (e as Error).message; }
ok(/'button' has no size=huge/.test(bad), 'MEMBER: a value the set does not have is refused by name');
ok(pictures.member('pagination-item', { selection: 'selected', state: 'hover' }) === null, 'MEMBER: a member the set leaves out answers null');
// #4421. Mutation: `switches` not read in `expand` → `MEMBER: … three steps, two lines`.
for (const orientation of ['horizontal', 'vertical']) {
  const drawn = JSON.stringify(pictures.member('steps', { orientation })).match(/"name":"connector[HV]"/g)?.length;
  ok(drawn === 2, `MEMBER: Steps, ${orientation}, draws three steps, two lines, none after the last (${drawn})`);
}
// #2781. Mutation: the words not passed down in `expand` → this. The `inputs` switch is off by default, so it is turned on here.
{
  const on = pictureSource((d) => (d.id !== 'slider' ? d : { ...d, figmaProperties: { ...d.figmaProperties!, booleans: { ...d.figmaProperties!.booleans, showInputs: { ...d.figmaProperties!.booleans!.showInputs!, default: true } } } }));
  const labels = [...JSON.stringify(on.member('slider', { type: 'range' })).matchAll(/"characters":"(Label|Minimum|Maximum)"/g)].map((m) => m[1]).join();
  ok(labels === 'Minimum,Maximum', `MEMBER: a range Slider's inputs are drawn as Minimum and Maximum (${labels})`);
}
ok(JSON.stringify(pictures.member('switch-row')).includes('control/size/md/thumb'), 'MEMBER: a nested set is drawn into its host');

console.log(`\n${executed - failed}/${executed} plan-picture assertions passed.`);
if (failed) process.exit(1);
