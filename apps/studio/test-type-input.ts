/**
 * The Type writes (UI redesign S6.1), in Node, against the real store and the real engine.
 *
 *   npx tsx apps/studio/test-type-input.ts
 *
 * `src/state/type-input.ts` holds every edit the legacy Typography page makes to the working brand (faces,
 * the library, weight roles and each category's weights, italics and links, the rung bindings and per-mode
 * swaps, the nudges, cut pins, the heading shape, the ceiling and the title floor, responsive, and every
 * individual size pin with the mobile endpoint and Release), and the readers its controls are drawn from.
 * This holds each write where no DOM is needed, so one can fail here by name before the browser suites run.
 *
 * INDEPENDENT OF WHAT IT CHECKS (docs/34). Every expected write is a JSON literal typed here, from the legacy
 * page's own bytes, INCLUDING ITS TRAPS (an emptied `italicDefault` is unset, a zero nudge leaves `{}`, `responsive.fluid` is written even when true, a removed
 * last library face leaves `[]`), and #2006's rule for the two lists it changed: an emptied `italics` is unset,
 * and a `links` list back at the engine's default is unset (since #4040, body and caption can't be cleared, so the
 * list is never emptied). That default is
 * typed here as a literal (body and caption), never imported from the engine. The readers' expectations are worked out by hand from the ladders
 * (`LINE_HEIGHT_KEYS` has seven rungs, body derives `normal`, the fourth), never from the module. "The engine
 * takes it" is the engine's own `brandTheme`, and "it resolves to the edit" reads the engine's composites. A
 * cleared edit is held against the brand as it was loaded, serialized, so pruning is checked byte for byte.
 */
import { brandTheme, buildTree, type BrandInput } from '@prism3/engine';
import { EXAMPLE_BRANDS_JSON as exampleBrands } from '@prism3/engine';
import * as store from './src/state/store';
import { isDirty } from './src/provenance';
import * as T from './src/state/type-input';
import { knownWeightsOf } from './src/ui/fonts';
import { typeSamplePicks, TYPE_SAMPLE_DISPLAY } from './src/preview/sections/type-sample';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

let executed = 0, failed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) { console.log(`  ✓ ${label}`); return; }
  failed++;
  console.error(`  ✗ ${label}`);
};
/** The default theme without Brand B (#1729), its custom mode: these fixtures write per-mode levers and compare the
 *  whole per-mode map, and they build every mode they use themselves. Brand B's own cascade is test-brand-input's. */
const withoutBrandB = (b: BrandInput): BrandInput => {
  const { customModes: _c, modePalettes: _p, modeLevers: _l, ...rest } = structuredClone(b);
  // Brand B's own surfaces (its snapshot of light's, #1946) go with it: no mode reads them once it is gone.
  const { 'brand-b-light': _s, 'brand-b-dark': _sd, ...surfaces } = (rest.surfaces ?? {}) as Record<string, unknown>;
  // And its own subtle-tint overrides (#4604 Q1 A), which name its ramps.
  const { 'brand-b-light': _o, 'brand-b-dark': _od, ...overrides } = (rest.overrides ?? {}) as Record<string, unknown>;
  return { ...rest, ...(rest.surfaces ? { surfaces: surfaces as BrandInput['surfaces'] } : {}), ...(rest.overrides ? { overrides: overrides as BrandInput['overrides'] } : {}), brandColors: (rest.brandColors ?? []).filter((c) => !c.name.startsWith('brand-b-')) };
};
const brands = { ...(exampleBrands as Record<string, BrandInput>), prism3: withoutBrandB((exampleBrands as Record<string, BrandInput>).prism3) };
let loaded = '';
const reset = (id = 'prism3'): void => {
  store.initSession(structuredClone(brands[id]), { kind: 'example', id });
  loaded = JSON.stringify(store.brandState);
};
const takes = (): boolean => { try { brandTheme(structuredClone(store.brandState)); return true; } catch { return false; } };
const ty = (): string => JSON.stringify(store.brandState.typography);
const pristine = (): boolean => JSON.stringify(store.brandState) === loaded;
/** The prism3 typography input, as loaded, with `patch` merged over it (key order: existing keys keep their
 *  place, new keys are appended, as `setPath` appends them). */
const P3 = (brands.prism3.typography ?? {}) as Record<string, unknown>;
const with3 = (patch: Record<string, unknown>): string => JSON.stringify({ ...P3, ...patch });
const engine = () => brandTheme(structuredClone(store.brandState)).typography;

console.log('\n1. Faces: Light writes typography.families, other modes modeLevers (pruned); Apply to all skips code');
reset();
T.setFamily('light', 'body', 'JetBrains Mono');
ok(ty() === with3({ families: { ...(P3.families as object), body: 'JetBrains Mono' } }) && takes(),
  `setFamily(light, body) wrote typography.families.body only (${JSON.stringify((store.brandState.typography as any).families)})`);
ok(engine().families.find((f) => f.group === 'body')?.stack[0] === 'JetBrains Mono', 'the engine binds body to JetBrains Mono');
reset();
T.setFamily('light', 'body', '');
ok(pristine(), 'setFamily(light, body, "") writes nothing (an empty face is never written)');
T.setFamily('light', 'code', null);
ok(!('code' in (store.brandState.typography as any).families) && takes() && !engine().composites.some((c) => c.group === 'code') && !engine().families.some((f) => f.group === 'code'),
  '#4806: setFamily(light, code, null) removes families.code (an omitted code face is "None"), and the engine ships no code family or styles');
T.setFamily('light', 'code', 'JetBrains Mono');
ok((store.brandState.typography as any).families.code === 'JetBrains Mono' && engine().composites.some((c) => c.group === 'code'),
  '#4806: naming a code face again writes families.code, and the engine ships the code styles');
// #4852 (owner decision 2026-12-03): the Code family select offers JetBrains Mono for any brand. Harbor names no face
// and no library, so its typefaces are Inter alone and it ships no code styles as loaded. Every expectation below is
// typed here: the face's name, the option lists, and the emitted paths (docs/34), never read from the module.
{
  reset('harbor');
  const faces = (): string[] => engine().typefaces.map((t) => t.name);
  const tree = (): any => { const t = buildTree(brandTheme(structuredClone(store.brandState))).tree; return t[Object.keys(t)[0]]; };
  const shipsCode = (): boolean => engine().families.some((f) => f.group === 'code') && engine().composites.some((c) => c.group === 'code')
    && !!tree().core?.font?.family?.code && !!tree().type?.code?.inline;
  const shipsNoCode = (): boolean => !engine().families.some((f) => f.group === 'code') && !engine().composites.some((c) => c.group === 'code')
    && !tree().core?.font?.family?.code && !tree().type?.code;
  ok(JSON.stringify(faces()) === '["Inter"]' && shipsNoCode(), `#4852: Harbor as loaded names Inter alone and ships no code family or code styles (${JSON.stringify(faces())})`);
  ok(JSON.stringify(T.familyChoices('code', faces(), '')) === '["Inter","JetBrains Mono"]',
    `#4852: the Code family select offers JetBrains Mono on a brand whose library has no monospace (${JSON.stringify(T.familyChoices('code', faces(), ''))})`);
  ok(JSON.stringify(T.familyChoices('body', faces(), 'Inter')) === '["Inter"]', '#4852: only the code select offers the built-in face; body offers the library alone');
  T.setFamily('light', 'code', 'JetBrains Mono');
  ok((store.brandState.typography as any)?.families?.code === 'JetBrains Mono' && takes() && shipsCode()
    && engine().families.find((f) => f.group === 'code')?.stack[0] === 'JetBrains Mono' && JSON.stringify(engine().composites.filter((c) => c.group === 'code').map((c) => c.path)) === '["code.inline.default"]',
    `#4852: picking JetBrains Mono writes typography.families.code, and the engine emits core.font.family.code and type.code.inline.default (${JSON.stringify((store.brandState.typography as any)?.families)})`);
  ok(JSON.stringify(T.familyChoices('code', faces(), 'JetBrains Mono')) === '["Inter","JetBrains Mono"]', '#4852: once bound, JetBrains Mono is listed once, not twice');
  T.setFamily('light', 'code', null);
  ok(!('code' in ((store.brandState.typography as any)?.families ?? {})) && takes() && shipsNoCode(),
    `#4852: None removes families.code again, and the engine emits no code family or code styles (${JSON.stringify((store.brandState.typography as any)?.families)})`);
  ok(JSON.stringify(T.familyChoices('code', faces(), '')) === '["Inter","JetBrains Mono"]', '#4852: after None, the Code family select still offers JetBrains Mono');
  ok(JSON.stringify(T.familyChoices('code', ['Inter', 'jetbrains mono'], '')) === '["Inter","jetbrains mono"]', '#4852: a library face that is JetBrains Mono by slug is not listed a second time');
  // Owner decision 2026-12-04: any mode may override the code face with another, the built-in one included, as the
  // other categories do per mode; turning code styles on or off stays brand-wide.
  T.setFamily('light', 'code', 'Inter');
  ok(JSON.stringify(T.modeFamilyChoices('code', faces(), 'Inter')) === '["JetBrains Mono"]',
    `#4852: a mode other than Light offers JetBrains Mono for a per-mode code override (${JSON.stringify(T.modeFamilyChoices('code', faces(), 'Inter'))})`);
  T.setFamily('dark', 'code', 'JetBrains Mono');
  const darkCode = (): any => tree().core?.font?.family?.code;
  ok(JSON.stringify(store.brandState.modeLevers) === '{"dark":{"families":{"code":"JetBrains Mono"}}}' && (store.brandState.typography as any).families.code === 'Inter' && takes()
    && darkCode()?.$value === '{hds.core.font.typeface.inter}' && darkCode()?.$extensions?.prism3?.modes?.dark?.$value === '{hds.core.font.typeface.jetbrains-mono}'
    && !!tree().core?.font?.typeface?.['jetbrains-mono'],
    `#4852: choosing JetBrains Mono in Dark writes modeLevers.dark.families.code, and the engine emits Dark's code family as JetBrains Mono over Light's Inter (${JSON.stringify(store.brandState.modeLevers)}, ${JSON.stringify(darkCode()?.$extensions?.prism3?.modes)})`);
  ok(JSON.stringify(T.modeFamilyChoices('code', engine().typefaces.map((t) => t.name), 'Inter', 'JetBrains Mono')) === '["JetBrains Mono"]',
    '#4852: once Dark names it, the per-mode code select lists JetBrains Mono once');
  ok(JSON.stringify(T.modeFamilyChoices('code', ['Inter', 'JetBrains Mono'], 'JetBrains Mono')) === '["Inter"]',
    '#4852: a mode whose Light code face is JetBrains Mono offers the other faces, not JetBrains Mono again (Auto already gives it)');
  // None stays brand-wide: it takes the per-mode code override with it, or the engine would refuse the brand.
  T.setFamily('light', 'code', null);
  ok(store.brandState.modeLevers === undefined && !('code' in ((store.brandState.typography as any)?.families ?? {})) && takes() && shipsNoCode(),
    `#4852: None in Light also clears every mode's code override, so the brand builds and ships no code styles in any mode (${JSON.stringify(store.brandState.modeLevers)})`);
}
// #4852: the other categories' per-mode lists are unchanged by the built-in code face (Prism3: Playfair Display, Inter
// and JetBrains Mono, which it binds as code). Typed here, not read from the module.
reset();
ok(JSON.stringify(T.modeFamilyChoices('body', ['Playfair Display', 'Inter', 'JetBrains Mono'], 'Inter')) === '["Playfair Display","JetBrains Mono"]'
  && JSON.stringify(T.modeFamilyChoices('body', ['Inter'], 'Inter')) === '[]'
  && JSON.stringify(T.modeFamilyChoices('display', ['Playfair Display', 'Inter'], 'Playfair Display', 'Roboto')) === '["Inter","Roboto"]',
  '#4852: the other categories offer per mode what they did: the brand\'s faces but Light\'s, plus the mode\'s own override, and no built-in face');
reset();
T.setFamily('dark', 'body', 'JetBrains Mono');
ok(JSON.stringify(store.brandState.modeLevers) === '{"dark":{"families":{"body":"JetBrains Mono"}}}' && ty() === JSON.stringify(P3) && takes(),
  `setFamily(dark, body) wrote modeLevers.dark.families.body and not the brand value (${JSON.stringify(store.brandState.modeLevers)})`);
T.setFamily('dark', 'body', '');
ok(pristine(), 'setFamily(dark, body, Auto) prunes the mode and modeLevers: byte-identical to the brand as loaded');
// #5997: Auto for a caption and an eyebrow names the text type it follows. Fonts and answers typed here. BY-NAME MUTATIONS:
// `followedFamily` returning null → (a); its `own !== undefined` line dropped → (b); `setFamily`'s `undefined` line dropped → (c).
{
  const said = (mode: string, cat: string): string => { const f = T.followedFamily(mode, cat); return f ? `${f.group} ${f.face}` : 'none'; };
  const face = (g: string, mode?: string): string | undefined => { const t = engine(); return (mode ? t.familiesByMode?.[mode] ?? t.families : t.families).find((f) => f.group === g)?.stack[0]; };
  reset();
  for (const g of ['caption', 'eyebrow']) T.setFamily('light', g, undefined);
  T.setFamily('light', 'body', 'Lora'); T.setFamily('light', 'label', 'Roboto');
  store.initSession(structuredClone(store.brandState), { kind: 'example', id: 'prism3' });
  ok(said('light', 'caption') === 'body Lora' && said('light', 'eyebrow') === 'label Roboto' && ['display', 'title', 'body', 'label', 'code'].every((g) => said('light', g) === 'none') && face('caption') === 'Lora' && face('eyebrow') === 'Roboto',
    `#5997 (a): in Light, Auto for a caption says it follows body and for an eyebrow label, with the font, and no other text type follows one (${said('light', 'caption')}; ${said('light', 'eyebrow')})`);
  T.setFamily('dark', 'body', 'Inter');
  store.initSession(structuredClone(store.brandState), { kind: 'example', id: 'prism3' });
  const inDark = said('dark', 'caption');
  T.setFamily('light', 'caption', 'DM Sans');
  ok(inDark === 'body Inter' && face('caption', 'dark') === 'DM Sans' && said('dark', 'caption') === 'none' && said('light', 'caption') === 'body Lora',
    `#5997 (b): in Dark a caption follows Dark's own body font, until the brand names a caption font, whose Auto is Light's (${inDark}; then ${said('dark', 'caption')})`);
  T.setFamily('light', 'caption', undefined);
  ok(!('caption' in (store.brandState.typography as any).families) && face('caption') === 'Lora' && takes(), `#5997 (c): choosing Auto in Light removes the caption font, and it follows body again (${face('caption')})`);
}
reset();
T.setAllFamilies('Inter');
ok(JSON.stringify((store.brandState.typography as any).families) === '{"display":"Inter","title":"Inter","body":"Inter","label":"Inter","caption":"Inter","eyebrow":"Inter","code":"JetBrains Mono"}' && takes(),
  `setAllFamilies(Inter) sets the six text categories and leaves code (${JSON.stringify((store.brandState.typography as any).families)})`);
reset();
T.setAllFamilies('');
ok(pristine(), 'setAllFamilies("") writes nothing');

console.log('\n2. The library: add (with its refusals), remove');
reset();
ok(T.addLibraryFace('   ') === 'Give the font family a name.' && pristine(), 'addLibraryFace("   ") refuses: "Give the font family a name.", nothing written');
ok(T.addLibraryFace('inter') === 'Inter is already here — a category binds it, so it is in the library list already.' && pristine(),
  'addLibraryFace("inter") refuses: a category binds Inter, nothing written');
ok(T.addLibraryFace('  Roboto ') === null && ty() === with3({ typefaceLibrary: ['Roboto'] }) && takes(),
  `addLibraryFace("  Roboto ") stages "Roboto", trimmed (${JSON.stringify((store.brandState.typography as any).typefaceLibrary)})`);
store.rebuild();
ok(T.addLibraryFace('roboto') === 'Roboto is already in the library.', 'addLibraryFace("roboto") refuses once Roboto is staged: "Roboto is already in the library."');
ok(T.inLibrary('ROBOTO') && !T.inLibrary('Inter'), 'inLibrary matches by slug, and a bound-only face is not in the authored library');
T.removeLibraryFace('roboto');
ok(ty() === with3({}), `#3878: removeLibraryFace(roboto) on the last face unsets typefaceLibrary, not []: the typography as loaded (${ty()})`);

console.log('\n3. Weights: the role numbers per mode, and each category\'s shipped roles with their locks');
reset();
T.setWeightRole('light', 'strong', 700);
ok(ty() === with3({ weightRoles: { emphasis: 500, strong: 700, max: 700 } }) && takes() && engine().weightRoles.find((w) => w.role === 'strong')?.value === 700,
  `setWeightRole(light, strong, 700) writes typography.weightRoles.strong and the engine resolves 700 (${JSON.stringify((store.brandState.typography as any).weightRoles)})`);
T.setWeightRole('light', 'strong', 600);
ok(pristine(), 'setWeightRole(light, strong, 600) returns the brand to the bytes it was loaded with');
T.setWeightRole('dark', 'strong', 800);
ok(JSON.stringify(store.brandState.modeLevers) === '{"dark":{"weights":{"strong":800}}}' && takes(), `setWeightRole(dark, strong, 800) writes modeLevers.dark.weights.strong (${JSON.stringify(store.brandState.modeLevers)})`);
T.setWeightRole('dark', 'strong', undefined);
ok(pristine(), 'setWeightRole(dark, strong, reset) prunes back to the brand as loaded');
const ORDER = ['subtle', 'default', 'emphasis', 'strong', 'max'];
// Prism3's display and title ship one role since the owner's decision 3 on #5205 (2026-12-09): `max`, DM Sans at 700,
// since #5384. Since #5224 the tick is on body (Inter, which has 300), so a display face's weights can't refuse it. Body
// ships its default set, `default` and `strong`.
T.toggleCategoryWeight('body', 'subtle', ORDER, new Set(['default', 'strong']));
ok(ty() === with3({ weights: { display: ['max'], title: ['max'], body: ['subtle', 'default', 'strong'] } }) && takes(),
  `toggleCategoryWeight(body, subtle) ticks subtle in role order (${JSON.stringify((store.brandState.typography as any).weights)})`);
T.setCategoryWeights('body', []);
T.setCategoryWeights('display', []);
ok(ty() === with3({ weights: { title: ['max'] } }), `setCategoryWeights(display, []) UNSETS the category's key (${JSON.stringify((store.brandState.typography as any).weights)})`);
const labelLock = T.categoryWeightLock('label', 'emphasis', new Set(['emphasis']));
ok(!!labelLock && labelLock.startsWith('Label always ships emphasis — ') && labelLock.endsWith('.'),
  `categoryWeightLock(label, emphasis) refuses: label keeps emphasis (${labelLock})`);
ok(T.categoryWeightLock('display', 'strong', new Set(['strong'])) === 'Every text type ships at least one weight. Tick another before clearing this one.',
  'categoryWeightLock(display, strong) refuses the last shipped weight');
ok(T.categoryWeightLock('display', 'strong', new Set(['emphasis', 'strong'])) === undefined && T.categoryWeightLock('label', 'default', new Set(['emphasis'])) === undefined,
  'categoryWeightLock allows an untick with another weight left, and a tick');

console.log('\n4. Italics and links: an emptied italics or italic default is unset; links at the default is unset (#2006); per-size links (#112)');
reset();
T.setItalic('body', false, new Set(['body']));
ok(ty() === with3({ italics: undefined }) && !('italics' in JSON.parse(ty())) && takes(), `setItalic(body, off) on the last italic category UNSETS italics (#2006) (${ty()})`);
reset();
T.setItalic('title', true, new Set(['body']));
ok(ty() === with3({ italics: ['title', 'body'] }), `setItalic(title, on) writes the list in category order (${JSON.stringify((store.brandState.typography as any).italics)})`);
reset();
T.setItalicDefault('display', false, new Set(['display', 'title']));
ok(ty() === with3({ italicDefault: ['title'] }) && takes(), `setItalicDefault(display, off) leaves title (${JSON.stringify((store.brandState.typography as any).italicDefault)})`);
T.setItalicDefault('title', false, new Set(['title']));
ok(!('italicDefault' in JSON.parse(ty())) && takes(), `setItalicDefault(title, off) on the last one UNSETS italicDefault (${ty()})`);
reset();
// #4040 (owner option 1): body and caption can't leave the list, so the toggles are shown with title and display.
T.setLink('title', true, ['body', 'caption']);
ok(ty() === with3({ links: ['title', 'body', 'caption'] }) && takes() && engine().composites.some((c) => c.group === 'title' && c.link),
  'setLink(title, on) writes links ["title","body","caption"] and the engine ships title link variants');
T.setLink('title', false, ['title', 'body', 'caption']);
ok(pristine(), `setLink(title, off) back at the default pair UNSETS links (#2006) (${ty()})`);
reset();
T.setLink('display', true, ['body', 'caption']);
T.setLink('title', true, ['body', 'caption']);
ok(ty() === with3({ links: ['title', 'body', 'caption'] }), `a second link toggle reads the list the caller drew, not the first toggle's write (#831, the legacy bytes) (${ty()})`);
// #112 (owner decision 2026-12-06): the "All sizes" / "Some sizes" switch and its chips. Every expected write is a
// literal typed here. Unticking a type removes its sizes too; an empty size list removes the type.
reset();
T.setLinkSizes('title', ['xs'], ['title', 'body', 'caption']);
ok(ty() === with3({ links: ['title.xs', 'body', 'caption'] }) && takes(),
  `#112 Some sizes on title writes links ["title.xs","body","caption"], in category order (${ty()})`);
ok(JSON.stringify(T.linkSizesOf('title', ['title.xs', 'body', 'caption'])) === '["xs"]' && T.linkSizesOf('title', ['title', 'body', 'caption']) === 'all'
  && T.linkSizesOf('body', ['body', 'caption']) === 'all', '#112 linkSizesOf reads a sized entry as its sizes and a bare one as all');
T.setLinkSizes('title', ['xs', 'md'], ['title.xs', 'body', 'caption']);
ok(ty() === with3({ links: ['title.xs', 'title.md', 'body', 'caption'] }) && takes(), `#112 a second size chip adds title.md after title.xs (${ty()})`);
T.setLinkSizes('title', 'all', ['title.xs', 'title.md', 'body', 'caption']);
ok(ty() === with3({ links: ['title', 'body', 'caption'] }) && takes(), `#112 All sizes writes the bare name back (${ty()})`);
T.setLinkSizes('title', [], ['title.xs', 'body', 'caption']);
ok(pristine(), `#112 clearing the last size removes title, which leaves the default pair, so links is UNSET (${ty()})`);
reset();
T.setLink('title', false, ['title.xs', 'title.md', 'body', 'caption']);
ok(pristine(), `#112 unticking title removes its sized entries too, back to the default, so links is UNSET (${ty()})`);
reset();
T.setLinkSizes('eyebrow', ['sm'], ['title.xs', 'body', 'caption']);
ok(ty() === with3({ links: ['title.xs', 'body', 'caption', 'eyebrow.sm'] }) && takes(), `#112 a sized eyebrow keeps the sized title it was drawn with (${ty()})`);

// S6.3: the italic chips (owner decision Q6) compose the two legacy writes. prism3 loads with italics ["body"]; its
// headings are upright since #5185 slice E, so this block's fixture puts back the italicDefault ["display","title"] it
// loaded with before, keeping both lists in play. Each chip's write is a literal worked out from those two lists.
{
  const { italics: _i, responsive: _r, ...head } = P3;
  const ITALIC_FIXTURE = { ...brands.prism3, typography: { ...head, italicDefault: ['display', 'title'], italics: P3.italics, responsive: P3.responsive } } as BrandInput;
  const I3 = ITALIC_FIXTURE.typography as Record<string, unknown>;
  const with3 = (patch: Record<string, unknown>): string => JSON.stringify({ ...I3, ...patch });
  const reset = (): void => { store.initSession(structuredClone(ITALIC_FIXTURE), { kind: 'example', id: 'prism3' }); loaded = JSON.stringify(store.brandState); };
  const sets = (): [Set<string>, Set<string>] => {
    const t = engine();
    return [new Set(t.composites.filter((c) => c.italic).map((c) => c.group)), new Set(t.composites.filter((c) => c.italicDefault).map((c) => c.group))];
  };
  reset();
  ok(T.italicStyleOf('body', ...sets()) === 'both' && T.italicStyleOf('display', ...sets()) === 'only' && T.italicStyleOf('caption', ...sets()) === 'upright',
    'italicStyleOf reads the fixture as loaded: body Upright + italic, display Italic only, caption Upright');
  T.setItalicStyle('caption', 'upright', ...sets());
  ok(pristine(), 'setItalicStyle(caption, upright) on an upright text type writes nothing');
  T.setItalicStyle('caption', 'both', ...sets());
  ok(ty() === with3({ italics: ['body', 'caption'] }) && takes(), `setItalicStyle(caption, both) writes italics ["body","caption"] in text-type order (${ty()})`);
  reset();
  T.setItalicStyle('body', 'only', ...sets());
  ok(ty() === with3({ italicDefault: ['display', 'title', 'body'], italics: undefined }) && !('italics' in JSON.parse(ty())) && takes(),
    `setItalicStyle(body, only) clears body's italic first (italics UNSET, #2006), then makes it italic only (${ty()})`);
  T.setItalicStyle('body', 'both', ...sets());
  // A clear deletes `italics` (#3878), so the write after it appends the key: the order moves, the value does not.
  ok(ty() === JSON.stringify({ ...JSON.parse(with3({ italicDefault: ['display', 'title'], italics: undefined })), italics: ['body'] }) && takes(),
    `setItalicStyle(body, both) from Italic only puts body back in italics and out of italicDefault (${ty()})`);
  reset();
  T.setItalicStyle('display', 'upright', ...sets());
  ok(ty() === with3({ italicDefault: ['title'] }) && takes() && engine().composites.filter((c) => c.group === 'display').every((c) => !c.italic && !c.italicDefault),
    `setItalicStyle(display, upright) takes display out of italicDefault, and the engine ships display upright (${ty()})`);
}

// #2006: a tick then an untick leaves the brand byte-identical to the one loaded. Each arm compares against a
// deep clone taken before the first edit. aurora sets neither `italics` nor `links`, so the engine's defaults
// apply: no italics, and links on body and caption.
{
  const LINK_DEFAULT = ['body', 'caption'];   // the engine's default link categories, typed here (docs/34)
  const linkSet = (): Set<string> => new Set(engine().composites.filter((c) => c.link).map((c) => c.group));
  const italicSets = (): [Set<string>, Set<string>] => {
    const t = engine();
    return [new Set(t.composites.filter((c) => c.italic).map((c) => c.group)), new Set(t.composites.filter((c) => c.italicDefault).map((c) => c.group))];
  };
  reset('aurora');
  let before = JSON.stringify(structuredClone(store.brandState));
  T.setItalic('caption', true, new Set());
  ok(JSON.stringify((store.brandState.typography as any).italics) === '["caption"]', `setItalic(caption, on) on aurora writes italics ["caption"] (${ty()})`);
  T.setItalic('caption', false, new Set(['caption']));
  ok(JSON.stringify(store.brandState) === before, `italics tick then untick leaves aurora byte-identical to the brand as loaded (${ty()})`);

  reset('aurora');
  before = JSON.stringify(structuredClone(store.brandState));
  T.setItalicStyle('caption', 'both', ...italicSets());
  ok(JSON.stringify((store.brandState.typography as any).italics) === '["caption"]', `setItalicStyle(caption, both) on aurora writes italics ["caption"] (${ty()})`);
  T.setItalicStyle('caption', 'upright', ...italicSets());
  ok(JSON.stringify(store.brandState) === before, `the italic chips Upright + italic then Upright leave aurora byte-identical to the brand as loaded (${ty()})`);

  reset('aurora');
  before = JSON.stringify(structuredClone(store.brandState));
  // #2324: label is always underlined (a text button's label), so it ships beside the default body and caption.
  ok(JSON.stringify([...linkSet()].sort()) === JSON.stringify([...LINK_DEFAULT, 'label'].sort()), `aurora as loaded ships links on body and caption, the default, and on label, which always ships them (${[...linkSet()]})`);
  T.setLink('title', true, T.linkEntries());
  ok(JSON.stringify((store.brandState.typography as any).links) === '["title","body","caption"]' && takes(),
    `setLink(title, on) on a default brand writes links ["title","body","caption"] (${ty()})`);
  T.setLink('title', false, T.linkEntries());
  ok(JSON.stringify(store.brandState) === before, `links tick a third category then untick it leaves aurora byte-identical to the brand as loaded (${ty()})`);

  // #112: Some sizes then All sizes then untick leaves aurora byte-identical too.
  reset('aurora');
  T.setLink('title', true, T.linkEntries());
  T.setLinkSizes('title', ['xs'], T.linkEntries());
  ok(JSON.stringify((store.brandState.typography as any).links) === '["title.xs","body","caption"]' && takes(), `#112 Some sizes on aurora writes title.xs (${ty()})`);
  T.setLinkSizes('title', 'all', T.linkEntries());
  ok(JSON.stringify((store.brandState.typography as any).links) === '["title","body","caption"]', `#112 All sizes on aurora writes the bare title back (${ty()})`);
  T.setLink('title', false, T.linkEntries());
  ok(JSON.stringify(store.brandState) === before, `#112 the size switch there and back, then an untick, leaves aurora byte-identical (${ty()})`);

  // #4040 (owner option 1, 2026-12-06): body and caption are locked like label, each with a reason, so the list can't
  // lose either. The lock words are the engine's refusal sentence, typed here as a literal.
  ok(T.linkLock('label') !== undefined
    && T.linkLock('body') === 'Body and caption link styles always cover every size, because inline links use them.'
    && T.linkLock('caption') === T.linkLock('body') && T.linkLock('title') === undefined && T.linkLock('display') === undefined,
    `#2324 and #4040: label's, body's and caption's Link cells are locked, title's and display's are not: ${JSON.stringify([T.linkLock('label'), T.linkLock('body'), T.linkLock('title')])}`);
  const refusal = ((): string => { try { brandTheme({ ...structuredClone(store.brandState), typography: { links: ['caption'] } } as never); return ''; } catch (e) { return (e as Error).message; } })();
  ok(refusal === T.linkLock('body'), `#4040 a list without body is refused in the lock's own words (${JSON.stringify(refusal)})`);
}

console.log('\n5. Line height and letter spacing: bindings, per-mode swaps, nudges');
reset();
T.setRungBinding('lineHeights', 'snug', 1.2);
ok(ty() === with3({ lineHeights: { snug: 1.2 } }) && takes() && engine().lineHeights.find((l) => l.key === 'snug')?.value === 1.2,
  `setRungBinding(lineHeights, snug, 1.2) writes typography.lineHeights.snug and the engine binds it (${ty()})`);
reset();
T.setRungBinding('letterSpacings', 'wide', 0.03);
ok(ty() === with3({ letterSpacings: { wide: 0.03 } }) && takes(), `setRungBinding(letterSpacings, wide, 0.03) writes typography.letterSpacings.wide (${ty()})`);
reset();
T.setRepoint('dark', 'lineHeights', 'normal', 'relaxed');
ok(JSON.stringify(store.brandState.modeLevers) === '{"dark":{"lineHeights":{"normal":"relaxed"}}}' && takes(),
  `setRepoint(dark, lineHeights, normal, relaxed) writes modeLevers.dark.lineHeights.normal (${JSON.stringify(store.brandState.modeLevers)})`);
T.setRepoint('dark', 'lineHeights', 'normal', '');
ok(pristine(), 'setRepoint(dark, …, Auto) prunes back to the brand as loaded');
// Body derives `normal` (index 4 of the seven LINE_HEIGHT_KEYS), so it can move 4 down and 2 up; one up is
// `relaxed`. Display spans two bands, `tight` and `snug`, so one up is `snug`–`compact`.
store.rebuild();
ok(JSON.stringify(T.nudgeSteps('body', 'leadingShift')) === '[-4,-3,-2,-1,0,1,2]', `nudgeSteps(body, leading) is -4…+2 (${JSON.stringify(T.nudgeSteps('body', 'leadingShift'))})`);
ok(T.resolvedRungs('body', 'leadingShift', 1) === 'relaxed' && T.resolvedRungs('display', 'leadingShift', 0) === 'tight–snug' && T.resolvedRungs('display', 'leadingShift', 1) === 'snug–compact',
  `resolvedRungs: body +1 = relaxed, display 0 = tight–snug, display +1 = snug–compact (${T.resolvedRungs('body', 'leadingShift', 1)}, ${T.resolvedRungs('display', 'leadingShift', 0)}, ${T.resolvedRungs('display', 'leadingShift', 1)})`);
T.setShift('body', 'leadingShift', 1);
ok(ty() === with3({ leadingShift: { body: 1 } }) && takes(), `setShift(body, leading, +1) writes typography.leadingShift.body 1 (${ty()})`);
ok(engine().composites.filter((c) => c.group === 'body').every((c) => c.lineHeight === 'relaxed'), 'the engine lands every body style on relaxed');
T.setShift('body', 'leadingShift', 0);
ok(ty() === with3({}), `#3878: setShift(body, leading, 0) unsets the category and the leadingShift it emptied: the typography as loaded (${ty()})`);

console.log('\n6. Cut pins: the family fixed to the bound face, a blank style deletes the slot and prunes');
reset();
T.setFacePin('body', 'default', '  Medium Condensed ', 'Inter');
ok(ty() === with3({ faces: { body: { default: { family: 'Inter', style: 'Medium Condensed' } } } }) && takes(),
  `setFacePin(body, default) writes { family: Inter, style: "Medium Condensed" }, trimmed (${ty()})`);
T.setFacePin('body', 'default', '   ', 'Inter');
ok(pristine(), 'setFacePin(body, default, blank) deletes the slot, the category and faces: byte-identical to the brand as loaded');
T.setFacePin('body', 'default', 'Light', undefined);
ok(pristine(), 'setFacePin with no bound family writes nothing');

console.log('\n7. Scale and limits');
reset();
T.setTypeScale('compact');
ok(ty() === with3({ typeScale: 'compact' }) && takes(), `setTypeScale(compact) writes typeScale (${ty()})`);
T.setTypeScale('default');
ok(pristine(), 'setTypeScale(default) UNSETS typeScale: byte-identical to the brand as loaded');
ok(T.shapeBlocked('default', 'default') === null && T.shapeBlocked('compact', 'default') === null, 'shapeBlocked: the current shape never, compact not on the brand as loaded');
T.setTitleFloor(true);
ok(ty() === with3({ titleFloor: 16 }) && takes(), `setTitleFloor(on) writes 16 (${ty()})`);
ok(T.shapeBlocked('compact', 'default')?.kind === 'titleFloor', 'shapeBlocked(compact) with the 16px title floor: the engine refuses it, so the card is blocked');
T.setTitleFloor(false);
ok(pristine(), 'setTitleFloor(off) UNSETS titleFloor');
// #2194 (owner, N3 A): a refusal is a pinned-size clash only when releasing the pinned sizes makes the switch
// build. EXPECTED typed here: the kinds, and the shipped Aurora's input read as data (expressive, the 16px floor,
// nothing pinned), never the module's own classification (docs/34).
reset('aurora');
{
  const a = store.brandState.typography as Record<string, unknown>;
  ok(a.typeScale === 'expressive' && a.titleFloor === 16 && a.sizes === undefined && a.sizeOverrides === undefined && T.pinnedSizeCount() === 0,
    `#2194: the shipped Aurora is Expressive with the 16px title floor and nothing pinned (${JSON.stringify({ typeScale: a.typeScale, titleFloor: a.titleFloor, pins: T.pinnedSizeCount() })})`);
  const r = T.shapeBlocked('compact', 'expressive');
  ok(r?.kind === 'titleFloor', `#2194: Aurora at Compact, nothing pinned, is refused for the title floor, not as a pinned-size clash (${JSON.stringify(r)})`);
  ok(T.shapeBlocked('default', 'expressive') === null, '#2194: Aurora at Default builds');
}
reset();
T.setSizePin(null, 'display', 'md', 48);
{
  const r = T.shapeBlocked('expressive', 'default');
  ok(r?.kind === 'pinned', `#2194: display md pinned at 48px clashes under Expressive (56px below it), a pinned-size clash (${JSON.stringify(r)})`);
  ok(T.shapeBlocked('compact', 'default') === null, '#2194: the same pin builds under Compact');
  T.releasePinnedSizes();
  ok(T.shapeBlocked('expressive', 'default') === null && pristine(), '#2194: released, Expressive builds and the brand is back to its bytes');
}
// #2225 review: a clash is exactly what Release pinned sizes fixes, wherever the pin is written. One arm per place
// a size can be pinned, each the ONLY pin, so a place the release (or a re-list of it) forgets reads as `other`
// here, by name. The places are typed here (the engine reads all three), never read from the module.
for (const [where, pin] of [
  ['brand-wide typography.sizes', () => T.setSizePin(null, 'display', 'md', 56)],
  ["Dark's own modeLevers.dark.typeSizes", () => T.setSizePin('dark', 'display', 'md', 56)],
  ['the desktop endpoint typography.sizeOverrides', () => { (store.brandState.typography as any).sizeOverrides = { display: { md: { desktop: 56 } } }; }],
] as const) {
  reset();
  pin();
  const before = JSON.stringify(store.brandState), tyObj = store.brandState.typography, mlObj = store.brandState.modeLevers;
  const r = T.shapeBlocked('expressive', 'default');
  ok(r?.kind === 'pinned', `#2225: display md at 56px pinned only in ${where} is a pinned-size clash under Expressive (${JSON.stringify(r)})`);
  ok(JSON.stringify(store.brandState) === before && store.brandState.typography === tyObj && store.brandState.modeLevers === mlObj,
    `#2225: the trial release leaves the brand untouched, the same objects, pinned in ${where}`);
  T.releasePinnedSizes();
  ok(T.shapeBlocked('expressive', 'default') === null && pristine(), `#2225: Release pinned sizes clears the pin in ${where}, and Expressive builds`);
}
reset();
(store.brandState.typography as Record<string, unknown>).captionFloor = 9;
{
  const r = T.shapeBlocked('compact', 'default');
  ok(r?.kind === 'other' && r.reason === 'typography.captionFloor: 9 is invalid — must be one of 10/11',
    `#2194: a refusal releasing cannot fix is neither a clash nor the title floor, and carries the engine's own sentence (${JSON.stringify(r)})`);
}
reset();
// S6.3: the caption and size floors, no surface's before: the default UNSETS the key.
T.setCaptionFloor(10);
ok(ty() === with3({ captionFloor: 10 }) && takes() && engine().composites.some((c) => c.path.startsWith('caption.sm.')),
  `setCaptionFloor(10) writes 10 and the engine adds caption.sm (${ty()})`);
T.setCaptionFloor(11);
ok(pristine(), 'setCaptionFloor(11) leaves the brand byte-identical (11 is the default: the key is unset)');
T.setSizeFloor(8);
ok(ty() === with3({ sizeFloor: 8 }) && takes() && engine().composites.some((c) => c.path.startsWith('caption.xs.')) && engine().sizesPx[0] === 8,
  `setSizeFloor(8) writes 8, and the engine adds caption.xs and an 8px step (${ty()})`);
T.setSizeFloor(10);
ok(pristine(), 'setSizeFloor(10) leaves the brand byte-identical (10 is the default: the key is unset)');
T.setDisplayCeiling('md');
ok(ty() === with3({ displayCeiling: 'md' }) && takes() && JSON.stringify([...new Set(engine().composites.filter((c) => c.group === 'display').map((c) => c.variant))].sort()) === '["md","sm"]',
  'setDisplayCeiling(md) writes "md" and the engine ships display sm and md only');
store.rebuild();
ok(JSON.stringify([...T.ceilingPx('3xl')]) === '[["sm",48],["md",64],["lg",80],["xl",96],["2xl",128],["3xl",160]]', `ceilingPx(3xl) prices every display rung from one trial build (${JSON.stringify([...T.ceilingPx('3xl')])})`);
ok(JSON.stringify(T.rowsOf(store.theme, 'display').map((r) => r.variant)) === '["md","sm"]' && JSON.stringify(T.widestRowsOf()?.get('display')?.map((r) => r.variant)) === '["3xl","2xl","xl","lg","md","sm"]',
  'under the md ceiling the live rows are md, sm, and widestRowsOf still lists all six, largest first');
// #2044: a ceiling below a display size set individually is refused, so the select disables it. EXPECTED from the
// pins and the ceiling order typed here, never from the module: the refused ceilings are every rung strictly below
// the largest pinned one. The engine is the second witness: each refused ceiling throws, each other one builds.
{
  const ORDER = ['sm', 'md', 'lg', 'xl', '2xl', '3xl'];
  const below = (pinned: string): string[] => ORDER.slice(0, ORDER.indexOf(pinned));
  const builds = (c: string): boolean => { try { brandTheme({ ...structuredClone(store.brandState), typography: { ...structuredClone(store.brandState.typography), displayCeiling: c as never } }); return true; } catch { return false; } };
  const check = (what: string, pinned: string | null, by: 'pinned' | 'link' = 'pinned'): void => {
    const want = pinned ? below(pinned) : [];
    const got = T.ceilingBlocked();
    ok(JSON.stringify([...got.keys()]) === JSON.stringify(want) && [...got.values()].every((v) => v.size === pinned && v.by === by),
      `ceilingBlocked, ${what}: refuses ${JSON.stringify(want)}, each naming ${pinned} as ${by} (${JSON.stringify([...got])})`);
    ok(ORDER.every((c) => builds(c) === !want.includes(c)), `ceilingBlocked, ${what}: the engine refuses exactly those ceilings and builds the rest`);
  };
  reset();
  check('no size set', null);
  T.setSizePin(null, 'display', 'md', 72);
  check('display md set on desktop', 'md');
  reset();
  T.setMobileSize('display', 'md', 40);
  check('display md set on mobile', 'md');
  reset();
  T.setSizePin('dark', 'display', 'md', 72);
  check('display md set in Dark only', 'md');
  T.setSizePin(null, 'display', 'lg', 80);
  check('display md (Dark) and lg (desktop) set: the largest names the reason', 'lg');
  reset();
  T.setSizePin(null, 'display', 'sm', 40);
  check('display sm set: nothing is below it', null);
  // #5081 (owner option A, 2026-12-07): a sized link entry holds its display size as a pin does, with its own reason.
  // The issue's reproduction: harbor, display ticked under Underlined link styles, Some sizes, the largest size, 3xl.
  reset('harbor');
  check('harbor as loaded, no link entry', null);
  T.setLinkSizes('display', ['3xl'], T.linkEntries());
  ok(JSON.stringify((store.brandState.typography as any).links) === '["display.3xl","body","caption"]' && takes(), `#5081: harbor with display.3xl linked builds (${ty()})`);
  check('#5081 harbor, display.3xl linked', '3xl', 'link');
  T.setLinkSizes('display', ['md'], T.linkEntries());
  check('#5081 harbor, display.md linked', 'md', 'link');
  T.setSizePin(null, 'display', 'lg', 72); // harbor's own lg px, so the pin itself builds
  check('#5081 harbor, display.md linked and display lg set: the larger names the reason, the pin', 'lg', 'pinned');
  reset('harbor');
  T.setSizePin(null, 'display', 'md', 56); // harbor's own md px
  T.setLinkSizes('display', ['xl'], T.linkEntries());
  check('#5081 harbor, display md set and display.xl linked: the larger names the reason, the link', 'xl', 'link');
  reset('harbor');
  T.setLinkSizes('display', ['3xl'], T.linkEntries());
  T.setSizePin(null, 'display', '3xl', 144); // harbor's own 3xl px
  check('#5081 harbor, display.3xl linked and display 3xl set: the reason is the pin', '3xl', 'pinned');
  reset('harbor');
  T.setLinkSizes('display', 'all', T.linkEntries());
  check('#5081 harbor, display linked at every size (bare): it follows the ceiling, nothing is refused', null);
  T.setLinkSizes('display', ['sm'], T.linkEntries());
  check('#5081 harbor, display.sm linked: nothing is below it', null);
  reset();
}
// #2054: the 18px title floor is refused while title 2xs is set individually, so its chip is disabled. EXPECTED from
// the pins typed here, never from the module: blocked exactly when one of them is on title 2xs. The engine is the
// second witness: on 18px each blocked case throws and each other one builds, and on 16px every case builds.
{
  const at18 = (): boolean => { try { brandTheme({ ...structuredClone(store.brandState), typography: { ...structuredClone(store.brandState.typography), titleFloor: undefined } }); return true; } catch { return false; } };
  const check = (what: string, want: 'pinned' | 'link' | null): void => {
    ok(T.titleFloorBlocked() === want, `titleFloorBlocked, ${what}: ${want ? `refuses 18px, held by ${want}` : 'offers 18px'} (got ${T.titleFloorBlocked()})`);
    ok(takes() && at18() === !want, `titleFloorBlocked, ${what}: the engine takes 16px and ${want ? 'refuses' : 'builds'} 18px`);
  };
  const on16 = (): void => { reset(); T.setTitleFloor(true); store.rebuild(); };
  on16();
  check('nothing set', null);
  T.setSizePin(null, 'title', 'xl', 36);
  check('title xl set, not 2xs', null);
  on16();
  T.setSizePin(null, 'title', '2xs', 16);
  check('title 2xs set on desktop', 'pinned');
  on16();
  T.setMobileSize('title', '2xs', 16);
  check('title 2xs set on mobile', 'pinned');
  on16();
  T.setSizePin('dark', 'title', '2xs', 16);
  check('title 2xs set in Dark only', 'pinned');
  // #5081 (owner option A, 2026-12-07): a title.2xs link entry holds title 2xs as a pin does, with its own reason.
  // The issue's reproduction: aurora (title floor 16px), title ticked under Underlined link styles, Some sizes, 2xs.
  reset('aurora');
  check('aurora as loaded, no link entry', null);
  T.setLinkSizes('title', ['2xs'], T.linkEntries());
  ok(JSON.stringify((store.brandState.typography as any).links) === '["title.2xs","body","caption"]', `#5081: aurora with title.2xs linked writes the sized entry (${ty()})`);
  check('#5081 aurora, title.2xs linked', 'link');
  T.setLinkSizes('title', ['xs', 'md'], T.linkEntries());
  check('#5081 aurora, title.xs and title.md linked, not 2xs', null);
  T.setLinkSizes('title', 'all', T.linkEntries());
  check('#5081 aurora, title linked at every size (bare): it follows the floor', null);
  T.setLinkSizes('title', ['2xs'], T.linkEntries());
  T.setSizePin(null, 'title', '2xs', 16);
  check('#5081 aurora, title.2xs linked and title 2xs set: the reason is the pin', 'pinned');
  reset();
}
// #2055: turning off fluid headings is refused while a mobile size is set individually, so the switch is
// disabled. EXPECTED from the pins typed here, in the group order typed here (display, title, eyebrow), never from
// the module. The engine is the second witness: off throws exactly when the list is not empty.
{
  const offBuilds = (): boolean => { try { brandTheme({ ...structuredClone(store.brandState), typography: { ...structuredClone(store.brandState.typography), responsive: { ...structuredClone(store.brandState.typography?.responsive), fluid: false } } }); return true; } catch { return false; } };
  const minOf = (g: string, v: string): number => store.theme.typography.composites.find((c) => c.group === g && c.variant === v)!.sizeMinPx;
  const check = (what: string, want: string[]): void => {
    const got = T.fluidBlocked();
    ok(JSON.stringify(got) === JSON.stringify(want), `fluidBlocked, ${what}: ${JSON.stringify(want)} (got ${JSON.stringify(got)})`);
    ok(takes() && offBuilds() === (want.length === 0), `fluidBlocked, ${what}: the engine ${want.length ? 'refuses' : 'builds'} fluid off`);
  };
  reset();
  check('nothing set', []);
  T.setSizePin(null, 'display', 'md', 72);
  check('display md set on desktop only', []);
  reset();
  store.setPath(store.brandState, 'typography.sizeOverrides.display.md.desktop', 72);
  check('a desktop endpoint, no mobile one', []);
  reset();
  T.setMobileSize('display', 'md', minOf('display', 'md'));
  check('display md set on mobile', ['display md']);
  T.setMobileSize('title', 'sm', minOf('title', 'sm'));
  check('display md and title sm set on mobile', ['display md', 'title sm']);
  reset();
  T.setMobileSize('title', 'sm', minOf('title', 'sm'));
  T.setMobileSize('display', 'md', minOf('display', 'md'));
  check('title sm set before display md: group order, not the order set', ['display md', 'title sm']);
  reset();
}
// #2068: a minimum viewport not below the maximum is the engine's refusal, so the field puts it back with the
// engine's sentence. EXPECTED: the sentences typed here, never read from the module or the engine. The engine is
// the second witness: it throws that same sentence for the pair, and builds the pair the helper lets through.
{
  const thrown = (min: number, max: number): string | null => {
    try { brandTheme({ ...structuredClone(store.brandState), typography: { ...structuredClone(store.brandState.typography), responsive: { ...structuredClone(store.brandState.typography?.responsive), minViewport: min, maxViewport: max } } }); return null; }
    catch (e) { return (e as Error).message; }
  };
  const check = (what: string, key: 'minViewport' | 'maxViewport', n: number, min: number, max: number, want: string | null): void => {
    let got: string | null;
    try { got = T.viewportRefusal(key, n); } catch (e) { got = `threw: ${(e as Error).message}`; }
    ok(got === want, `viewportRefusal, ${what}: ${JSON.stringify(want)} (got ${JSON.stringify(got)})`);
    ok(thrown(min, max) === want, `viewportRefusal, ${what}: the engine ${want ? 'throws the same sentence' : 'builds'} (got ${JSON.stringify(thrown(min, max))})`);
  };
  reset();
  store.rebuild();
  check('the 375/1280 default, min at 375', 'minViewport', 375, 375, 1280, null);
  check('the 375/1280 default, max at 1280', 'maxViewport', 1280, 375, 1280, null);
  // #4538: a width of 0 or below is refused in the engine's sentence. Mutation: drop the helper's `min > 0` line.
  // The field puts a value below 0 back before this runs, so 0 is the one it sends.
  check('#4538 a min of 0', 'minViewport', 0, 0, 1280, 'The minimum viewport (0px) must be above 0px.');
  check('#4538 a negative min', 'minViewport', -100, -100, 1280, 'The minimum viewport (-100px) must be above 0px.');
  check('min equal to the default max', 'minViewport', 1280, 1280, 1280, 'The minimum viewport (1280px) must be smaller than the maximum viewport (1280px).');
  check('max inverted below the default min', 'maxViewport', 320, 375, 320, 'The minimum viewport (375px) must be smaller than the maximum viewport (320px).');
  T.setResponsiveViewport('maxViewport', 800);
  check('min equal to a set max of 800', 'minViewport', 800, 800, 800, 'The minimum viewport (800px) must be smaller than the maximum viewport (800px).');
  check('min at 1280 over a set max of 800: inverted', 'minViewport', 1280, 1280, 800, 'The minimum viewport (1280px) must be smaller than the maximum viewport (800px).');
  T.setResponsiveViewport('minViewport', 375);
  check('max at 375 under a set min of 375, inverted from 1280', 'maxViewport', 375, 375, 375, 'The minimum viewport (375px) must be smaller than the maximum viewport (375px).');
  T.setResponsiveViewport('maxViewport', 1280);
  check('min at 1280.5 over a set max of 1280: the value as entered', 'minViewport', 1280.5, 1280.5, 1280, 'The minimum viewport (1280.5px) must be smaller than the maximum viewport (1280px).');
  check('min at 400 under a set max of 1280', 'minViewport', 400, 400, 1280, null);
  reset();
}
reset('harbor');
T.setFluid(true);
ok(JSON.stringify(store.brandState.typography) === '{"typeScale":"compact","responsive":{"fluid":true}}', `setFluid(on) on a brand with no responsive input WRITES fluid true (the legacy bytes) (${JSON.stringify(store.brandState.typography)})`);
ok(T.setResponsiveViewport('minViewport', Number('abc')) === false && JSON.stringify(store.brandState.typography) === '{"typeScale":"compact","responsive":{"fluid":true}}', 'setResponsiveViewport(NaN) writes nothing and says so');
ok(T.setResponsiveViewport('minViewport', 360) === true && JSON.stringify(store.brandState.typography) === '{"typeScale":"compact","responsive":{"fluid":true,"minViewport":360}}' && takes(),
  'setResponsiveViewport(minViewport, 360) writes it');
T.setFluid(false);
ok(JSON.stringify(store.brandState.typography) === '{"typeScale":"compact","responsive":{"fluid":false,"minViewport":360}}' && takes(), 'setFluid(off) writes false in place');

console.log('\n8. Individual sizes: brand, per mode, the mobile endpoint, the count, Release');
reset();
store.rebuild();
ok(T.ladderStep(48, 1) === 56 && T.ladderStep(48, -1) === 40 && T.ladderStep(160, 1) === undefined && T.ladderStep(47, 1) === undefined,
  'ladderStep walks the size ladder: 48 → 56 up, 40 down; none past 160 or off the ladder');
T.setSizePin(null, 'display', 'sm', 56);
ok(ty() === with3({ sizes: { display: { sm: 56 } } }) && takes() && engine().composites.find((c) => c.group === 'display' && c.variant === 'sm')?.sizePx === 56,
  `setSizePin(brand, display, sm, 56) writes typography.sizes and the engine sizes display.sm at 56 (${ty()})`);
ok(T.brandSizePin('display', 'sm') === 56 && T.pinnedSizeCount() === 1, 'brandSizePin reads it back; one size pinned');
T.setSizePin('dark', 'display', 'md', 72);
ok(JSON.stringify(store.brandState.modeLevers) === '{"dark":{"typeSizes":{"display":{"md":72}}}}' && takes() && T.modeSizePin('dark', 'display', 'md') === 72,
  `setSizePin(dark, display, md, 72) writes modeLevers.dark.typeSizes (${JSON.stringify(store.brandState.modeLevers)})`);
T.setMobileSize('display', 'sm', 40);
ok(JSON.stringify((store.brandState.typography as any).sizeOverrides) === '{"display":{"sm":{"mobile":40}}}' && takes()
  && engine().composites.find((c) => c.group === 'display' && c.variant === 'sm')?.sizeMinPx === 40 && T.viewportPin('display', 'sm', 'mobile') === 40,
  'setMobileSize(display, sm, 40) writes sizeOverrides.display.sm.mobile and the engine floors display.sm at 40');
ok(T.pinnedSizeCount() === 3, `pinnedSizeCount counts the brand size, the mode size and the mobile pin (${T.pinnedSizeCount()})`);
T.setMobileSize('display', 'sm', undefined);
T.setSizePin('dark', 'display', 'md', undefined);
T.setSizePin(null, 'display', 'sm', undefined);
ok(pristine(), 'clearing each pin prunes every map: byte-identical to the brand as loaded');
T.setSizePin(null, 'display', 'sm', 56);
T.setSizePin('dark', 'display', 'md', 72);
T.setMobileSize('display', 'sm', 40);
T.releasePinnedSizes();
ok(pristine() && T.pinnedSizeCount() === 0, 'releasePinnedSizes drops brand sizes, viewport pins and every mode\'s sizes: byte-identical to the brand as loaded');

console.log('\n9. The known-weights list (#1727 part 2): the default theme\'s faces are known families');
// EXPECTED, literal: Playfair Display ships 400 to 900 (with an italic for each), from its specimen. Then the
// faces the prism3 default theme EMITS, read from the committed emission (never from the studio): each must be
// a family the list knows, so the "Weight roles by face" table flags its weights rather than "? unknown".
const playfair = knownWeightsOf('Playfair Display');
ok(JSON.stringify(playfair) === '[400,500,600,700,800,900]', `knownWeightsOf("Playfair Display") is [400,500,600,700,800,900] (#1727 part 2)${JSON.stringify(playfair) === "[400,500,600,700,800,900]" ? "" : ` — read ${JSON.stringify(playfair)}`}`);
{
  const here = dirname(fileURLToPath(import.meta.url));
  const tree = JSON.parse(readFileSync(join(here, '../../packages/engine/out/prism3.tokens.json'), 'utf8'));
  const faces = Object.values(tree[Object.keys(tree).find((k) => !k.startsWith('$'))!].core.font.typeface as Record<string, { $value: string }>).map((t) => t.$value);
  const unknown = faces.filter((f) => !knownWeightsOf(f));
  ok(faces.length >= 3 && unknown.length === 0, `every face the prism3 default theme emits is a known family (${faces.join(', ')})${unknown.length ? ` — unknown: ${unknown.join(', ')}` : ''}`);
}

console.log('\n10. The type sample\'s display line (#1942, owner decisions Q67, Q76): display.md.strong, else the largest display style');
// Prism3 itself lacks `display.md.strong` since the owner's decision 3 on #5205 (display ships one role, `max` since
// #5384), so its own sample opens on the fallback, `display.3xl.max`. The strong arm runs on Prism3 with display set back to
// emphasis and strong (on Playfair Display, #5224), and the second fallback is fed here: that typography with every `display.md.*` style taken
// out, which leaves sm, lg, xl, 2xl and 3xl. EXPECTED is worked out by hand from the
// default theme's display ramp: 3xl is 160px, the largest, and `display.3xl.emphasis` is its first style at that
// size. Then the same check against the largest size the remaining styles carry, read off them here.
{
  reset();
  const plain = engine();
  ok(typeSamplePicks(plain)[0]?.path === 'display.3xl.max',
    `Prism3, display at max only, has no display.md.strong: the sample opens with the largest display style, display.3xl.max (drew ${typeSamplePicks(plain)[0]?.path})`);
  // Since #5224 a display set naming 500 and 600 needs a display face that has them: Instrument Serif has only 400, and
  // the engine refuses the pick. Playfair Display (400 to 900), Prism3's display face before #5185 slice E, has both.
  T.setFamily('light', 'display', 'Playfair Display');
  T.setCategoryWeights('display', ['emphasis', 'strong']);
  const full = engine();
  ok(TYPE_SAMPLE_DISPLAY === 'display.md.strong' && typeSamplePicks(full)[0]?.path === 'display.md.strong',
    `with display.md.strong emitted, the sample opens with it (drew ${typeSamplePicks(full)[0]?.path})`);
  const noMd = { ...full, composites: full.composites.filter((c) => !c.path.startsWith('display.md.')) };
  const displays = noMd.composites.filter((c) => c.group === 'display' && !c.italic && !c.link);
  const sizes = [...new Set(displays.map((c) => c.sizePx))];
  const pick = typeSamplePicks(noMd)[0];
  ok(sizes.length >= 4, `the fixture keeps several display sizes once display.md is gone (${sizes.join(', ')}px)`);
  ok(pick?.path === 'display.3xl.emphasis' && pick.sizePx === 160 && pick.sizePx === Math.max(...sizes),
    `with no display.md.strong, the sample opens with the largest display style by size, display.3xl.emphasis at 160px — drew ${pick?.path} at ${pick?.sizePx}px`);
  reset();
}

console.log('\n11. Caption sizes and the letter spacing pin (#3077, owner decisions 2026-10-27: caption A, tracking A)');
{
  reset();
  T.setCaptionSize('md', 10);
  const caps = [...new Set(engine().composites.filter((c) => c.group === 'caption').map((c) => `${c.variant}=${c.sizePx}`))].join(',');
  ok(ty() === with3({ sizes: { caption: { md: 10 } } }) && caps === 'md=10,lg=12', `setCaptionSize(md, 10) writes typography.sizes.caption.md and the engine builds caption md 10 / lg 12 (${caps})`);
  ok(T.captionSizePin('md') === 10 && T.captionSizePin('lg') === undefined, 'captionSizePin reads the caption size set');
  ok(T.pinnedSizeCount() === 0, `a caption size is not counted among the pinned heading sizes (counted ${T.pinnedSizeCount()})`);
  T.setSizePin(null, 'title', 'md', 26);
  T.releasePinnedSizes();
  ok(ty() === with3({ sizes: { caption: { md: 10 } } }), `Release pinned sizes drops the title size and keeps the caption size (${ty()})`);
  T.setCaptionSize('md', undefined);
  ok(pristine(), 'clearing the caption size leaves the brand byte-identical');
  reset();
  T.setTrackingPin('display', 'open');
  T.setTrackingPin('label', 'open');
  const disp = [...new Set(engine().composites.filter((c) => c.group === 'display').map((c) => c.tracking))].join(',');
  ok(ty() === with3({ tracking: { display: 'open', label: 'open' } }) && disp === 'open', `setTrackingPin writes typography.tracking and every display style uses open (${disp})`);
  ok(T.trackingPinOf('display') === 'open' && T.trackingPinOf('title') === undefined, 'trackingPinOf reads the pin');
  T.setTrackingPin('display', undefined);
  T.setTrackingPin('label', undefined);
  ok(pristine(), 'clearing every pin leaves the brand byte-identical (typography.tracking pruned)');
}
// #3079 (Q808 A, Q3079.4 A, Q3079.5 A): each card's Line height and Letter spacing menu. EXPECTED typed here from the
// engine's size rule worked by hand: title derives compact (xs–md) and snug (lg–2xl); a +1 nudge lands on cozy and compact,
// two values, so the menu selects Current; eyebrow's -1 tracking nudge lands on one value, so that value is selected. A
// pick writes the pin and removes the nudge; Default removes both, and the brand returns to its bytes.
{
  reset();
  const runs = (m: T.SpacingMenu['now']): string => m.map((r) => `${r.rung}:${r.variants.join('/')}`).join(' ');
  let m = T.spacingMenu('title', 'lh', engine());
  ok(m.selected === 'default' && runs(m.derived) === 'compact:xs/sm/md snug:lg/xl/2xl' && runs(m.now) === runs(m.derived),
    `spacingMenu: title with nothing stored selects Default; derived ${runs(m.derived)}`);
  T.setShift('title', 'leadingShift', 1);
  m = T.spacingMenu('title', 'lh', engine());
  ok(m.selected === 'current' && runs(m.now) === 'cozy:xs/sm/md compact:lg/xl/2xl' && m.shift === 1,
    `spacingMenu: title's +1 nudge lands on two values, so Current is selected (${m.selected}; ${runs(m.now)})`);
  T.setShift('eyebrow', 'trackingShift', -1);
  const e = T.spacingMenu('eyebrow', 'ls', engine());
  ok(e.selected === 'wide', `spacingMenu: eyebrow's -1 letter spacing nudge lands on one value, wide, which is selected (${e.selected}; ${runs(e.now)})`);
  T.setSpacing('title', 'lh', 'normal');
  ok(ty() === with3({ trackingShift: { eyebrow: -1 }, leading: { title: 'normal' } }), `setSpacing writes typography.leading.title and removes leadingShift, emptied and unset (${ty()})`);
  ok(T.spacingMenu('title', 'lh', engine()).selected === 'normal', 'spacingMenu: a pin selects its rung');
  T.setSpacing('eyebrow', 'ls', 'open');
  ok(ty() === with3({ leading: { title: 'normal' }, tracking: { eyebrow: 'open' } }), `setSpacing writes typography.tracking.eyebrow and removes trackingShift (${ty()})`);
  T.setSpacing('title', 'lh', null);
  T.setSpacing('eyebrow', 'ls', null);
  ok(pristine(), 'Default on both removes the pins, and the brand is byte-identical');
  ok(JSON.stringify(T.spacingRungs('ls')) === JSON.stringify(['tightest', 'tighter', 'tight', 'snugger', 'snug', 'normal', 'open', 'wide', 'wider']), 'the Letter spacing menu lists all nine names, open included');
}
// #3084: the 10px caption floor is refused while caption md is set to 10px, so its chip is disabled with a reason.
// EXPECTED from the sizes typed here, never from the module: blocked exactly when caption md is 10px. The engine is the
// second witness: on 11px every case builds, and on 10px each blocked case throws and each other one builds.
{
  const at10 = (): boolean => { try { brandTheme({ ...structuredClone(store.brandState), typography: { ...structuredClone(store.brandState.typography), captionFloor: 10 } }); return true; } catch { return false; } };
  const check = (what: string, want: boolean): void => {
    ok(T.captionFloorBlocked() === want, `captionFloorBlocked, ${what}: ${want ? 'refuses' : 'offers'} 10px (got ${T.captionFloorBlocked()})`);
    ok(takes() && at10() === !want, `captionFloorBlocked, ${what}: the engine takes 11px and ${want ? 'refuses' : 'builds'} 10px`);
  };
  reset();
  check('no caption size set', false);
  T.setCaptionSize('md', 10);
  check('caption md set to 10px', true);
  T.setCaptionSize('lg', 16);
  T.setCaptionSize('md', 12);
  check('caption md set to 12px, lg to 16px', false);
  reset();
  T.setCaptionSize('lg', 14);
  check('caption lg set, md not', false);
  reset();
}

console.log('\n12. A brand with no typography key stays byte-identical when a size is set and cleared (#1071)');
{
  // EXPECTED typed here: a new brand as the start window makes it, with NO `typography` key, written out as a literal
  // (never read from `start-input.ts`). `isDirty` is exact equality, so a stray `typography: {}` is an edit.
  const NO_TYPE: BrandInput = { id: 'untitled', root: 'prism', modes: ['light'], primary: { l: 0.5, c: 0.03, h: 250 }, neutral: { hue: 250, chroma: 0.004 } } as BrandInput;
  const fresh = (): void => { store.initSession(structuredClone(NO_TYPE), { kind: 'new' }); loaded = JSON.stringify(store.brandState); };
  const noKey = (): boolean => !('typography' in store.brandState);
  for (const [what, set, clear] of [
    ['a brand-wide size (setSizePin)', () => T.setSizePin(null, 'display', 'md', 60), () => T.setSizePin(null, 'display', 'md', undefined)],
    ['a mobile size (setMobileSize)', () => T.setMobileSize('display', 'md', 40), () => T.setMobileSize('display', 'md', undefined)],
    ['a size released (releasePinnedSizes)', () => T.setSizePin(null, 'display', 'md', 60), () => T.releasePinnedSizes()],
    // #4208: the two sibling setters #3890 missed.
    ['a caption size (setCaptionSize)', () => T.setCaptionSize('md', 13), () => T.setCaptionSize('md', undefined)],
    ['a letter spacing pin (setTrackingPin)', () => T.setTrackingPin('body', 'wide'), () => T.setTrackingPin('body', undefined)],
    // #4254 delta review: the type view's two menus, picked and then returned to Default.
    ['a line height pick (setSpacing lh)', () => T.setSpacing('title', 'lh', 'normal'), () => T.setSpacing('title', 'lh', null)],
    ['a letter spacing pick (setSpacing ls)', () => T.setSpacing('title', 'ls', 'open'), () => T.setSpacing('title', 'ls', null)],
  ] as const) {
    fresh();
    clear();
    ok(noKey() && pristine(), `#1071: clearing ${what} on a brand with no typography writes nothing (${JSON.stringify(store.brandState.typography)})`);
    set();
    ok(!noKey(), `#1071: setting ${what} writes typography`);
    clear();
    ok(noKey() && pristine() && !isDirty(store.brandState, store.provenance), `#1071: setting then clearing ${what} prunes typography: byte-identical, not dirty (${JSON.stringify(store.brandState.typography)})`);
  }
  reset();
}

// #6587: in a mode the engine generated for an added brand, the italic control reads that brand's list. The committed prism3
// example holds Brand B; `night` is an older custom mode with no brand record, which the engine treats as a brand (#5642).
// The mode names are typed, and each is checked to be one the engine generated. MUTATION: `storedModeOf` returning null for a
// mode the input doesn't hold → every generated-mode check fails.
console.log('\n#6587 italic choice in an added brand\'s generated mode');
{
  store.initSession(structuredClone((exampleBrands as Record<string, BrandInput>).prism3), { kind: 'example', id: 'prism3' });
  store.brandState.customModes!.push({ name: 'night', base: 'light' });
  store.rebuild();
  T.setAddedBrandItalic('night', 'title', true);
  store.rebuild();
  const listOf = (m: string): string => [...(T.addedBrandItalics(m) ?? ['(main)'])].join(',');
  const made = (m: string): boolean => !!store.theme.customModes?.find((c) => c.name === m)?.generated;
  for (const [mode, stored] of [['brand-b-hc-light', 'brand-b-light'], ['brand-b-hc-dark', 'brand-b-light'], ['night-hc-dark', 'night'], ['night-dark', 'night']] as const) {
    ok(made(mode) && listOf(mode) === listOf(stored), `#6587 ${mode} shows its brand's italic list (${listOf(mode)}, the brand's ${listOf(stored)})`);
  }
  ok(listOf('night') === 'title' && listOf('brand-b-light') !== listOf('night'), `#6587 the two brands hold different lists (${listOf('brand-b-light')} / ${listOf('night')})`);
  ok(T.addedBrandItalics('hc-light') === null && T.addedBrandItalics('dark') === null, '#6587 the main brand\'s generated modes still read the main brand');
  reset();
}

console.log(`\n${executed - failed}/${executed} type-input assertions passed.`);
if (failed) process.exit(1);
