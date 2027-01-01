/**
 * The Languages writes (#5510, PR 11a), in Node, against the real store and the real engine.
 *
 *   npx tsx apps/studio/test-languages-input.ts
 *
 * INDEPENDENT OF WHAT IT CHECKS (docs/34). Every expected write is a JSON literal typed here from the owner's decisions
 * (L2 A: Noto Sans Arabic; L4 A: Studio keeps what design.md sets; L9 A: nothing is remembered). "The same brand" is the
 * loaded brand serialized before any edit, and "the same output" is the engine's own `buildTree` over it.
 *
 * Mutations this fails by name: `setArabicFont` writing `{ font }` over the whole setting → `changing the font keeps the
 * sizes, line heights and weights`; `setArabicOff` leaving `scripts: {}` → `off again is the same brand, byte for byte`;
 * `setArabicOn` writing a size → `on writes the font and nothing else`; `setArabicOff` leaving `rtlComponents` →
 * `off takes the component list with it`; the web font check asking for Latin letters only → `a font with only Arabic
 * letters reads as installed`; `setRtlListed` storing what a group brings → `a tick stores what was ticked`; an empty list kept →
 * `the last one unticked leaves the brand as it was`; Select all taking the held rows → `Select all lists the rest`.
 */
import { brandTheme, buildTree, DEF_RENAMES, EXAMPLE_BRANDS_JSON as exampleBrands, toDesignMd, type BrandInput, type DefRename } from '@prism3/engine';
import * as store from './src/state/store';
import * as L from './src/state/languages-input';
import { LANGUAGES_COPY, ownWords, rtlWords } from './src/domains/languages';
import { validateDesignMd } from './src/state/start-input';
import { faceStatus } from './src/ui/fonts';

let executed = 0, failed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) { console.log(`  ✓ ${label}`); return; }
  failed++;
  console.error(`  ✗ ${label}`);
};
const brands = exampleBrands as Record<string, BrandInput>;
const now = (): string => JSON.stringify(store.brandState);
const scripts = (): string => JSON.stringify(store.brandState.typography?.scripts ?? null);
const load = (b: BrandInput, id = 'prism3'): string => { store.initSession(structuredClone(b), { kind: 'example', id }); return now(); };
const tree = (): string => JSON.stringify(buildTree(brandTheme(structuredClone(store.brandState))));

console.log('\n1. Off, on and off again, on every example');
const ids = Object.keys(brands);
ok(ids.length >= 3, `the examples are represented (${ids.length})`);
for (const id of ids) {
  const was = load(brands[id], id), out = tree();
  ok(L.arabic() === undefined && now() === was, `${id}: reading the setting writes nothing`);
  ok(L.setArabicOn() === null && scripts() === '{"arabic":{"font":"Noto Sans Arabic"}}', `${id}: on writes the font and nothing else (${scripts()})`);
  ok(L.setArabicOff() === null && now() === was, `${id}: off again is the same brand, byte for byte`);
  ok(tree() === out, `${id}: and it emits the same tokens`);
}
{
  const { typography: _t, ...bare } = structuredClone(brands.prism3);
  const was = load(bare as BrandInput);
  L.setArabicOn();
  L.setArabicOff();
  ok(now() === was, 'a brand with no typography gets none back');
}

console.log('\n2. The font');
const OWN = { font: 'Noto Kufi Arabic', sizes: { body: { md: 18 }, title: { md: 28 } }, lineHeights: { body: 1.55 }, weights: { strong: 700 } };
const withOwn = { ...structuredClone(brands.prism3), typography: { ...structuredClone(brands.prism3.typography), scripts: { arabic: OWN } } } as BrandInput;
load(withOwn);
ok(L.setArabicOn() === null && scripts() === JSON.stringify({ arabic: OWN }), 'on, while it is on already, writes nothing');
ok(ownWords() === '2 sizes, 1 line height, 1 weight', `what design.md sets is counted in words (${ownWords()})`);
ok(L.setArabicFont(' Noto Sans Arabic ') === null && scripts() === JSON.stringify({ arabic: { ...OWN, font: 'Noto Sans Arabic' } }),
  `changing the font keeps the sizes, line heights and weights (${scripts()})`);
{
  const was = now();
  L.setArabicFont('  ');
  ok(now() === was, 'an empty name writes nothing');
}
{
  const was = now();
  // The engine refuses two typefaces that share a slug and differ by a hyphen.
  const why = L.setArabicFont('DM-Sans');
  ok(typeof why === 'string' && now() === was, `a name the engine refuses returns its reason and leaves the brand as it was (${why})`);
}
load(brands.prism3);
{
  const was = now();
  L.setArabicFont('Noto Sans Arabic');
  ok(now() === was, 'a font set while Arabic is off writes nothing');
}

console.log('\n3. Saved as design.md and opened again');
load(withOwn);
{
  const r = validateDesignMd(toDesignMd(store.brandState));
  const got = 'input' in r && r.input ? JSON.stringify((r.input as BrandInput).typography?.scripts) : JSON.stringify(r);
  ok(got === JSON.stringify({ arabic: OWN }), `the Arabic settings come back whole (${got})`);
}

console.log('\n4. The typeface library');
load(withOwn);
{
  const ty = brandTheme(structuredClone(store.brandState)).typography;
  ok(JSON.stringify(L.languagesUsing(ty, 'Noto Kufi Arabic')) === '["Arabic"]', 'the Arabic font is used by Arabic');
  ok(L.languagesUsing(ty, 'Inter').length === 0, 'a font no language names is not');
}

console.log('\n5. The approved words');
ok(LANGUAGES_COPY.missingFigma('X') === 'X isn’t in this Figma, so Arabic text can’t show until it’s installed. Your brand still saves X.'
  && LANGUAGES_COPY.missingWeb('X') === 'X isn’t installed on this computer, so the preview shows a similar font. Your brand still saves X.', 'the two missing-font warnings');
ok(LANGUAGES_COPY.sizes === 'Sizes, line heights and weights come from Prism3. To change one, edit the brand’s design.md.'
  && LANGUAGES_COPY.fontTip === 'Every text style uses it for Arabic, except code.', 'the font’s line and its tip');

console.log('\n6. A brand that lists right-to-left components (#5877)');
{
  const listed = { ...structuredClone(withOwn), rtlComponents: ['text-field', 'checkbox-group'] } as unknown as BrandInput;
  load(listed);
  ok(rtlWords() === 'Text field, Checkbox row, Checkbox group', `the list is named in words, with the row its group brings (${rtlWords()})`);
  ok(L.setArabicOff() === null && !('rtlComponents' in store.brandState) && scripts() === 'null',
    `off takes the component list with it (${JSON.stringify((store.brandState as { rtlComponents?: unknown }).rtlComponents ?? null)})`);
  load(brands.prism3);
  ok(rtlWords() === '', 'a brand with no list names none');
  ok(LANGUAGES_COPY.offRtl('X') === 'Right-to-left components: X'
    && LANGUAGES_COPY.offAgainBare === 'Turning Arabic on again starts from Noto Sans Arabic, with no components.', 'the approved words for it');
}

console.log('\n7. Choosing the components (PR 11b)');
{
  const list = (): string => JSON.stringify((store.brandState as { rtlComponents?: unknown }).rtlComponents ?? null);
  const chosen = (): string => L.rtlChosen().map((x) => `${x.choice.name}${x.heldBy.length ? ` < ${x.heldBy.join()}` : ''}`).join('; ');
  const arabic = { ...structuredClone(brands.prism3), typography: { ...structuredClone(brands.prism3.typography), scripts: { arabic: { font: 'Noto Sans Arabic' } } } } as BrandInput;
  const was = load(arabic), out = tree();
  ok(chosen() === '' && L.rtlSelectAll().length === 10 && now() === was, 'reading the list writes nothing');
  ok(L.setRtlListed(['checkbox-group'], true) === null && list() === '["checkbox-group"]', `a tick stores what was ticked and not what it brings (${list()})`);
  ok(chosen() === 'Checkbox row < Checkbox group; Checkbox group', `the group brings its row, which it holds (${chosen()})`);
  ok(L.setRtlListed(['text-field'], true) === null && list() === '["checkbox-group","text-field"]' && tree() === out, `another tick joins it, and no token moves (${list()})`);
  ok(JSON.stringify(L.rtlSelectAll()) === '["textarea","select","password-field","card-number-field","number-input","radio-group","choice-tile-group","switch-row"]', `Select all lists the rest, but not a row a group brings (${L.rtlSelectAll().join()})`);
  ok(L.setRtlListed(L.rtlSelectAll(), true) === null && L.rtlChosen().length === 13 && L.rtlSelectAll().length === 0, `and that makes all thirteen (${L.rtlChosen().length})`);
  ok(L.setRtlListed([...L.rtlListed()], false) === null && now() === was, 'the last one unticked leaves the brand as it was, byte for byte');
  // A row listed by hand beside its group stays listed when the group goes.
  load({ ...arabic, rtlComponents: ['radio-row', 'radio-group'] } as BrandInput);
  L.setRtlListed(['radio-group'], false);
  ok(list() === '["radio-row"]' && chosen() === 'Radio row', `a row the brand lists itself outlives its group (${list()})`);
  // #6653: a brand that lists a component by an older id shows it ticked, and the next tick writes today's id. No listed
  // component has been renamed yet, so the rename is put in for these rows.
  const rows = DEF_RENAMES as DefRename[];
  rows.push({ def: 'old-text-field', kind: 'def', to: 'text-field', issue: 6653 });
  load({ ...arabic, rtlComponents: ['old-text-field'] } as BrandInput);
  ok(chosen() === 'Text field', `an older id shows as the component it is today (${chosen()})`);
  L.setRtlListed(['select'], true);
  ok(list() === '["text-field","select"]', `and the next tick writes today's id (${list()})`);
  rows.pop();
  const plain = load(brands.prism3);
  const why = L.setRtlListed(['select'], true);
  ok(typeof why === 'string' && now() === plain, `without Arabic the engine refuses, and the brand is left as it was (${why})`);
  ok([LANGUAGES_COPY.hintPlugin, LANGUAGES_COPY.hintWeb, LANGUAGES_COPY.built, LANGUAGES_COPY.heldBy('X'), LANGUAGES_COPY.stay(4), LANGUAGES_COPY.left(4)].join('|')
    === 'Each one you tick is added to Updates. Update file builds it.|The Figma plugin builds these. Your choices are saved in the brand’s design.md.|In this file. Update file leaves it as it is.|Needed by X'
    + '|The 4 components already in this file stay. Update file leaves them as they are.|4 right-to-left components are still in this file. Update file leaves them as they are.', 'the approved words for it');
}

console.log('\n8. The web font check');
{
  // A canvas that knows three fonts by the letters each holds, typed here: a font changes a probe's width only when the
  // probe has letters it draws. Anything else measures as the fallback. Set before the first question, which keeps it.
  const HAS: Record<string, RegExp> = { 'Only Arabic': /[\u0600-\u06FF]/, 'Only Latin': /[A-Za-z]/ };
  const ctx = { font: '', measureText(t: string) { const name = /"(.*)"/.exec(this.font)?.[1] ?? ''; return { width: HAS[name]?.test(t) ? 200 : 100 }; } };
  (globalThis as { document?: unknown }).document = { createElement: () => ({ getContext: () => ctx }) };
  const web = { hostFonts: [], hostFontStyles: new Map<string, number>() };
  ok(faceStatus('Only Arabic', web).ok, 'a font with only Arabic letters reads as installed');
  ok(faceStatus('Only Latin', web).ok, 'a font with only Latin letters reads as installed');
  ok(!faceStatus('Nowhere Sans', web).ok, 'a font that is not here does not');
  delete (globalThis as { document?: unknown }).document;
}

console.log(failed ? `\n❌ ${failed} FAILED — ${executed} assertions executed` : `\n✅ ALL PASS — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
