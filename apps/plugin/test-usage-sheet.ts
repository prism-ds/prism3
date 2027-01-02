/**
 * THE USAGE SHEETS (#4488, PR 6; #7135): what Overview, Variants and Guidance say (`usage-plan.ts`) and how they're drawn
 * (`usage-sheet.ts`), over a brand's committed emission and the engine's own component plans (`plan-set.ts`). Titles, order
 * and widths are typed by hand from the drawing approved on #4488. The host lays nothing out, so where a number lands isn't
 * checked here: `test-doc-panel.ts` holds the markers' places, which both drawings share (`part-markers.ts`).
 *
 *   npx tsx apps/plugin/test-usage-sheet.ts
 *
 * Mutations, each failing the line named:
 *   leave out `note(overview, W.changed, …)`                    → `words/<def>`, every component
 *   say the states in words where a part inside has them        → `plan/a set whose part inside has the states`
 *   leave the part inside as it is, or keep one it won't set    → `inside/checkbox-row`, `inside/a state the part lacks`
 *   give a set its parts' states where it says it has none      → `plan/a set that has no states`
 *   list only the properties the set carries, or leave out one with a single value, or when it is chosen → `words/…`
 *   leave out the parts that go on and off, or the slots         → `rows/a part that goes on and off`
 *   leave a size's height out, or a row's empty value unwritten  → `sizes/each caption`, `rows/one with no value`
 *   show nothing where a property was renamed                    → `renamed/…`
 *   read an added brand's hidden colors as the roles             → `two brands/…`
 *   leave a section's last row undrawn, or the last Don’t        → `every/no planned word is left undrawn`
 *   cut Avoid when to two sentences                             → `words/…`
 *   leave a part's role out, or one of a repeated part's         → `built/…`
 *   leave a component that holds this one out                    → `used/…`
 *   leave the stage's mode pin out                              → `draw/Light and Dark`
 *   fill a sheet white                                          → `draw/the brand's page`
 *   pin a stage after its examples are on it                    → `draw/pinned first`
 *   an example of the set's first variant, whatever is asked    → `draw/examples`
 *   draw a size the set lacks as the default                    → `sizes/one turned off`
 *   skip a part whose font won't load                           → `fonts/no word is lost`
 *   leave the sheets' frames out of what a refusal takes back   → `refused/…`
 *   keep an example whose switch Figma refused                  → `refused/a switch Figma refuses`
 *   leave the rows as they were drawn                           → `rows/all of a table's`
 *   show the parts that are on, or an empty field, right to left → `rtl/<id>: each part that is off by default`
 *   leave a state, a value or the inverse surface off a grid    → `draw/States: each…`, `every/each table`
 *   draw a Variants sheet with nothing on it, or leave one out  → `every/no planned word is left undrawn`, `every/Variants is there`
 *   never move a property down                                  → `table/…`, `every/each table is 1560 wide`
 *   draw every cell's four lines                                → `draw/a line between all cells`
 *   move no row, or say nothing of what else is different          → `rules/…`
 *   switch a part where no layer shows it                          → `every/each value of each property`, `rules/a part the default doesn’t have`
 *   switch a part on beside the others, or leave one out           → `rules/each part…`, `every/each value of each property`
 *   leave a part's row plain, or tint one that is on by default    → `every/a name is tinted`
 *   put a see-through piece on the plain ground, or any other on the board → `every/a checkerboard`, `see-through/…`
 *   type how many variants there are                            → `table/In this set`
 *   take a right-to-left example from the left-to-right set     → `rtl/…: every example is the right-to-left set’s`
 *   leave the script's mode, or the sample Arabic, off a copy   → `rtl/…: in Arabic`
 *   draw the section where the file has no such set             → `rtl/the set isn’t in the file`
 *   leave padding, a gap, a layer beside it, a cap or a border out of the room → `fits/the room…`
 *   measure a dialog at 320, or a field at less                 → `fits/how wide`
 *   take a text of a component inside for the set's own          → `fits/where a text shows`
 *   draw more words than fit, or none where one doesn’t          → `fits/…characters…`
 *   measure a price, or an empty field beside its value          → `fits/which texts`
 *   say a length the definition doesn’t, or none where it does   → `fits/what the definition says`
 *   measure a text that fills its space, or one item for a whole row → `fits/measured only…`, `fits/the items…`, `fits/a component that fills…`
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXAMPLE_BRANDS_JSON, brandTheme, type BrandInput } from '@prism3/engine';
import { componentDefs } from '@prism3/engine/components';
import { arabicFiles, themedFile, wholeFile, type DocsHost } from './docs-shim';
import { setInDocs, turnedInDocs } from './plan-set';
import { DOC_BLOCK_DEFS, ensureDocBlock } from './src/doc-block';
import { drawOlderPanel, linkLine, planOlderPanel } from './older-usage-panel';
import { codeRuns, familyRef, leadsPanel, panelFamily, usageModes, wholeDraw } from './src/doc-panel';
import { badgePart, ensureDocsParts, headerPart, rowPart, sectionPart, stagePart, textPart } from './src/docs-parts';
import { linkedDefs, planUsage, type UsagePlan } from './src/usage-plan';
import { checksSvg, seeThrough } from './src/see-through';
import { drawUsage, memberFor, usageExamples, type UsageContext } from './src/usage-sheet';
import { arrange, scaleOf, tableOn } from './src/variant-table';
import { FIT_SENTENCE, contained, fitter, roomFor, textFor } from './src/text-fit';
import { partsOf, propertyOf } from './src/other-variants';
import { RTL_SAMPLES } from './src/rtl-samples';
import { RTL_CHOICES } from '@prism3/engine/components';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
let failed = 0, count = 0;
const ok = (cond: boolean, label: string): void => { count++; if (cond) console.log(`  ✓ #4488 ${label}`); else { failed++; console.error(`  ✗ #4488 ${label}`); } };
const is = (got: unknown, want: unknown, label: string): void => { const g = JSON.stringify(got), w = JSON.stringify(want); ok(g === w, g === w ? label : `${label}\n      want ${w}\n      got  ${String(g).slice(0, 900)}`); };
const HERE = dirname(fileURLToPath(import.meta.url));
const def = (id: string) => componentDefs.find((d) => d.id === id)!;
const names = (id: string): string => def(id)?.name ?? id;
const PARTS = [headerPart, sectionPart, stagePart, rowPart, badgePart, textPart];
const fileOf = (brand: string): { host: DocsHost; page: Any; parts: Any; brand: BrandInput } => {
  const host = wholeFile((f) => JSON.parse(readFileSync(join(HERE, '../../packages/engine/out/figma', brand, f), 'utf8')));
  return { host, page: host.page('Buttons'), parts: host.page('↳ File Components'), brand: (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>)[brand] };
};
const layers = (n: Any): Any[] => [n, ...n.findAll(() => true)];
const texts = (n: Any): string[] => layers(n).filter((x) => x.type === 'TEXT').map((x) => String(x.characters));
const leads = componentDefs.filter((d) => leadsPanel(d.id));

// ── what they say ──
/**
 * EVERY WORD AND EVERY CHIP OF THE LAST RELEASE'S PANEL, block by block, held against the place on the sheets that has it. Nothing is passed over:
 * a kind of block this doesn't know stops the suite, and what the sheets leave out on purpose is typed in `LEFT_OUT`.
 */
const LEFT_OUT = ['Every variant is in the set to the left.'];   // where the set was, which the sheets are now under
/** The panel's own titles, by what the sheets call them. */
const TITLED: Record<string, string> = { Purpose: 'About', 'Use when': 'When to use', 'Avoid when': 'When not to use' };
/** A chip as a sheet says it: a yes or no value reads as on and off. */
const chip = (c: string): string => ({ True: 'on', False: 'off' } as Record<string, string>)[c] ?? c.toLowerCase();
const flat = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const missingFrom = (id: string): string[] => {
  const p = planOlderPanel(def(id), { modes: ['light', 'dark'], names }), u = planUsage(def(id), { modes: ['light', 'dark'], names });
  const sections = u.sheets.flatMap((s) => s.sections), rowsOf = (x: string) => sections.find((s) => s.id === x)?.rows ?? [], out: string[] = [];
  const all = u.sheets.flatMap((s) => [u.title, u.lede, ...s.notes.flatMap((n) => [n.title, n.text.join(' ')]), ...s.sections.flatMap((x) => [x.line, ...(x.doDont ? [...x.doDont.do, ...x.doDont.dont] : []), ...x.rows.flatMap((r) => [r.name, r.text ?? '', ...(r.links ?? []).map((l) => l.name)])])]);
  const said = (w: string): void => { if (w && !LEFT_OUT.includes(w) && !all.some((x) => x.includes(w))) out.push(w); };
  /** A property's values, as its row lists them, and the rest of what the row says. */
  const property = (axis: string): { values: string[]; rest: string } | undefined => { const t = rowsOf('properties').find((r) => flat(r.name) === flat(axis))?.text; if (t === undefined) return undefined; const at = t.indexOf('.'); return { values: t.slice(0, at).split(' · '), rest: t.slice(at + 1) }; };
  const bare = (v: string): string => v.replace(/ \(default\)$|, the only one$/, '');
  [p.title, p.lede, ...(p.family ?? []).flatMap((f) => [f.name, f.note ?? '']), ...p.changed.map((l) => l.replace('Last changed in ', ''))].forEach(said);
  for (const s of p.sections) for (const b of s.blocks) switch (b.type) {
    case 'Paragraph': if (b.text.startsWith('In RTL: ')) { said('Right to left'); said(b.text.slice(9)); } else said(b.text.replace("Don't items", 'Don’t items')); break;
    case 'Field': said(TITLED[b.label] ?? b.label); said(b.text); break;
    case 'Do-Dont': [...b.do, ...b.dont].forEach(said); break;
    // A section of its own now, whose rows name the component itself and not its family (#7135): each has its set here.
    case 'Links': if (b.label === 'Built from') { const built = rowsOf('built').map((r) => r.def && familyRef(r.def, names).def); for (const i of b.items) if (!built.includes(i.def)) out.push(`Built from: ${linkLine(i)}`); } else { said(b.label); b.items.map(linkLine).forEach(said); } break;
    case 'Chips': {
      const x = b.label === 'States' ? sections.find((q) => q.id === 'states') : undefined, row = b.label === 'States' ? undefined : property(b.label);
      // A state has an example, a place in the States row, or is said to be in code only.
      const has = x ? [...(x.stages ?? []).flatMap((g) => g.examples.map((e) => e.caption)), ...(x.table?.rows ?? []).flatMap((a) => a.values.map((v) => v.replace(/-/g, ' '))), ...x.rows.flatMap((r) => (r.text ?? '').split(' · ')), ...(/([^.]*) exists? in code only\./.exec(x.line)?.[1].trim().toLowerCase().split(/, | and /) ?? [])] : row?.values.map(bare) ?? [];
      for (const c of b.chips) if (!has.includes(chip(c))) out.push(`${b.label}: ${c}`);
      if (b.note && !row?.rest.includes(b.note)) out.push(`${b.label}: ${b.note}`);
      break;
    }
    case 'Specimen': {
      // The default, named by each of its values; or one mode's example.
      const on = b.caption?.replace('Shown on the default member: ', '');
      if (b.mode) { if (!sections.find((q) => q.id === 'glance')?.stages?.some((g) => g.mode === b.mode && g.examples.length)) out.push(`${b.mode} example`); }
      else if (on) for (const pair of on.split(', ')) {
        const [axis, value] = [pair.slice(0, pair.lastIndexOf(' ')), chip(pair.slice(pair.lastIndexOf(' ') + 1)).replace(/-/g, ' ')], row = property(axis), v = value === 'true' ? 'on' : value === 'false' ? 'off' : value;
        if (!row?.values.some((x) => bare(x) === v && (x !== v || v === 'default'))) out.push(`default ${pair}`);
      }
      break;
    }
    default: throw new Error(`${id}: a ${b.type} block, which this comparison doesn't read`);
  }
  return out;
};
// At least the 77 there were when this was written: a component added since is asked too, without this line moving.
ok(componentDefs.length >= 77, `words/every component is asked (${componentDefs.length})`);
for (const d of componentDefs) {
  // One with no panel of its own is on its family's, whose lead is asked.
  if (leads.includes(d)) is(missingFrom(d.id), [], `words/${d.id}: every word and chip its panel holds is on a sheet`);
  else ok(!leadsPanel(d.id), `words/${d.id}: no usage of its own`);
}
{
  const p = planUsage(def('button'), { modes: ['light', 'dark'], names, rtl: (id) => id === 'button' });
  is(p.sheets.map((s) => [s.id, s.notes.map((n) => n.title), s.sections.map((x) => x.title)]), [
    ['overview', ['About', 'When to use', 'When not to use', 'Last changed'], ['At a glance', 'Anatomy', 'Properties', 'In this family', 'Built from', 'Used in', 'Related']],
    ['variants', ['In this set'], ['Sizes', 'States', 'Optional parts', 'Inset', 'How much text fits', 'Right to left']],
    ['guidance', ['How to use it', 'Right to left'], ['Do and Don’t', 'Accessibility', 'Content']],
  ], 'plan/Button: the approved drawings’ three sheets, in their order');
  ok(p.sheets[2].notes[1].text.includes('Use `rtl/button` on right-to-left pages.'), 'plan/right to left: the set to use is named where the brand has one');
  const glance = p.sheets[0].sections[0];
  is(glance.stages!.map((s) => [s.mode ?? 'inverse', s.examples.map((e) => e.caption)]), [['light', ['filled, light', 'outline, light', 'text, light']], ['dark', ['filled, dark', 'outline, dark', 'text, dark']], ['inverse', ['filled, inverse', 'outline, inverse', 'text, inverse']]], 'plan/At a glance: each appearance in Light, in Dark and on the inverse surface');
  is(p.sheets[0].sections[2].rows.find((r) => r.name === 'size')?.text, 'small · medium (default) · large. Chosen once, when placed.', 'plan/a size row runs small to large, with the default marked');
  is(p.sheets[1].sections[1].line, 'Each appearance in each state, on both surfaces. Inactive exists in code only.', 'plan/States: what the grid shows, and the one no variant shows is said to be in code only');
  ok(planUsage(def('button'), { modes: [], names }).sheets[0].sections[0].stages!.length === 2, 'plan/a file with no color modes has one plain stage and the inverse one');
  ok(p.hash !== planUsage(def('button'), { modes: ['light'], names }).hash, 'plan/its hash moves with what it says');
  is(planUsage(def('divider'), { names }).sheets[0].sections.find((x) => x.id === 'properties')!.rows.find((r) => r.name === 'labeled')?.text, 'off (default) · on. Chosen once, when placed.', 'plan/a yes or no value reads as on and off');
}

{
  // The property rows, typed by hand from three components' definitions.
  const rows = (id: string): Record<string, string | undefined> => Object.fromEntries(planUsage(def(id), { names }).sheets[0].sections.find((x) => x.id === 'properties')!.rows.map((r) => [r.name, r.text]));
  is([rows('button').width, rows('text-field').style, rows('popover').placement], ['auto (default) · full. Not a property in Figma. Chosen once, when placed.', 'outline, the only one. Not a property in Figma. Chosen once, when placed.', 'bottom, the only one. Chosen once, when placed.'], 'rows/a property the set lacks, and one with a single value, are listed and say so');
  is(rows('button').surface, 'default · inverse. Chosen once, when placed.', 'rows/a value named default isn’t marked twice');
  is([rows('button')['leading icon'], rows('popover').header, rows('popover').footer, rows('text-field').message], ['off (default) · on, and another component can take its place', 'off · on (default)', 'off (default) · on', 'off (default) · on'], 'rows/a part that goes on and off, with its default, and a slot whose component can be swapped');
  // Nothing in Figma has them where the part inside doesn't show its states either.
  const bare = structuredClone(def('switch-row')) as Any;
  bare.anatomy.parts.control.nesting.kind = 'nest-fixed';
  const states = planUsage(bare, { names }).sheets[0].sections.find((x) => x.id === 'states');
  is([states?.line, states?.rows, states?.stages], ['Not a property in Figma.', [{ name: 'States', text: 'rest · hover · pressed · pending · focus visible · disabled · read only' }], undefined], 'rows/a set with no states in Figma, its own or a part’s, names them in words');
  const inside = planUsage(def('switch-row'), { names, rtl: (id) => id === 'switch-row' });
  is([inside.sheets[0].sections.some((x) => x.id === 'states'), inside.sheets[1].sections.filter((x) => x.id === 'states' || x.id === 'rtl').map((x) => x.line)], [false, ['Each selection in each state. Pending and read only exist in code only. In code, a disabled one’s label dims too.', 'The rtl/switch-row set, in rest and disabled. The other states look as they do left to right.']], 'plan/a set whose part inside has the states shows them on Variants, and says what is in code only');
  ok(['pagination', 'breadcrumbs'].every((id) => !planUsage(def(id), { names }).sheets.some((s) => s.sections.some((x) => x.id === 'states'))), 'plan/a set that has no states of its own doesn’t show its items’');
}

{
  // BUILT FROM AND USED IN (#7135), typed by hand from the approved page and the definitions.
  const of = (id: string, x: string) => planUsage(def(id), { names }).sheets[0].sections.find((s) => s.id === x);
  is(of('button', 'built')?.rows, [
    { name: 'FocusRing', def: 'focus-ring', text: 'The shared focus ring, shown on keyboard focus; it sits outside the button and moves nothing in its layout.' },
    { name: 'Spinner', def: 'spinner', text: 'Shown while the button is busy: it takes the place of an icon when there is one, and otherwise sits over the hidden label, so the button keeps its width.' },
  ], 'built/Button: each part, with what it does here');
  is(of('tabs', 'built')?.rows, [{ name: 'Tab.Item', def: 'tab-item', text: 'The first tab, selected. A second tab. A third tab.' }], 'built/one held three times has one row that says what each does');
  is(of('button', 'used')?.rows.map((r) => [r.name, r.links!.map((l) => l.def)]), [['4 components', ['button-group', 'password-field', 'toast', 'banner']], ['Button.Group', ['dialog', 'popover']]], 'used/Button: every component that holds it');
  // Typed by hand: the sheets that cover a family one of whose other members is held outside it (Q7165.1 A).
  is(leads.flatMap((d) => (of(d.id, 'used')?.rows ?? []).filter((r) => r.def).map((r) => [d.id, r.name, r.links!.map((l) => l.def)])), [
    ['button', 'Button.Group', ['dialog', 'popover']],
    ['icon-button', 'FlushIconButton', ['dialog', 'toast', 'breadcrumb-item', 'counter', 'number-input', 'banner', 'popover']],
    ['checkbox-row', 'Checkbox.Control', ['choice-tile']],
    ['radio-row', 'Radio.Control', ['choice-tile']],
  ], 'used/a family member held outside its family has a row, on its family’s sheet');
  // And nothing is left out: each component something holds is on a sheet, by its own row, its family's, or In this family.
  const said = new Set(leads.flatMap((d) => (of(d.id, 'used')?.rows ?? []).flatMap((r) => r.links!.map((l) => `${r.def ?? d.id} in ${l.def}`))));
  is(componentDefs.flatMap((h) => (h.composition?.composesWith ?? []).filter((id) => panelFamily(id) && !panelFamily(id)!.members.includes(h.id) && !said.has(`${id} in ${h.id}`)).map((id) => `${id} in ${h.id}`)), [], 'used/no use outside a family is on no sheet');
  is(of('text-field', 'used')?.rows.map((r) => [r.name, r.links!.map((l) => l.def)]), [['1 component', ['slider']]], 'used/one reads as one');
  is([of('field-label', 'built'), of('dialog', 'used')], [undefined, undefined], 'built/one made of nothing has no Built from, and one in nothing no Used in');
  ok(!of('button', 'related')!.rows.some((r) => r.name === 'Built from'), 'built/Related doesn’t list it again');
  const arabic = planUsage(def('text-field'), { names, rtl: () => true }).sheets[0];
  is(arabic, planUsage(def('text-field'), { names }).sheets[0], 'built/a brand with Arabic on reads the same Overview: a right-to-left set is built from the same parts');
  is(leads.flatMap((d) => (of(d.id, 'built')?.rows ?? []).filter((r) => !r.text).map((r) => `${d.id}: ${r.name}`)), [], 'built/every part in the library says what it does');
}

// ── how they're drawn ──
const F = fileOf('harbor');
await ensureDocsParts(F.host.api, F.parts, PARTS);
const { modes, pin } = await usageModes(F.host.api);
const ctx = (more: Partial<UsageContext> = {}): UsageContext => ({ modes: pin, links: {}, brand: 'Harbor', ...more });
const colorOf = (n: Any, h = F.host): string | undefined => h.vars.find((v) => v.id === n.fills?.[0]?.boundVariables?.color?.id)?.name.split('/').slice(1).join('/');
{
  F.host.current = F.page;
  const set = setInDocs(F.host, F.page, 'button', F.brand), plan = planUsage(def('button'), { modes, names });
  const links = Object.fromEntries(linkedDefs(plan).map((d) => [d, `set:${d}`]));
  const color = F.host.cols.find((c) => c.name === 'color')!;
  const d = await drawUsage(F.host.api, F.parts, set, plan, ctx({ links }));
  const f = d.frame as Any, [overview, variants, guidance] = f.children as Any[];
  is([f.name, f.layoutMode, f.itemSpacing, f.fills], ['Buttons usage', 'HORIZONTAL', 200, []], 'draw/one frame holds them, side by side, with no color of its own');
  is(f.children.map((s: Any) => [s.name, s.width]), [['Overview', 2200], ['Variants', 2200], ['Guidance', 2200]], 'draw/three sheets, 2200 wide');
  is(f.children.map((s: Any) => colorOf(s)), ['color/background/primary', 'color/background/primary', 'color/background/primary'], 'draw/the brand’s page color, bound');
  is(d.misses, [], 'draw/nothing missed');
  const stages = overview.findAll((n: Any) => n.name === 'Stage') as Any[];
  is(stages.slice(0, 3).map((s) => color.modes.find((m) => m.modeId === s.explicitVariableModes[color.id])?.name ?? null), ['light', 'dark', null], 'draw/Light and Dark: a stage pinned to each, and the inverse one follows the page');
  is(stages.slice(0, 3).map((s) => colorOf(s)), ['color/foreground/primary', 'color/foreground/primary', 'color/inverse/background/primary'], 'draw/each stage on its own ground');
  const shown = (s: Any): string[] => s.children.filter((x: Any) => x.name === 'Example').map((x: Any) => x.children[0].mainComponent?.name ?? '');
  is(stages.slice(0, 3).map((s) => shown(s).map((n) => /appearance=(\w+), surface=(\w+)/.exec(n)!.slice(1).join(' '))), [['filled default', 'outline default', 'text default'], ['filled default', 'outline default', 'text default'], ['filled inverse', 'outline inverse', 'text inverse']], 'draw/examples: real instances of the variants asked for');
  const table = variants.findAll((n: Any) => n.name === 'States')[0].findAll((n: Any) => n.name === 'Table')[0], STATES = ['rest', 'hover', 'pressed', 'pending', 'focus-visible', 'disabled'];
  const rows = table.findAll((n: Any) => n.name === 'Row') as Any[], cells = (r: Any): Any[] => r.children.filter((c: Any) => c.name === 'Example');
  is(rows.map((r) => cells(r).map((c) => /appearance=(\w+), surface=(\w+).*state=([\w-]+)/.exec(c.children[0].mainComponent.name)!.slice(1).join(' '))), STATES.map((s) => ['default', 'inverse'].flatMap((on) => ['filled', 'outline', 'text'].map((a) => `${a} ${on} ${s}`))), 'draw/States: each appearance in each state, on both surfaces');
  is(texts(table).filter((t) => t !== 'Button'), ['surface: default', 'surface: inverse', 'filled', 'outline', 'text', 'filled', 'outline', 'text', 'rest', 'hover', 'pressed', 'pending', 'focus visible', 'disabled'], 'draw/States: names over the columns and left of the rows, each group saying its property');
  ok(rows.every((r) => cells(r).map((c) => colorOf(c)).join() === [...Array(3).fill('color/foreground/primary'), ...Array(3).fill('color/inverse/background/primary')].join()), 'draw/States: the right half is on the inverse ground');
  const sides = (c: Any): string => ['Top', 'Right', 'Bottom', 'Left'].filter((x) => c[`stroke${x}Weight`]).map((x) => x[0]).join(''), boundTo = (id: string | undefined): string | undefined => F.host.vars.find((v) => v.id === id)?.name.split('/').slice(1).join('/');
  is(rows.slice(0, 2).map((r) => cells(r).map(sides)), [['TRBL', ...Array(5).fill('TRB')], ['RBL', ...Array(5).fill('RB')]], 'draw/a line between all cells and around them, never two side by side');
  const one = cells(rows[0])[0];
  is([one.dashPattern, boundTo(one.strokes[0].boundVariables.color.id), boundTo(one.boundVariables.strokeTopWeight?.id), boundTo(one.boundVariables.paddingLeft?.id)], [[4, 4], 'color/border/primary', 'border-width/hairline', 'space/200'], 'draw/the line and the space beside an example are the brand’s');
  ok(table.width === 1560 && rows.every((r) => r.children.reduce((n: number, c: Any) => n + c.width, 0) === 1560) && new Set(rows.flatMap((r) => cells(r).map((c) => c.height))).size === 1, 'draw/the table fills the column, and its rows are one height');
  ok(texts(variants).includes('576 variants: 3 appearances, 2 surfaces, 2 insets, 3 sizes, 6 states, leading icon, trailing icon.'), 'draw/In this set: counted from the set, and nothing is left out');
  const tabs = (s: Any): string[] => s.findAll((n: Any) => /^Tab \d+$/.test(n.name) && n.visible).map((t: Any) => `${t.children[0].visible ? '●' : ''}${t.children[1].characters}`);
  is(f.children.map(tabs), [['●Overview', 'Variants', 'Guidance'], ['Overview', '●Variants', 'Guidance'], ['Overview', 'Variants', '●Guidance']], 'draw/tabs name the three sheets, and the dot is on this one');
  const linked = layers(f).filter((n) => n._own?._links?.length).flatMap((n) => n._own._links.map((l: Any) => [String(n.characters).slice(l.start, l.end), l.to.value]));
  ok(linked.some(([t, v]) => t === 'Button.Neutral' && v === 'set:button-neutral') && linked.some(([t, v]) => t === 'Icon button' && v === 'set:icon-button'), 'draw/a family’s names and Related’s link to their sets');
  const avoid = layers(overview).find((n) => n.type === 'TEXT' && String(n.characters).startsWith('The target is a different'))!;
  ok(avoid._own._list === 'UNORDERED' && !String(avoid.characters).includes('`') && avoid._own._runs.length === 2, 'draw/When not to use is a list, its code in the code face');
  is(await d.mark(), 5, 'draw/every part has its number');
  is(layers(f).filter((n) => /^part \d+$/.test(n.name)).map((n) => Number(n.name.slice(5))).sort(), [1, 2, 3, 4, 5], 'draw/each number once');
  ok(layers(f).filter((n) => /^part \d+$/.test(n.name)).every((n) => n.parent.name === 'Numbered' && n.layoutPositioning === 'ABSOLUTE'), 'draw/a number is beside its example, never inside it');
  is(texts(guidance).filter((t) => t === 'Do' || t === 'Don’t'), ['Do', 'Don’t'], 'draw/one Do and one Don’t');
  set.remove(); f.remove();
  // Pinned before anything is on it (#6685): as each example is made, the stage it goes on already has its mode.
  const thin = setInDocs(F.host, F.page, 'divider', F.brand), pinned: number[] = [];
  const spied = new Proxy(thin, { get: (t, k) => (k !== 'children' ? Reflect.get(t, k) : t.children.map((m: Any) => new Proxy(m, { get: (n, key) => (key !== 'createInstance' ? Reflect.get(n, key) : () => { const on = F.page.findAll((x: Any) => x.name === 'Stage').at(-1); pinned.push(Object.keys(on.explicitVariableModes).length); return n.createInstance(); }) }))) });
  const e = await drawUsage(F.host.api, F.parts, spied, planUsage(def('divider'), { modes, names }), ctx());
  is(pinned.slice(0, 4), [1, 1, 1, 1], 'draw/pinned first: a stage has its mode before an example is made for it');
  thin.remove(); (e.frame as Any).remove();
}
{
  // A brand with fewer sizes: the ones it has, and no default standing in for the rest.
  const set = setInDocs(F.host, F.page, 'button', F.brand, (n) => !n.includes('size=large')), plan = planUsage(def('button'), { modes, names });
  const d = await drawUsage(F.host.api, F.parts, set, plan, ctx()), f = d.frame as Any;
  const sizes = f.findAll((n: Any) => n.name === 'Sizes')[0];
  is(sizes.findAll((n: Any) => n.name === 'Example').map((e: Any) => /size=(\w+)/.exec(e.children[0].mainComponent.name)![1]), ['small', 'medium'], 'sizes/one turned off is left out');
  ok(memberFor(set, { size: 'large' }) === undefined, 'sizes/a value the set lacks has no variant');
  const whole = setInDocs(F.host, F.page, 'button', F.brand);
  ok(JSON.stringify(usageExamples(set, plan)) !== JSON.stringify(usageExamples(whole, plan)), 'sizes/the examples a sheet shows say when that moves');
  set.remove(); whole.remove(); f.remove();
}
{
  // A size's caption says how tall it is, and a row with no value shows none, never the part's sample word.
  const set = setInDocs(F.host, F.page, 'button', F.brand), plan = planUsage(def('button'), { modes, names });
  for (const m of set.children) m._own.height = { small: 31.6, medium: 40, large: 52 }[/size=(\w+)/.exec(m.name)![1]];
  const props = plan.sheets[0].sections.find((x) => x.id === 'properties')!; props.rows[0] = { name: 'Nothing said', text: '' };
  const f = (await drawUsage(F.host.api, F.parts, set, plan, ctx())).frame as Any, named = (n: string): Any => f.findAll((x: Any) => x.name === n)[0];
  is(named('Sizes').findAll((n: Any) => n.name === 'Caption').map((n: Any) => n.characters), ['small · 32', 'medium · 40 · default', 'large · 52'], 'sizes/each caption says its height, and which is the default');
  const rowTexts = named('Properties').findAll((n: Any) => n.type === 'INSTANCE' && texts(n).includes('Nothing said'))[0];
  is(texts(rowTexts).filter((t) => t !== 'Nothing said' && t.trim()), [], 'rows/one with no value shows none');
  set.remove(); f.remove();
}
{
  // Renamed by hand in the set: a property, then one value. The stages stay, and what couldn't be shown is named.
  const drawn = async (from: RegExp, to: string): Promise<{ captions: string[][]; misses: string[] }> => {
    const set = setInDocs(F.host, F.page, 'button', F.brand);
    for (const m of set.children) m._own.name = m.name.replace(from, to);
    const d = await drawUsage(F.host.api, F.parts, set, planUsage(def('button'), { modes, names }), ctx()), f = d.frame as Any;
    const glance = f.findAll((n: Any) => n.name === 'At a glance')[0];
    const captions = glance ? glance.findAll((n: Any) => n.name === 'Stage').map((x: Any) => x.findAll((n: Any) => n.name === 'Caption').map((n: Any) => n.characters)) : [];
    set.remove(); f.remove();
    return { captions, misses: d.misses };
  };
  is(await drawn(/appearance=/, 'look='), { captions: [['light'], ['dark'], ['inverse']], misses: ['the set has no appearance property'] }, 'renamed/a property: the default in each mode, and the property is named');
  is(await drawn(/appearance=outline/, 'appearance=line'), { captions: [['filled, light', 'text, light'], ['filled, dark', 'text, dark'], ['filled, inverse', 'text, inverse']], misses: ['the set has no variant with appearance outline', 'the set has no variant with surface inverse, appearance outline'] }, 'renamed/a value: the others stay, and it is named');
}
{
  // A file with an added brand holds each role again, hidden (#6523): both modes are found, and the dark ground is the role's own.
const two = (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>).prism3, host = await themedFile(two), page = host.page('Buttons'), parts = host.page('↳ File Components');
  host.current = page;
  await ensureDocsParts(host.api, parts, PARTS);
  const m = await usageModes(host.api), set = setInDocs(host, page, 'sign-in-button', two);
  ok(host.vars.some((v) => (v as Any).hiddenFromPublishing && /\/brand\/.*color\/foreground\/primary$/.test(v.name)), 'two brands/the file holds the hidden role');
  is(m.modes, ['light', 'dark'], 'two brands/Light and Dark are both found');
  const d = await drawUsage(host.api, parts, set, planUsage(def('sign-in-button'), { modes: m.modes, names }), { modes: m.pin, links: {}, brand: null }), f = d.frame as Any;
  const on = (i: number): string[] => f.findAll((n: Any) => n.name === 'Stage')[i].findAll((n: Any) => n.name === 'Caption').map((n: Any) => n.characters);
  is([on(0)[0], on(1)[0]], ['apple, light', 'apple, dark · White'], 'two brands/a black button gives way to the white one on the dark stage, and not on the light one');
}
{
  // A provider's black button on the dark stage (#5242).
  const set = setInDocs(F.host, F.page, 'sign-in-button', F.brand), d = await drawUsage(F.host.api, F.parts, set, planUsage(def('sign-in-button'), { modes, names }), ctx()), f = d.frame as Any;
  const dark = f.findAll((n: Any) => n.name === 'Stage')[1], one = dark.children[0];
  ok(/provider=apple,/.test(one.children[0].mainComponent.name) && !/style=black/.test(one.children[0].mainComponent.name), 'dark/an example whose own color doesn’t read there is the variant that does');
  is(one.children[1].characters, 'apple, dark · White', 'dark/and its caption says which');
  set.remove(); f.remove();
}
{
  // The brand's title font isn't on this computer.
  const B = fileOf('aurora'); await ensureDocsParts(B.host.api, B.parts, PARTS); B.host.current = B.page;
  const set = setInDocs(B.host, B.page, 'divider', B.brand), m = await usageModes(B.host.api), plan = planUsage(def('divider'), { modes: m.modes, names });
  const face = B.host.styles.find((s) => /\/?display\//.test(s.name))!.fontName;
  B.host.refuse.add(`${face.family}|${face.style}`); B.host.loaded.delete(`${face.family}|${face.style}`);
  let d: Awaited<ReturnType<typeof drawUsage>> | null = null, why = '';
  try { d = await drawUsage(B.host.api, B.parts, set, plan, { modes: m.pin, links: {}, brand: 'Aurora' }); } catch (e) { why = (e as Error).message; }
  const all = d ? texts(d.frame).join('\n') : why;
  is([plan.title, plan.lede, ...plan.sheets.flatMap((s) => s.notes.flatMap((n) => [n.title, ...n.text]))].map((w) => codeRuns(w).text).filter((w) => !all.includes(w)), [], 'fonts/no word is lost to a font this computer lacks');
  ok(!!d?.misses.some((x) => x.startsWith(face.family)), 'fonts/and the font is named');
}
{
  // The host refuses partway: nothing is left on the page, and the shared parts stay.
  const G = fileOf('harbor'); G.host.current = G.page;
  const set = setInDocs(G.host, G.page, 'button', G.brand), m = await usageModes(G.host.api), plan = planUsage(def('button'), { modes: m.modes, names });
  await ensureDocsParts(G.host.api, G.parts, PARTS);
  for (const at of [0, 1, 9, 30]) {
    G.host.failInstance = at;
    let threw = false;
    try { await wholeDraw(G.host.api, (api, made) => drawUsage(api as Any, G.parts, set, plan, { modes: m.pin, links: {}, brand: null }, made)); } catch { threw = true; }
    G.host.failInstance = Infinity;
    is([threw, G.page.children.map((n: Any) => n.name), G.parts.children.length], [true, ['button'], 6], `refused/at instance ${at + 1}: nothing is left on the page`);
  }
}

/** What a drawing leaves out of its plan: a title, a note, a section's line, a row (its name and its text on one part), a Do or a Don't. */
const undrawn = (plan: UsagePlan, frame: Any): string[] => {
  const word = (w: string): string => codeRuns(w).text, all = texts(frame), out: string[] = [];
  const parts = layers(frame).filter((n) => n.type === 'INSTANCE' && ['Name', 'Value 1'].every((k) => n.findAll((t: Any) => t.type === 'TEXT' && t.name === k).length === 1)).map((n) => texts(n));
  const said = (w: string): void => { if (w && !all.some((t) => t.includes(word(w)))) out.push(w); };
  [plan.title, plan.lede].forEach(said);
  for (const s of plan.sheets) {
    for (const n of s.notes) [n.title, ...n.text].forEach(said);
    for (const x of s.sections) {
      // What a row's items hold is there only where it's measured, which the set says.
      if (x.fit && !x.rows.length && !all.includes(x.title)) continue;
      [x.title, x.line, ...(x.doDont?.do ?? []), ...(x.doDont?.dont ?? [])].forEach(said);
      for (const r of x.rows) {
        const text = r.links ? r.links.map((l) => word(l.name)).join(' · ') : word(r.text ?? ''), i = parts.findIndex((t) => t.includes(word(r.name)) && (!text || t.includes(text)));
        if (i < 0) out.push(`${x.title}: ${r.name}`); else parts.splice(i, 1);
      }
    }
  }
  return out;
};

// ── every value in every state (#7135) ──
{
  const ax = (prop: string, n: number): Any => ({ prop, values: Array.from({ length: n }, (_, i) => `${prop}${i}`) }), way = (cols: Any[], rows: Any[], widest: number): unknown => { const a = arrange({ cols, rows }, widest, 1560); return [a.cols.map((x) => x.prop), a.rows.map((x) => x.prop), a.widths]; };
  const two = ax('surface', 2), three = ax('look', 3), four = ax('look', 4), six = ax('state', 6), sizes = ax('size', 3);
  is(way([two, three], [six], 104), [['surface', 'look'], ['state'], [233, 233, 233, 233, 233, 235]], 'table/a button: three appearances on each surface fill the column, equal but for what is left over');
  is(way([four], [six], 320), [['look'], ['state'], [350, 350, 350, 350]], 'table/a field’s four statuses just fit');
  is(way([ax('look', 5)], [six], 320), [[], ['look', 'state'], [1240]], 'table/a fifth doesn’t: the statuses are groups of rows around the states');
  is(way([two, four], [six], 320), [['surface'], ['look', 'state'], [620, 620]], 'table/on two surfaces they go down too, and the inverse surface stays the right half');
  is(way([two, four], [six], 700), [[], ['surface', 'look', 'state'], [1080]], 'table/a piece too wide for half: the surfaces go down last');
  is([way([sizes], [], 320), way([sizes], [], 800)], [[['size'], [], [520, 520, 520]], [[], ['size'], [1400]]], 'table/sizes across, and down where a piece is as wide as a question with its tiles');
}
{
  // The rules, on sets made up here.
  const on = (all: Record<string, string>[], switches: { name: string; on: boolean }[] = []): Any => ({ base: all[0], all, switches }), tab = (x: Any): Any => x.tables[0];
  const text = on([{ look: 'filled', inset: 'none' }, { look: 'text', inset: 'none' }, { look: 'text', inset: 'flush' }]);
  is([tab(propertyOf(text, 'inset')).where, propertyOf(text, 'inset')!.line], [{ look: 'text' }, 'Shown on look text, the nearest to the default that has every one.'], 'rules/a value the default lacks moves the whole row to where each is');
  const split = on([{ by: 'a', style: 'black' }, { by: 'a', style: 'white' }, { by: 'b', style: 'blue' }]), near = tab(propertyOf(split, 'style')).cols[0];
  is(near.values.map((v: string) => [near.cases[v].name, near.cases[v].where]), [['black', { style: 'black' }], ['white', { style: 'white' }], ['blue · b', { style: 'blue', by: 'b' }]], 'rules/no place has them all: each at its nearest, and its name says what else is different');
  is([propertyOf(on([{ a: '1' }]), 'a'), propertyOf(on([{ a: '1' }]), 'gone'), partsOf(on([{ a: '1' }]), undefined)], [null, null, null], 'rules/nothing to choose or switch: no table');
  const p = partsOf(on([{ size: 'm', lead: 'false' }, { size: 's', lead: 'true' }], [{ name: 'head', on: true }, { name: '↳ close', on: false }]), 'size')!, rows = tab(p).rows[0];
  is(rows.values.map((v: string) => { const c = rows.cases[v]; return [c.name, c.where, c.on, !!c.tint]; }), [['lead: on', { lead: 'true' }, {}, true], ['head: off', {}, { head: false }, false], ['close: on', {}, { head: true, '↳ close': true }, true], ['all on', { lead: 'true' }, { head: true, '↳ close': true }, true]], 'rules/each part the other way by itself, one inside another with it, then all on');
  const far = tab(partsOf(on([{ tone: 'info', edge: 'a' }, { tone: 'neutral', edge: 'a' }], [{ name: 'dot', on: false, at: { tone: 'neutral', edge: 'a' } }] as Any), undefined)!).rows[0];
  is([far.cases['0'].name, far.cases['0'].where, far.cases['0'].on], ['dot: on · neutral', { tone: 'neutral' }, { dot: true }], 'rules/a part the default doesn’t have is shown on the nearest variant that has it');
  const big = on([{ v: 'a' }]), tall = (h: number): number => scaleOf(tableOn(big.base, { cols: [{ prop: 'v', values: ['a'] }], rows: [] }, () => ({ height: h, width: 10 } as Any)));
  is([tall(320), tall(640)], [1, 0.5], 'rules/a piece taller than 320 is drawn at the scale that makes it so');
}
/** Whether a table's row shows how much text fits: a part is on there so its text shows, and its name is the text's. */
const measuredIn = (row: Any): boolean => row.findAll((n: Any) => n.name === 'Measured').length > 0;
/** A variant's name, read as its values. */
const valuesOf = (n: string): Record<string, string> => Object.fromEntries(n.split(', ').map((x) => x.split('=')));
{
  // Against the set itself, for every component: nothing here reads the plan.
  const wrong: string[] = [], odd: string[] = [], unsaid: string[] = [], untrue: string[] = [], boards = new Set<string>(), off: string[] = [], wide: string[] = []; let grids = 0;
  for (const x of leads) {
    const set = setInDocs(F.host, F.page, x.id, F.brand), all = set.children.map((m: Any) => valuesOf(m.name)) as Record<string, string>[], many = (k: string): string[] => [...new Set(all.map((v) => v[k]))].filter(Boolean);
    for (const m of set.children) m._own.width = 320;
    const plan = planUsage(x, { modes, names }), f = (await drawUsage(F.host.api, F.parts, set, { ...plan, sheets: plan.sheets.filter((y) => y.id === 'variants') }, ctx())).frame as Any, has = f.children.length === 1;
    const switched = Object.entries((set.componentPropertyDefinitions ?? {}) as Record<string, { type: string; defaultValue?: unknown }>).filter(([, d]) => d.type === 'BOOLEAN');
    if (has !== (switched.length > 0 || Object.keys(all[0]).some((k) => many(k).length > 1))) odd.push(x.id);
    const shown = f.findAll((n: Any) => n.name === 'States')[0]?.findAll((n: Any) => n.name === 'specimen').map((n: Any) => valuesOf(n.mainComponent.name)) as Record<string, string>[] | undefined;
    if (many('state').length > 1) {
      grids++;
      const look = Object.keys(all[0]).find((k) => !['size', 'surface', 'inset', 'width', 'state'].includes(k) && many(k).length > 1 && !(x.figmaProperties?.slotAxes ?? []).some((s) => s.name === k || s.figmaName === k)) ?? 'state', key = (v: Record<string, string>): string => [v[look], v.state, v.surface].join(' ');
      const want = [...new Set(all.map(key))].sort(), got = (shown ?? []).map(key).sort();
      if (JSON.stringify(want) !== JSON.stringify(got)) wrong.push(`${x.id}: ${got.length} of ${want.length}`);
    }
    for (const t of f.findAll((n: Any) => n.name === 'Table')) { if (t.width !== 1560) wide.push(x.id); for (const c of t.findAll((n: Any) => n.name === 'Example')) if (c.width < 336 * (c.findAll((n: Any) => n.name === 'specimen')[0]?._own.zoomed ?? 1)) wide.push(x.id); }
    // Nothing is left out: each value of each property is on some example, each part that switches is switched once by itself, where the variant has it, and each example is
    // what its name says. All read off the set and the copies.
    if (has) {
      const copies = f.findAll((n: Any) => n.name === 'specimen') as Any[], on = copies.map((n) => valuesOf(n.mainComponent.name)) as Record<string, string>[];
      const bare = Object.keys(all[0]).filter((k) => new Set(on.map((v) => v[k])).size < many(k).length);
      const flipped = (k: string, d: { defaultValue?: unknown }): boolean => copies.some((c) => c.componentProperties[k].value !== d.defaultValue && c.findAll((n: Any) => n.componentPropertyReferences?.visible === k).length > 0 && switched.filter(([o, e]) => o !== k && !(k.startsWith('↳') && !o.startsWith('↳')) && c.componentProperties[o].value !== e.defaultValue).length === 0);
      bare.push(...switched.filter(([k, d]) => !flipped(k, d)).map(([k]) => k));
      if (bare.length || texts(f).some((t) => t.includes('Not shown here'))) unsaid.push(`${x.id}: ${bare.join(', ')}`);
      // A row's name is tinted where a part that is off by default is on, and no example's ground ever is.
      for (const row of f.findAll((n: Any) => n.name === 'Row' && !measuredIn(n))) {
        const name = row.children.find((c: Any) => c.name === 'Name'), cells = row.children.filter((c: Any) => c.name === 'Example');
        const on = cells.flatMap((c: Any) => c.findAll((n: Any) => n.name === 'specimen')).some((e: Any) => switched.some(([k, d]) => !d.defaultValue && e.componentProperties[k].value) || Object.entries(valuesOf(e.mainComponent.name)).some(([k, v]) => v === 'true' && all[0][k] === 'false'));
        if ((!!name && colorOf(name) === 'color/foreground/brand-subtle') !== on || cells.some((c: Any) => colorOf(c) === 'color/foreground/brand-subtle')) untrue.push(x.id);
      }
      const under = copies.filter((e) => e.parent.name === 'See-through');
      if (under.length) boards.add(under.length === copies.length ? x.id : `${x.id}, in part`);
      for (const e of under) if (Math.abs(e.parent.width - e.mainComponent.width * (e._own.zoomed ?? 1)) > 1 || e.parent.children.map((c: Any) => c.name).join() !== 'Squares,specimen' || e.x || e.y) off.push(x.id);
    }
    set.remove(); f.remove();
  }
  is(unsaid, [], 'every/each value of each property is shown, and each part switched by itself: no sheet says anything is left out');
  is([...new Set(untrue)], [], 'every/a name is tinted where a part that is off by default is on, and nothing else is');
  is([[...boards], off], [['veil'], []], 'every/a checkerboard as big as the example is under each that is nothing but a see-through fill, and under no other');
  is(odd, [], 'every/Variants is there for each set with a property to choose or a part to switch, and for no other');
  ok(grids > 0 && !wrong.length, `every/each table holds every value in every state its set has, once, on each surface (${wrong.join('; ') || grids})`);
  is([...new Set(wide)], [], 'every/each table is 1560 wide, and a field fits in every cell');
}
{
  // Counted from the set, whatever the definition says.
  const set = setInDocs(F.host, F.page, 'text-field', F.brand, (n) => !n.includes('size=large') && !n.includes('status=success')), f = (await drawUsage(F.host.api, F.parts, set, planUsage(def('text-field'), { modes, names }), ctx())).frame as Any;
  ok(texts(f).some((t) => t.startsWith('42 variants: 3 statuses, 2 sizes, 7 states.')), 'table/In this set: a size and a status taken out are not counted');
  ok(!texts(f.children[1]).includes('success'), 'table/and the status has no column');
  set.remove(); f.remove();
}

// ── right to left (#5510, #7135) ──
{
  const plain = (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>).aurora, arabic = { ...plain, id: 'aurora-arabic', typography: { ...plain.typography, scripts: { arabic: { font: 'Noto Sans Arabic' } } }, rtlComponents: Object.keys(RTL_CHOICES) } as unknown as BrandInput, files = arabicFiles(brandTheme(arabic as never));
  const host = wholeFile((f) => files[f] ?? JSON.parse(readFileSync(join(HERE, '../../packages/engine/out/figma/aurora', f), 'utf8'))), page = host.page('Fields'), parts = host.page('↳ File Components'), script = host.cols.find((c) => c.name === 'script')!, modeId = script.modes.find((m) => m.name === 'arabic')!.modeId;
  host.current = page; await ensureDocsParts(host.api, parts, PARTS);
  const m = await usageModes(host.api), rtl = (id: string): boolean => id in RTL_CHOICES, draw = async (id: string, has = true): Promise<{ f: Any; turned: Any; misses: string[] }> => {
    const set = setInDocs(host, page, id, arabic), turned = has ? turnedInDocs(host, page, `rtl/${id}`, arabic) : undefined;
    const d = await drawUsage(host.api, parts, set, planUsage(def(id), { modes: m.modes, names, rtl }), { modes: m.pin, links: {}, brand: 'Aurora', ...(turned ? { turned: { set: turned, pin: { collection: script, modeId } } } : {}) });
    return { f: d.frame, turned, misses: d.misses };
  };
  const secOf = (f: Any): Any => f.findAll((n: Any) => n.name === 'Right to left' && n.type === 'FRAME')[0];
  for (const id of Object.keys(RTL_CHOICES).filter((x) => leadsPanel(x))) {
    const { f, turned, misses } = await draw(id), sec = secOf(f), copies = sec?.findAll((n: Any) => n.name === 'specimen') as Any[] | undefined, all = turned.children.map((c: Any) => valuesOf(c.name)) as Record<string, string>[];
    // A row's states are on the part inside it (Q3 C), and its look there.
    const inner = (copies ?? []).map((c) => c.findAll((n: Any) => n.componentProperties?.state)[0]?.componentProperties);
    if (!('state' in all[0]) && def(id).states.length) is([...new Set(inner.map((v) => `${v.selection.value} ${v.state.value}`))], ['rest', 'disabled'].flatMap((state) => (def((def(id).anatomy!.parts as Any).control.nests).variants as Any).selection.map((l: string) => `${l} ${state}`)), `rtl/${id}: each selection in the two states a right-to-left part has, set on that part`);
    else {
      const look = Object.keys(all[0]).find((k) => !['size', 'state'].includes(k) && new Set(all.map((v) => v[k])).size > 1)!, key = (v: Record<string, string>): string => `${v[look]} ${v.state}`;
      is([...new Set((copies ?? []).map((c) => key(valuesOf(c.mainComponent.name))))].sort(), [...new Set(all.map(key))].sort(), `rtl/${id}: each ${look} in each state its right-to-left set has`);
    }
    ok(!!copies?.length && copies.every((c) => c.mainComponent.parent === turned), `rtl/${id}: every example is the right-to-left set’s`);
    const english = (copies ?? []).flatMap((c) => texts(c)).filter((t) => /[A-Za-z]{3}/.test(t));
    ok(!!copies?.length && copies.every((c) => c.explicitVariableModes[script.id] === modeId) && !english.length, `rtl/${id}: in Arabic, in its script’s mode (${english.join(', ') || 'no English left'})`);
    // Only the parts somebody switches on, each once, and where a field holds a value.
    const sw = Object.entries((turned.componentPropertyDefinitions ?? {}) as Record<string, Any>).filter(([, d]) => d.type === 'BOOLEAN'), off = sw.filter(([, d]) => !d.defaultValue).map(([k]) => k);
    const turnedOn = (copies ?? []).filter((c) => c.parent.name !== 'Measured').map((c) => ({ c, by: sw.filter(([k, d]) => c.componentProperties[k].value !== d.defaultValue).map(([k]) => k) })).filter((x) => x.by.length);
    const wrongly = turnedOn.filter((x) => x.by.some((k) => !off.includes(k)) || (all.some((v) => v.state === 'filled') && valuesOf(x.c.mainComponent.name).state !== 'filled')).length;
    is([wrongly, turnedOn.length], [0, off.length + (off.length > 1 ? 1 : 0)], `rtl/${id}: each part that is off by default switched on, then all of them, holding a value where it can`);
    ok(f.children[1].children[1].children[1].children.at(-1) === sec && !misses.length, `rtl/${id}: the section is the last on Variants, with nothing missed (${misses.join('; ')})`);
  }
  const { f } = await draw('text-field'), line = texts(secOf(f));
  ok(line.includes('The rtl/text-field set. It has rest, filled and disabled; the other states look as they do left to right. A tinted name is a part that is off by default.') && texts(f).some((t) => t.includes('\n36 more in rtl/text-field.')), 'rtl/the section says which set and states these are, and the count names it too');
  const none = await draw('text-field', false);
  ok(!secOf(none.f) && none.f.children.length === 3 && !none.misses.length && !texts(none.f).some((t) => t.includes('more in rtl/')), 'rtl/the set isn’t in the file: no section, and nothing missed');
  const has = (id: string, r?: (x: string) => boolean | undefined): string[] => { const v = planUsage(def(id), { names, rtl: r }).sheets.find((s) => s.id === 'variants')!; return [...v.notes.slice(1).flatMap((n) => n.text), ...v.sections.map((s) => s.title)]; };
  is(has('button', () => false), ['It has no set of its own. What changes is on Guidance.', 'Sizes', 'States', 'Optional parts', 'Inset', 'How much text fits'], 'rtl/Button, which has no such set, says where to read what changes');
  is([has('button'), has('button', () => undefined), has('text-field')], [['Sizes', 'States', 'Optional parts', 'Inset', 'How much text fits'], ['Sizes', 'States', 'Optional parts', 'Inset', 'How much text fits'], ['Sizes', 'States', 'Optional parts', 'How much text fits']], 'rtl/a brand with no Arabic has none of it');
  ok(Object.values(RTL_SAMPLES).every((t) => !/[A-Za-z]/.test(t)), 'rtl/the samples hold no Latin letters');
}

// ── what they cost, beside the panel they took the place of ──
{
  const O = fileOf('harbor'), lib = O.host.page('Library');
  for (const id of DOC_BLOCK_DEFS) setInDocs(O.host, lib, id, O.brand);
  await ensureDocBlock(O.host.api, O.parts);
  O.host.current = O.page;
  const sum = { sheets: [0, 0, 0], panel: [0, 0, 0], variants: [0, 0, 0] }, dear: string[] = [], over: string[] = [], lost: string[] = [], heavy: string[] = [], missed: string[] = [];
  for (const x of leads) {
    const s = setInDocs(F.host, F.page, x.id, F.brand), whole = planUsage(x, { modes, names }), at = whole.sheets.findIndex((y) => y.id === 'variants');
    // The panel had no Variants, so that sheet is drawn by itself and held to a ceiling of its own.
    if (at >= 0) {
      const only = { ...whole, sheets: [whole.sheets[at]] }, w2 = F.host.writes, v = await drawUsage(F.host.api, F.parts, s, only, ctx()), f = v.frame as Any, wrote = F.host.writes - w2;
      const own = f.findAll((n: Any) => !F.host.instanceAbove(n, false)).length, n = f.findAll((y: Any) => y.name === 'specimen').length;
      if (f.children.length) lost.push(...undrawn(only, f).map((w) => `${x.id}: ${w}`));
      if (v.misses.length) missed.push(`${x.id}: ${v.misses.join('; ')}`);
      // A place, a copy and a share of the names around them: typed from the largest grids, with a little over. One that is measured has a caption of its own, too.
      const m = f.findAll((y: Any) => y.name === 'Measured').length;
      if (own > 40 + 5 * n + 8 * m || wrote > 300 + 70 * n + 70 * m) dear.push(`${x.id}: ${own} layers and ${wrote} writes for ${n} examples`);
      sum.variants[0] += own; sum.variants[1] += wrote; sum.variants[2] += n;
      f.remove();
    }
    const a = F.host.writes + F.host.reads, w0 = F.host.writes, plan = { ...whole, sheets: whole.sheets.filter((y) => y.id !== 'variants') }, d = await drawUsage(F.host.api, F.parts, s, plan, ctx());
    await d.mark();
    const calls = F.host.writes + F.host.reads - a, writes = F.host.writes - w0, n = layers(d.frame).length;
    lost.push(...undrawn(plan, d.frame).map((w) => `${x.id}: ${w}`));
    if (d.misses.length) missed.push(`${x.id}: ${d.misses.join('; ')}`);
    s.remove(); (d.frame as Any).remove();
    const t = setInDocs(O.host, O.page, x.id, O.brand), b = O.host.writes + O.host.reads, w1 = O.host.writes;
    await drawOlderPanel(O.host.api, t, x, { names });
    const was = O.host.writes + O.host.reads - b, wrote = O.host.writes - w1, panel = O.page.children.find((k: Any) => k.name.endsWith(' usage')), pn = layers(panel).length;
    panel.remove(); t.remove();
    if (n > pn || calls > was) over.push(`${x.id}: ${n} layers and ${calls} calls, over ${pn} and ${was}`);
    if (writes > wrote * 1.8) heavy.push(`${x.id}: ${writes} writes, over ${wrote}`);
    sum.sheets[0] += n; sum.sheets[1] += calls; sum.sheets[2] += writes; sum.panel[0] += pn; sum.panel[1] += was; sum.panel[2] += wrote;
  }
  is(missed, [], `every/all ${leads.length} components draw with nothing missed`);
  is(lost.slice(0, 5), [], 'every/no planned word is left undrawn');
  is(over, [], 'cost/no component’s Overview and Guidance take more layers or more calls to Figma than its panel');
  // Reads outnumber writes about fifteen to one, so writes are held apart. The ceilings are typed: most components make more than their
  // panel, Icon button the most more, at 1.75 times with Built from, Used in and the four places for a brand's words (#7135).
  is(heavy, [], 'cost/no component writes more than 1.8 times what its panel did');
  ok(sum.sheets[2] <= sum.panel[2] * 1.15, `cost/all of them together write at most 1.15 times what the panels did (${sum.sheets[2]}; the panels, ${sum.panel[2]})`);
  is(dear, [], 'cost/no Variants sheet takes more than its ceiling, by how many examples it has');
  console.log(`    Variants: ${sum.variants[0]} layers and ${sum.variants[1]} writes for ${sum.variants[2]} examples`);
  console.log(`    ${leads.length} components: sheets ${sum.sheets[0]} layers, ${sum.sheets[1]} calls; panels ${sum.panel[0]} layers, ${sum.panel[1]} calls`);
}

{
  // STATES FROM THE PART INSIDE (Q3 C): every component whose set has none and whose part shows them, asked of the definitions.
  const P = fileOf('harbor');
  P.host.current = P.page;
  await ensureDocsParts(P.host.api, P.parts, PARTS);
  const own = await usageModes(P.host.api), as = ctx({ modes: own.pin });
  const whose = componentDefs.filter((d) => leadsPanel(d.id) && d.states.length && !d.figmaProperties?.stateAxis && Object.values((d.anatomy?.parts ?? {}) as Record<string, Any>).some((p) => p.nesting?.kind === 'nest-exposed' && p.nesting.expose.includes('state')));
  ok(whose.length > 0, `inside/there are components whose part has their states (${whose.length})`);
  for (const x of whose) {
    const set = setInDocs(P.host, P.page, x.id, P.brand), d = await drawUsage(P.host.api, P.parts, set, planUsage(x, { modes, names }), as);
    const part = Object.values(x.anatomy!.parts as Record<string, Any>).find((p) => p.nesting?.kind === 'nest-exposed')!, inner = def(part.nests), looks = (inner.variants as Any).selection as string[];
    const at = (d.frame as Any).findAll((n: Any) => n.name === 'States' && n.type === 'FRAME')[0].findAll((n: Any) => n.name === 'Row') as Any[];
    const on = at.map((r) => r.children.filter((c: Any) => c.name === 'Example').map((c: Any) => { const v = c.findAll((n: Any) => n.componentProperties?.state)[0].componentProperties; return `${v.selection.value} ${v.state.value}`; }));
    is([on, d.misses], [inner.figmaProperties!.stateAxis!.values.map((s) => looks.map((l) => `${l} ${s}`)), []], `inside/${x.id}: each look in each state, set on the part inside`);
    (d.frame as Any).remove(); set.remove();
  }
  // A part Figma won't set leaves its cell empty: an example in another state than its name says would be wrong.
  const set = setInDocs(P.host, P.page, 'checkbox-row', P.brand);
  for (const n of set.findAll((n: Any) => n.componentProperties?.state)) { const to = n._own._variantOf; n._own._variantOf = (self: Any, v: Any) => { if (v.state === 'hover') throw new Error('in setProperties: Unable to find a variant with those property values'); to(self, v); }; }
  const d = await drawUsage(P.host.api, P.parts, set, planUsage(def('checkbox-row'), { modes, names }), as);
  const rows = (d.frame as Any).findAll((n: Any) => n.name === 'States' && n.type === 'FRAME')[0].findAll((n: Any) => n.name === 'Row') as Any[];
  is([rows.map((r) => r.children.filter((c: Any) => c.name === 'Example' && c.children.length).length), d.misses], [[3, 0, 3, 3, 3], ['unchecked', 'checked', 'indeterminate'].map((v) => `the part inside checkbox-row has no selection ${v}, state hover`)], 'inside/a state the part lacks has no example, and is named');
}

{
  // WHAT STANDS ON A CHECKERBOARD (Q3): a piece that is nothing but a see-through fill. Scrim has no set and so no sheet, and is one all the same.
  const S = fileOf('harbor'), one = (id: string): Any => setInDocs(S.host, S.page, id, S.brand).children[0], look = (n: Any): boolean => seeThrough(n, S.host.vars as never);
  is(['veil', 'scrim', 'banner', 'image', 'button', 'focus-ring', 'skeleton'].map((id) => [id, look(one(id))]), [['veil', true], ['scrim', true], ['banner', false], ['image', false], ['button', false], ['focus-ring', false], ['skeleton', false]], 'see-through/a Veil and a Scrim are, and nothing with something in it, a border or a solid fill is');
  const veil = one('veil'), solid = { type: 'SOLID', visible: true, opacity: 1, color: { r: 0, g: 0, b: 0 } }, as = (o: object): boolean => look({ children: [], fills: veil.fills, strokes: [], effects: [], ...o });
  is([as({}), as({ fills: [] }), as({ fills: [solid] }), as({ fills: [{ ...solid, opacity: 0.5 }] }), as({ strokes: [solid] }), as({ effects: [{ type: 'DROP_SHADOW', visible: true }] }), as({ children: [{ visible: false }] })], [true, false, false, true, false, false, true], 'see-through/by its fills, its border, its shadow and what is in it');
  const vars = [{ id: 'a', name: 'a', valuesByMode: { light: { r: 0, g: 0, b: 0, a: 1 }, dark: { type: 'VARIABLE_ALIAS', id: 'b' } } }, { id: 'b', name: 'b', valuesByMode: { one: { r: 0, g: 0, b: 0, a: 0.4 } } }], bound = { ...solid, boundVariables: { color: { id: 'a' } } };
  is([seeThrough({ fills: [bound] } as never, vars), seeThrough({ fills: [bound] } as never, [vars[0]])], [true, false], 'see-through/by any mode of its color, through a variable that names another');
  is([checksSvg(4, 4, 2).match(/M[^Z]*Z/g), checksSvg(3, 2, 2).match(/M[^Z]*Z/g)], [['M0 0L2 0L2 2L0 2Z', 'M2 2L4 2L4 4L2 4Z'], ['M0 0L2 0L2 2L0 2Z']], 'see-through/every other square, and none past the edge');
}

{
  // A SWITCH FIGMA REFUSES: its example would show what its name denies, so the cell is left empty and the run says so.
  const R = fileOf('harbor'); R.host.current = R.page; await ensureDocsParts(R.host.api, R.parts, PARTS);
  const look = await usageModes(R.host.api), set = setInDocs(R.host, R.page, 'text-field', R.brand), plan = planUsage(def('text-field'), { modes: look.modes, names }), put = (): ReturnType<typeof drawUsage> => drawUsage(R.host.api, R.parts, set, plan, ctx({ modes: look.pin }));
  const partsOn = (f: Any): Any[] => f.findAll((n: Any) => n.name === 'Optional parts' && n.type === 'FRAME')[0].findAll((n: Any) => n.name === 'Row'), cells = (row: Any): Any[] => row.children.filter((c: Any) => c.name === 'Example');
  R.host.refuseShow = true;
  const no = await put(); R.host.refuseShow = false;
  is([partsOn(no.frame).flatMap(cells).map((c: Any) => c.children.length), no.misses.filter((m) => m.includes('could not be shown'))], [Array(12).fill(0), ['text-field could not be shown with leading icon on', 'text-field could not be shown with trailing icon on', 'text-field could not be shown with message on', 'text-field could not be shown with leading icon on, trailing icon on, message on']], 'refused/a switch Figma refuses leaves its cell empty, and is named');
  (no.frame as Any).remove();
  // ONE ROW HEIGHT: a part switched on can make an example taller than its variant, known once Figma has laid it out.
  const d = await put(), rows = partsOn(d.frame), tall = (): number[] => [...new Set(rows.flatMap((x: Any) => x.children.map((c: Any) => c.height)))] as number[], was = tall();
  const one = rows[2].findAll((n: Any) => n.name === 'specimen')[0]; one._own.height = 151;
  await d.mark();
  is([was.length, tall()], [1, [151 + 32]], 'rows/all of a table’s are as tall as its tallest example came out');
}

{
  // HOW MUCH TEXT FITS (step 4). The room first, on layers typed here.
  let seq = 0;
  const box = (o: Any, ...children: Any[]): Any => {
    const n: Any = { id: `n${++seq}`, type: 'FRAME', visible: true, children, findAll: (p: (x: Any) => boolean): Any[] => children.flatMap((c) => [...(p(c) ? [c] : []), ...(c.findAll?.(p) ?? [])]), ...o };
    for (const c of children) c.parent = n;
    return n;
  };
  const label = (o: Any = {}): Any => box({ type: 'TEXT', componentPropertyReferences: { characters: 'label#1:0' }, fontName: { family: 'Inter', style: 'Regular' }, fontSize: 16, width: 40, ...o });
  const both = (of: Any): { room: number; wide: number } => roomFor(of, textFor(of, 'label')!), room = (of: Any): number => both(of).room;
  const row = (o: Any, ...k: Any[]): Any => box({ layoutMode: 'HORIZONTAL', layoutSizingHorizontal: 'HUG', ...o }, ...k);
  is([
    room(row({ paddingLeft: 16, paddingRight: 24 }, label())),
    room(row({ itemSpacing: 8 }, box({ width: 20 }), label(), box({ width: 30 }))),
    room(row({ itemSpacing: 8 }, box({ width: 20, visible: false }), label(), box({ width: 30, layoutPositioning: 'ABSOLUTE' }))),
    room(row({}, label({ maxWidth: 224 }))),
    room(row({ strokesIncludedInLayout: true, strokeLeftWeight: 2, strokeRightWeight: 3 }, label())),
    room(row({ strokesIncludedInLayout: false, strokeLeftWeight: 2, strokeRightWeight: 3 }, label())),
    room(row({ paddingLeft: 10 }, box({ layoutMode: 'VERTICAL', paddingRight: 5 }, box({ width: 200 }), label()))),
    room(row({ itemSpacing: 10 }, box({ width: 200, layoutSizingHorizontal: 'FILL', minWidth: 30 }), label())),
    room(row({ itemSpacing: 10 }, box({ width: 200, layoutSizingHorizontal: 'FILL' }), label({ layoutSizingHorizontal: 'FILL' }))),
    room(row({ itemSpacing: 10, layoutWrap: 'WRAP' }, label(), box({ width: 200 }))),
    room(row({ paddingLeft: 400 }, label())),
  ], [280, 254, 320, 224, 315, 320, 305, 280, 155, 320, 0], 'fits/the room is the width less padding, gaps, borders and the layers that show beside it, up to its cap');
  is([[{ layoutSizingHorizontal: 'FIXED', width: 560 }, {}], [{ layoutSizingHorizontal: 'FIXED', width: 240 }, {}], [{ width: 900 }, {}], [{ paddingLeft: 16 }, { maxWidth: 224 }], [{ layoutSizingHorizontal: 'FIXED', width: 320, paddingLeft: 16 }, { maxWidth: 224 }]].map(([o, l]) => { const x = both(row(o, label(l))); return [x.wide, x.room]; }), [[560, 560], [240, 240], [320, 320], [240, 224], [320, 224]], 'fits/how wide: a component with a width of its own at that, one that follows its words at 320, or at the widest its text lets it get');
  const pad = { paddingLeft: 12, paddingRight: 12 }, hug = { layoutSizingHorizontal: 'HUG' }, fill = { layoutSizingHorizontal: 'FILL' }, sets = (of: Any): boolean => contained(of, textFor(of, 'label')!);
  is([sets(row(pad, label())), sets(row({}, box({ ...pad, ...hug }, box(hug, label())))), sets(row({ ...pad, layoutSizingHorizontal: 'FIXED', width: 320 }, label())), sets(row({}, box({ ...pad, ...fill }, label()))), sets(row({}, label())), sets(row({ paddingRight: 12 }, label())), sets(row(pad, box({ ...pad, ...fill }, label())))], [true, true, false, false, false, false, false], 'fits/measured only where the nearest box with room on both sides of the words hugs them');
  const item = (name: string, o: Any = {}): Any => box({ type: 'INSTANCE', name, layoutMode: 'HORIZONTAL', width: 64, ...pad, ...hug, ...o }, label());
  is([room(row({ itemSpacing: 10 }, item('tab1'), item('tab2'), item('tab3'))), room(row({ itemSpacing: 10 }, item('tab1', fill), item('tab2', fill))), room(row({ itemSpacing: 10 }, item('tab1'), item('tab2'), item('tab3', { visible: false }), box({ width: 50 }))), textFor(row({}, item('tab1')), 'label')?.on, textFor(row({}, item('tab1'), item('mark2')), 'label')?.on],
    [(320 - 20) / 3 - 24, (320 - 10) / 2 - 24, (320 - 20 - 50) / 2 - 24, undefined, undefined], 'fits/the items of a row share it equally, whichever shows, and one by itself is no row');
  const hidden = (by?: string): Any => box({ visible: false, ...(by ? { componentPropertyReferences: { visible: by } } : {}) }, label());
  is([textFor(row({}, hidden('help#3:1')), 'label')?.on, textFor(row({}, hidden()), 'label')?.on, textFor(row({}, box({ type: 'INSTANCE' }, label())), 'label')?.on, textFor(row({}, label()), 'value')?.on], [['help'], undefined, undefined, undefined], 'fits/where a text shows: with the part it’s in switched on, and never in a component inside, or under another name');
  is(room(row({ itemSpacing: 8 }, hidden('help'), box({ width: 50, visible: false, componentPropertyReferences: { visible: 'help#3:1' } }), box({ width: 70, visible: false, componentPropertyReferences: { visible: 'icon#4:1' } }))), 262, 'fits/a layer switched on with it takes its room');
  // Then the measuring, in a font where every character is 10 wide.
  let gone = 0;
  const probe: Any = { get width() { return String(this.characters).length * 10 * (this.fontSize / 16); }, remove() { gone++; } }, many: Any[] = [], fit = fitter(() => { many.push(probe); return probe; }, async (f) => f.family !== 'Missing');
  const at = async (width: number, o: Any = {}): Promise<unknown> => { const of = row({ paddingLeft: 320 - width }, label(o)), x = await fit.fit(of, textFor(of, 'label')!, 'One two three four'); return x && [x.chars, x.words]; };
  is([await at(320), await at(139), await at(130), await at(25), await at(140, { fontSize: 32 }), await at(5), await at(0), await at(300, { fontName: Symbol('mixed') }), await at(300, { fontName: { family: 'Missing', style: 'Regular' } })],
    [[32, 'One two three four'], [13, 'One two three'], [13, 'One two three'], [2, 'On'], [7, 'One two'], undefined, undefined, undefined, undefined], 'fits/how many characters, and as many whole words as go in, or part of one where none does');
  is([many.length > 0, many.length === gone, probe.textAutoResize], [true, true, 'WIDTH_AND_HEIGHT'], 'fits/each layer made to measure with is taken away');

  // WHICH TEXTS, AND WHAT THE DEFINITION SAYS: typed from the definitions.
  const said = (id: string): unknown => { const x = planUsage(def(id), { modes, names }).sheets.find((y) => y.id === 'variants')?.sections.find((y) => y.id === 'fits'); return x && [x.fit?.name ?? '', ...x.rows.map((r) => `${r.name}: ${r.text}`), ...(x.fit?.row ? [`if measured, ${x.fit.row.name}: ${x.fit.row.text}`] : [])]; };
  is(['button', 'text-field', 'password-field', 'checkbox-row', 'number-input', 'toast', 'divider', 'dialog', 'tabs', 'segmented-control', 'avatar', 'counter', 'slider'].map((id) => said(id) ?? null), [
    ['label', 'label: Aim for 3 words or fewer. A longer one wraps to a second line.'],
    ['entered text', 'entered text: A longer one scrolls.'],
    ['placeholder', 'entered text: A longer one scrolls.'],
    ['label', 'label: A longer one wraps to a second line.', 'help text: A longer one wraps to a second line.'],
    ['suffix text', 'placeholder: A longer one scrolls.', 'prefix text: A longer one makes it wider.', 'suffix text: A longer one makes it wider.'],
    ['', 'message: A longer one wraps to a second line.'],
    ['label', 'label: Aim for about 1 word, and 2 at most. A longer one wraps to a second line.'],
    ['title text', 'title text: A longer one wraps to a second line.', 'description text: Aim for 2 sentences or fewer. A longer one wraps to more lines.'],
    ['tab label', 'if measured, tab label: Aim for 2 words or fewer. A longer one makes it wider.'],
    ['segment label', 'if measured, segment label: Aim for 2 words or fewer. A longer one makes it wider.'],
    null, null, null,
  ], 'fits/which text is the main one, and what the definition says of each');

  // DRAWN, in a file whose every character is half its size wide.
  const plain = (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>).harbor, arabic = { ...plain, id: 'harbor-fits', typography: { ...plain.typography, scripts: { arabic: { font: 'Noto Sans Arabic' } } }, rtlComponents: ['text-field'] } as unknown as BrandInput, files = arabicFiles(brandTheme(arabic as never));
  const H = wholeFile((f) => files[f] ?? JSON.parse(readFileSync(join(HERE, '../../packages/engine/out/figma/harbor', f), 'utf8'))), page = H.page('Fits'), parts = H.page('↳ File Components');
  H.current = page; H.measure = (o) => String(o.characters).length * o.fontSize / 2;
  const look = await usageModes(H.api);
  const draw = async (id: string): Promise<{ line: string | null; cells: [string, string[]][]; heads: string[]; rows: string[]; misses: string[] }> => {
    const set = setInDocs(H, page, id, arabic), d = await drawUsage(H.api, parts, set, planUsage(def(id), { modes: look.modes, names }), ctx({ modes: look.pin })), sec = (d.frame as Any).findAll((n: Any) => n.name === 'How much text fits' && n.type === 'FRAME')[0], left = page.children.filter((n: Any) => n.type === 'TEXT').length;
    const words = (i: Any): string[] => i.findAll((n: Any) => n.type === 'TEXT' && /^label/.test(String(n.componentPropertyReferences?.characters)) && !(function up(x: Any): boolean { return !!x && (x.name === 'label' && x.type === 'INSTANCE' || up(x.parent)); })(n)).map((n: Any) => String(n.characters));
    const got = { line: sec ? texts(sec)[1] : null, heads: sec?.findAll((n: Any) => n.name === 'Head').flatMap(texts) ?? [], cells: sec?.findAll((n: Any) => n.name === 'Measured').map((n: Any) => [n.findAll((c: Any) => c.name === 'Caption')[0].characters, words(n.findAll((c: Any) => c.name === 'specimen')[0])]) ?? [], rows: sec?.findAll((n: Any) => n.name === 'Name' && n.type === 'TEXT').map((n: Any) => n.characters) ?? [], misses: [...d.misses, ...(left ? [`${left} texts left on the page`] : [])] };
    (d.frame as Any).remove(); set.remove();
    return got as Any;
  };
  const at320 = 'About how many characters fit on one line, 320 wide, a small phone’s width. Measured with the same sample sentence each time.';
  // What a text's number should be, worked out from the set's own numbers by hand below: 320 less the sides, over half the type size.
  const b = await draw('button');
  is([b.heads, b.rows, b.misses, b.line], [['small', 'medium', 'large'], ['label'], [], at320], 'fits/button: its label in each size, and how wide they are');
  const own = setInDocs(H, page, 'button', arabic), byHand = ['small', 'medium', 'large'].map((size) => { const m = own.children.find((c: Any) => valuesOf(c.name).size === size), t = m.findAll((n: Any) => n.type === 'TEXT')[0]; return Math.floor((320 - m.paddingLeft - m.paddingRight) / (t.fontSize / 2)); });
  own.remove();
  is(b.cells.map(([c, [w]]) => [c, w.length <= Number(/\d+/.exec(c)), FIT_SENTENCE.startsWith(w), FIT_SENTENCE[w.length] ?? ' ']), byHand.map((n) => [`about ${n} characters`, true, true, ' ']), 'fits/button: as many characters as its padding and type leave room for, and whole words of the sentence in each');
  for (const [id, one] of [['tabs', 'tab label'], ['segmented-control', 'segment label']] as const) {
    const x = await draw(id), n = Number(/\d+/.exec(x.cells[0][0]));
    is([x.cells.length, x.cells.every(([, w]) => w.length > 2 && new Set(w).size === 1 && FIT_SENTENCE.startsWith(w[0])), n > 5 && n < 20, x.rows, x.misses, x.line], [3, true, true, [one], [], at320.replace('. M', '. Each of the 3 holds as much. M')], `fits/${id}: each item has an equal share, and all say as much`);
  }
  const tip = await draw('tooltip');
  is(tip.line, at320.replace('320 wide, a small phone’s width', '240 wide, the widest it gets'), 'fits/tooltip, whose text stops it at 240');
  const counted: string[] = [];
  for (const id of ['text-field', 'checkbox-row', 'switch-row', 'field-label', 'link', 'dialog', 'banner', 'toast', 'progress']) { const x = await draw(id); if (x.line !== 'What a longer text does.' || x.cells.length || !x.rows.length || x.misses.length) counted.push(id); }
  is(counted, [], 'fits/a component that fills its space, or has no edge of its own around its words, has no count, and keeps what a longer text does');
  is([(await draw('menu')).line, (await draw('steps')).line], [null, null], 'fits/one whose items aren’t measured has nothing to say of them');
}

console.log(failed ? `\n${failed} FAILED of ${count}` : `\n✅ ALL PASS — ${count} assertions executed`);
if (failed) process.exit(1);
