/**
 * THE TWO USAGE SHEETS (#4488, PR 6): what Overview and Guidance say (`usage-plan.ts`) and how they're drawn
 * (`usage-sheet.ts`), over a brand's committed emission and the engine's own component plans (`plan-set.ts`). Titles, order
 * and widths are typed by hand from the drawing approved on #4488. The host lays nothing out, so where a number lands isn't
 * checked here: `test-doc-panel.ts` holds the markers' places, which both drawings share (`part-markers.ts`).
 *
 *   npx tsx apps/plugin/test-usage-sheet.ts
 *
 * Mutations, each failing the line named:
 *   leave out `note(overview, W.changed, …)`                    → `words/<def>`, every component
 *   draw no States where the set has no property for them       → `words/checkbox-row`, `radio-row`, `switch-row`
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
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { componentDefs } from '@prism3/engine/components';
import { themedFile, wholeFile, type DocsHost } from './docs-shim';
import { setInDocs } from './plan-set';
import { DOC_BLOCK_DEFS, ensureDocBlock } from './src/doc-block';
import { drawOlderPanel, linkLine, planOlderPanel } from './older-usage-panel';
import { codeRuns, familyRef, leadsPanel, panelFamily, usageModes, wholeDraw } from './src/doc-panel';
import { badgePart, ensureDocsParts, headerPart, rowPart, sectionPart, stagePart, textPart } from './src/docs-parts';
import { linkedDefs, planUsage, type UsagePlan } from './src/usage-plan';
import { drawUsage, memberFor, usageExamples, type UsageContext } from './src/usage-sheet';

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
      const has = x ? [...(x.stages ?? []).flatMap((g) => g.examples.map((e) => e.caption)), ...x.rows.flatMap((r) => (r.text ?? '').split(' · ')), ...(x.line.endsWith(' in code only.') ? x.line.replace(/ exists? in code only\.$/, '').toLowerCase().split(/, | and /) : [])] : row?.values.map(bare) ?? [];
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
    ['overview', ['About', 'When to use', 'When not to use', 'Last changed'], ['At a glance', 'Anatomy', 'Sizes', 'States', 'Properties', 'In this family', 'Built from', 'Used in', 'Related']],
    ['guidance', ['How to use it', 'Right to left'], ['Do and Don’t', 'Accessibility', 'Content']],
  ], 'plan/Button: the approved drawing’s two sheets, in its order');
  ok(p.sheets[1].notes[1].text.includes('Use `rtl/button` on right-to-left pages.'), 'plan/right to left: the set to use is named where the brand has one');
  const glance = p.sheets[0].sections[0];
  is(glance.stages!.map((s) => [s.mode ?? 'inverse', s.examples.map((e) => e.caption)]), [['light', ['filled, light', 'outline, light', 'text, light']], ['dark', ['filled, dark', 'outline, dark', 'text, dark']], ['inverse', ['filled, inverse', 'outline, inverse', 'text, inverse']]], 'plan/At a glance: each appearance in Light, in Dark and on the inverse surface');
  is(p.sheets[0].sections[4].rows.find((r) => r.name === 'size')?.text, 'small · medium (default) · large. Chosen once, when placed.', 'plan/a size row runs small to large, with the default marked');
  is(p.sheets[0].sections[3].line, 'Inactive exists in code only.', 'plan/States: the one no variant shows is said to be in code only');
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
  const states = planUsage(def('switch-row'), { names }).sheets[0].sections.find((x) => x.id === 'states');
  is([states?.line, states?.rows, states?.stages], ['Not a property in Figma.', [{ name: 'States', text: 'rest · hover · pressed · pending · focus visible · disabled · read only' }], undefined], 'rows/a set with no state property names its states in words');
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
  const f = d.frame as Any, [overview, guidance] = f.children as Any[];
  is([f.name, f.layoutMode, f.itemSpacing, f.fills], ['Buttons usage', 'HORIZONTAL', 200, []], 'draw/one frame holds both, side by side, with no color of its own');
  is([overview, guidance].map((s) => [s.name, s.width]), [['Overview', 2200], ['Guidance', 2200]], 'draw/two sheets, 2200 wide');
  is([overview, guidance].map((s) => colorOf(s)), ['color/background/primary', 'color/background/primary'], 'draw/the brand’s page color, bound');
  is(d.misses, [], 'draw/nothing missed');
  const stages = overview.findAll((n: Any) => n.name === 'Stage') as Any[];
  is(stages.slice(0, 3).map((s) => color.modes.find((m) => m.modeId === s.explicitVariableModes[color.id])?.name ?? null), ['light', 'dark', null], 'draw/Light and Dark: a stage pinned to each, and the inverse one follows the page');
  is(stages.slice(0, 3).map((s) => colorOf(s)), ['color/foreground/primary', 'color/foreground/primary', 'color/inverse/background/primary'], 'draw/each stage on its own ground');
  const shown = (s: Any): string[] => s.children.filter((x: Any) => x.name === 'Example').map((x: Any) => x.children[0].mainComponent?.name ?? '');
  is(stages.slice(0, 3).map((s) => shown(s).map((n) => /appearance=(\w+), surface=(\w+)/.exec(n)!.slice(1).join(' '))), [['filled default', 'outline default', 'text default'], ['filled default', 'outline default', 'text default'], ['filled inverse', 'outline inverse', 'text inverse']], 'draw/examples: real instances of the variants asked for');
  const states = overview.findAll((n: Any) => n.name === 'States')[0].findAll((n: Any) => n.name === 'Stage')[0];
  is(shown(states).map((n) => /state=([\w-]+)/.exec(n)![1]), ['rest', 'hover', 'pressed', 'pending', 'focus-visible', 'disabled'], 'draw/States: one of each');
  const tabs = (s: Any): string[] => s.findAll((n: Any) => /^Tab \d+$/.test(n.name) && n.visible).map((t: Any) => `${t.children[0].visible ? '●' : ''}${t.children[1].characters}`);
  is([tabs(overview), tabs(guidance)], [['●Overview', 'Guidance'], ['Overview', '●Guidance']], 'draw/tabs name the two sheets, and the dot is on this one');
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
      [x.title, x.line, ...(x.doDont?.do ?? []), ...(x.doDont?.dont ?? [])].forEach(said);
      for (const r of x.rows) {
        const text = r.links ? r.links.map((l) => word(l.name)).join(' · ') : word(r.text ?? ''), i = parts.findIndex((t) => t.includes(word(r.name)) && (!text || t.includes(text)));
        if (i < 0) out.push(`${x.title}: ${r.name}`); else parts.splice(i, 1);
      }
    }
  }
  return out;
};

// ── what they cost, beside the panel they took the place of ──
{
  const O = fileOf('harbor'), lib = O.host.page('Library');
  for (const id of DOC_BLOCK_DEFS) setInDocs(O.host, lib, id, O.brand);
  await ensureDocBlock(O.host.api, O.parts);
  O.host.current = O.page;
  const sum = { sheets: [0, 0, 0], panel: [0, 0, 0] }, over: string[] = [], lost: string[] = [], heavy: string[] = [], missed: string[] = [];
  for (const x of leads) {
    const s = setInDocs(F.host, F.page, x.id, F.brand), a = F.host.writes + F.host.reads, w0 = F.host.writes, plan = planUsage(x, { modes, names }), d = await drawUsage(F.host.api, F.parts, s, plan, ctx());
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
  is(over, [], 'cost/no component’s sheets take more layers or more calls to Figma than its panel');
  // Reads outnumber writes about fifteen to one, so writes are held apart. The ceilings are typed: most components make more than their
  // panel, Icon button the most more, at 1.75 times with Built from, Used in and the four places for a brand's words (#7135).
  is(heavy, [], 'cost/no component writes more than 1.8 times what its panel did');
  ok(sum.sheets[2] <= sum.panel[2] * 1.15, `cost/all of them together write at most 1.15 times what the panels did (${sum.sheets[2]}; the panels, ${sum.panel[2]})`);
  console.log(`    ${leads.length} components: sheets ${sum.sheets[0]} layers, ${sum.sheets[1]} calls; panels ${sum.panel[0]} layers, ${sum.panel[1]} calls`);
}

console.log(failed ? `\n${failed} FAILED of ${count}` : `\n✅ ALL PASS — ${count} assertions executed`);
if (failed) process.exit(1);
