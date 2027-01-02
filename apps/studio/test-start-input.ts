/**
 * The start window's decisions (UI redesign S12), in Node, against the real engine.
 *
 *   npx tsx apps/studio/test-start-input.ts
 *
 * `src/state/start-input.ts` holds what each start path starts a brand from, the color card's hex check, the guard's
 * words, the design.md import check shared by every paste and every file, and where an import error points;
 * `src/provenance.ts` holds the count the guard names (`editCount`). The window that draws them is held in the browser
 * by `test:chrome` section 28 and `apps/plugin/test-start-screen.mjs`.
 *
 * INDEPENDENT OF WHAT IT CHECKS (docs/34). Every expected string is a literal typed here, from the owner's decisions
 * (S3, S6, S7, S10, G13, G15) and the approved strings table; every expected line number is counted by hand from the
 * fixture beside it; the Blank brand's values are concept v6's, restated; the color seed's expectation is built from
 * the engine's color conversion with today's shape written out, not from `seedFromColor`. "The engine takes it" is
 * the engine's own `brandTheme` and `resolvePreview`. `isDirty` is the oracle `editCount` must agree with at zero.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brandTheme, type BrandInput, resolvePreview, hexToRgb, rgbToOklch } from '@prism3/engine';
import { EXAMPLE_BRANDS_JSON as exampleBrands } from '@prism3/engine';
import * as S from './src/state/start-input';
import * as P from './src/state/palette-input';
import { editCount, isDirty, provenanceOf } from './src/provenance';

const HERE = dirname(fileURLToPath(import.meta.url));
let executed = 0, failed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) { console.log(`  ✓ ${label}`); return; }
  failed++;
  console.error(`  ✗ ${label}`);
};
const brands = exampleBrands as Record<string, BrandInput>;
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

console.log('Start paths\n');
{
  // G13 A: a neutral gray primary and every default (concept v6's Blank), restated.
  const blank = S.BLANK_BRAND();
  ok(same(blank, { id: 'untitled', root: 'prism', modes: ['light'], primary: { l: 0.5, c: 0.03, h: 250 }, neutral: { hue: 250, chroma: 0.004, auto: true } }),
    `G13: "Start blank" loads a neutral gray (${JSON.stringify(blank)})`);
  ok(blank.primary.c <= 0.03, `G13: Blank's primary chroma is at most 0.03, a gray, not the indigo it was (0.15) — ${blank.primary.c}`);
  let resolves = true;
  try { resolvePreview(brandTheme(blank)); } catch { resolves = false; }
  ok(resolves, 'G13: the engine resolves Blank in every mode');
  ok(S.BLANK_BRAND() !== S.BLANK_BRAND(), 'each call is a fresh object, so a load cannot edit the next one');

  // The color path writes today's bytes: id, root, modes from the old NEW_BRAND, then the color's OKLCH and a neutral
  // on its hue. The shape is written out here; only the color conversion is the engine's.
  for (const hx of ['#5e4bc3', '#1E1EFF', '#006666']) {
    const o = rgbToOklch(hexToRgb(hx));
    const want = { id: 'untitled', root: 'prism', modes: ['light'], primary: o, neutral: { hue: o.h, chroma: 0.006 } };
    ok(JSON.stringify(S.seedFromColor(hx)) === JSON.stringify(want), `the color path seeds ${hx} byte for byte as before S12`);
  }
}

console.log('\nThe color card\'s hex (S3)\n');
{
  ok(S.HEX_ERROR === 'Enter a hex color as #rrggbb.', `S3: the bad-hex error is the approved sentence ("${S.HEX_ERROR}")`);
  for (const [t, want] of [['#1e1eff', '#1e1eff'], ['  #1E1EFF ', '#1E1EFF'], ['#abc', null], ['1e1eff', null], ['#1e1efg', null], ['', null], ['#1e1eff00', null]] as const) {
    ok(S.readHex(t) === want, `readHex(${JSON.stringify(t)}) is ${JSON.stringify(want)} (got ${JSON.stringify(S.readHex(t))})`);
  }
}

console.log('\nThe guard (G15, S10)\n');
{
  const g = S.guardText('harbor', 'the aurora example', 3);
  ok(g.title === 'Replace harbor with the aurora example?', `S10: the title is "Replace ‹brand› with ‹choice›?" ("${g.title}")`);
  ok(g.body === '3 edits to harbor are not saved to a file. Export first to keep them.', `S10: the body is the approved sentence ("${g.body}")`);
  ok(g.discard === 'Discard 3 edits', `G15: the button says "Discard 3 edits" ("${g.discard}")`);
  const one = S.guardText('harbor', 'a new brand', 1);
  ok(one.body === '1 edit to harbor is not saved to a file. Export first to keep it.' && one.discard === 'Discard 1 edit',
    `one edit takes the singular ("${one.body}" / "${one.discard}")`);
  // #5979, DRAFT: no edits, but somebody's work. The file's own brand also says what the next Update file would do.
  const none = S.guardText('harbor', 'a new brand', 0);
  ok(none.body === 'It replaces harbor rather than opening beside it. Undo load brings harbor back until your next edit.' && none.discard === 'Replace brand',
    `#5979 no edits: the guard says the brand is replaced, and the way back ("${none.body}" / "${none.discard}")`);
  const second = S.guardText('untitled', 'the aurora example', 0, false, 'lakeside');
  ok(second.body === 'It replaces untitled rather than opening beside it. Undo load brings lakeside back until your next edit.', `#5979 a second replacement: the guard names the brand Undo load returns to ("${second.body}")`);
  const held = S.guardText('harbor', 'a new brand', 0, true);
  ok(held.body.endsWith(' The next Update file would write the new brand over harbor in this file.'), `#5979 a brand the file holds: the guard names what Update file would do ("${held.body}")`);
}

console.log('\nThe edit count the guard names\n');
{
  const base = structuredClone(brands.harbor);
  const p = provenanceOf({ kind: 'example', id: 'harbor' }, base);
  const cases: [string, (b: BrandInput) => void, number][] = [
    ['nothing changed', () => {}, 0],
    ['the primary color picked (one color, not three numbers)', (b) => { b.primary = { l: 0.6, c: 0.1, h: 30 }; }, 1],
    ['the primary hue alone', (b) => { b.primary = { ...b.primary, h: b.primary.h + 4 }; }, 1],
    ['Dark mode turned on (one list)', (b) => { b.modes = [...(b.modes ?? ['light']), 'dark']; }, 1],
    ['the name and the neutral chroma', (b) => { b.id = 'harbor-2'; b.neutral = { ...b.neutral, chroma: 0.02 }; }, 2],
    ['a setting added', (b) => { (b as Record<string, unknown>).buttonIcons = 'edges'; }, 1],
    ['the name, the primary and a mode', (b) => { b.id = 'x'; b.primary = { l: 0.4, c: 0.1, h: 10 }; b.modes = ['light', 'dark']; }, 3],
    ['a key reordered only', (b) => { const { id, ...rest } = b; Object.assign(b, {}); for (const k of Object.keys(b)) delete (b as Record<string, unknown>)[k]; Object.assign(b, rest, { id }); }, 0],
  ];
  for (const [what, edit, want] of cases) {
    const cur = structuredClone(base);
    edit(cur);
    const n = editCount(cur, p.baseline);
    ok(n === want, `${what}: ${want} edit${want === 1 ? '' : 's'} (counted ${n})`);
    ok((n === 0) === !isDirty(cur, p), `${what}: zero exactly when isDirty is false (count ${n}, dirty ${isDirty(cur, p)})`);
  }
}

console.log('\nImport errors name their line (S7)\n');
{
  ok(S.importErrorText({ text: 'Something is wrong. Fix it.', line: 4 }) === 'Something is wrong. Fix it.', '#5484 step 6: a known line is said in the sentence itself, never as a prefix');
  ok(S.importErrorText({ text: 'Something is wrong. Fix it.', line: null }) === 'Something is wrong. Fix it.', 'S7: no line, no prefix');
  ok(S.importErrorText({ text: 'no period', line: null }) === 'no period.', 'a message with no closing period gets one');

  // Each fixture's line is counted by hand: the opening --- is line 1.
  const cases: [string, string, number | null, RegExp][] = [
    ['no front matter', 'id: x\nprimary: { l: 0.5, c: 0.1, h: 200 }\n', 1, /must open with a '---' YAML frontmatter fence/],
    ['a repeated key', '---\nid: x\nid: y\n---\n', 3, /duplicate key 'id'/],
    ['a line that does not fit its block', '---\nid: x\n   primary: 3\n  foo: 2\n---\n', 3, /"primary: 3" is indented 3 spaces, which fits no block above it; align it with its siblings/],
    ['a bare #hex color', '---\nname: x\ncolors:\n  primary: #3366ff\n---\n', 4, /color 'primary' has no value/],
    ['an unknown mode', '---\nid: x\nprimary: { l: 0.5, c: 0.1, h: 200 }\nneutral: { hue: 1, chroma: 0.01 }\nmodes: [light, purple]\n---\n', 5, /unknown mode 'purple'/],
    ['a surface the ramp lacks', '---\nid: x\nprimary: { l: 0.5, c: 0.1, h: 200 }\nneutral: { hue: 1, chroma: 0.01 }\nsurfaces:\n  light:\n    base: banana\n---\n', 7, /is not a surface/],
    ['a bad namespace', '---\nid: x\nroot: "a b"\nprimary: { l: 0.5, c: 0.1, h: 200 }\nneutral: { hue: 1, chroma: 0.01 }\n---\n', 3, /root namespace/],
    // The font named on the line above the blank one: a message that quoted Inter as its example pointed there.
    ['#4543 a blank font', '---\nid: x\nprimary: { l: 0.5, c: 0.1, h: 200 }\nneutral: { hue: 1, chroma: 0.01 }\ntypography:\n  families:\n    display: Inter\n    body: ""\n---\n', 8, /typography\.families\.body: the font name is blank/],
    ['#4543 a mode\'s blank font', '---\nid: x\nprimary: { l: 0.5, c: 0.1, h: 200 }\nneutral: { hue: 1, chroma: 0.01 }\ntypography:\n  families:\n    title: Inter\nmodeLevers:\n  dark:\n    families:\n      title: ""\n---\n', 11, /modeLevers\.dark\.families\.title: the font name is blank/],
    ['#4032 an empty type style', '---\nname: x\ncolors:\n  primary: "#3366ff"\n  neutral-900: "#2A2522"\ntypography:\n  body-x:\n---\n', 7, /typography\.body-x: the type style is empty/],
    // The line comes with the engine's error, so `errorLine`'s own look for the closing fence, which trims both ends, is not reached.
    ['#5782 an indented fence', '---\nid: x\nprimary: { l: 0.5, c: 0.1, h: 200 }\nneutral:\n  hue: 200\n  ---\nlayout: { baseColumns: 16 }\n---\n', 6, /"---" is indented/],
    ['#5822 a blank font in a type style', '---\nname: x\ncolors:\n  primary: "#3366ff"\n  neutral-900: "#2A2522"\ntypography:\n  body-md:\n    fontFamily: ""\n    fontSize: 16px\n---\n', 8, /typography\.body-md\.fontFamily: the font name is blank/],
    // #6059: a setting that would have been dropped or misread. Mutations, each failing here by name: `assertBrandSettings` not
    // asked → `a misspelled setting`; the list step out of `errorLine` → `a gradient stop in a list`.
    ['#6059 a misspelled setting', '---\nid: x\nprimary: { l: 0.5, c: 0.1, h: 200 }\nneutral: { hue: 1, chroma: 0.01 }\ndensty: compact\n---\n', 5, /^densty: Prism3 has no setting by this name\. Did you mean density\?/],
    ['#6059 a misspelled script', '---\nid: x\nprimary: { l: 0.5, c: 0.1, h: 200 }\nneutral: { hue: 1, chroma: 0.01 }\ntypography:\n  scripts: { arabik: { font: Inter } }\n---\n', 6, /typography\.scripts\.arabik: Prism3 has no setting by this name\. Did you mean arabic\?/],
    ['#6059 a word where a number goes', '---\nid: x\nprimary: { l: 0.5, c: 0.1, h: 200 }\nneutral: { hue: 1, chroma: 0.01 }\nshadow: { tint: { hue: cool, amount: 0.1 } }\n---\n', 5, /shadow\.tint\.hue: "cool" is invalid — must be a number/],
    // #6376: a color's name, and a field beside its palette and step. Mutations, each failing here by name: `assertOverrideNames`
    // not called → the first; `'*': ANY` back in the table's `overrides` → the third; a line's key read one name at a time → the line.
    ['#6376 a misspelled color', '---\nid: x\nprimary: { l: 0.5, c: 0.1, h: 200 }\nneutral: { hue: 1, chroma: 0.01 }\noverrides:\n  light:\n    text.primary: { palette: neutral, step: "900" }\n    text.secondry: { palette: neutral, step: "800" }\n---\n', 8, /^overrides\.light\.text\.secondry: this brand has no color by this name\. Did you mean text\.secondary\?/],
    ['#6376 a name like no color', '---\nid: x\nprimary: { l: 0.5, c: 0.1, h: 200 }\nneutral: { hue: 1, chroma: 0.01 }\noverrides:\n  light:\n    glow: { palette: neutral, step: "900" }\n---\n', 7, /overrides\.light\.glow: this brand has no color by this name/],
    ['#6376 a made-up field', '---\nid: x\nprimary: { l: 0.5, c: 0.1, h: 200 }\nneutral: { hue: 1, chroma: 0.01 }\noverrides:\n  light:\n    text.primary: { palette: neutral, step: "900", alpha: 50 }\n---\n', 7, /overrides\.light\.text\.primary\.alpha: Prism3 has no setting by this name\. .* takes palette and step\./],
    ['#6059 a gradient position in percent', '---\nid: x\nprimary: { l: 0.5, c: 0.1, h: 200 }\nneutral: { hue: 1, chroma: 0.01 }\ngradients: [{ name: g, stops: [{ palette: primary, step: 600, position: 0% }, { palette: primary, step: 300, position: 1 }] }]\n---\n', 5, /gradients\[0\]\.stops\[0\]\.position: "0%" is invalid — must be a number/],
    ['#6059 a gradient stop in a list', '---\nid: x\nprimary: { l: 0.5, c: 0.1, h: 200 }\nneutral: { hue: 1, chroma: 0.01 }\ngradients:\n  - name: g\n    stops:\n      - { palette: primary, step: 600, position: 0 }\n      - { palette: primary, step: 300, position: 1 }\n  - name: position\n    stops:\n      - { palette: primary, step: 600, position: 0 }\n      - palette: primary\n        step: 300\n        position: 50\n---\n', 15, /gradients\[1\]\.stops\[1\]\.position: 50 is invalid — must be a number from 0 to 1/],
    // A JavaScript error out of the engine names no line, and none is guessed.
    ['no primary at all', '---\nid: x\nneutral: { hue: 1, chroma: 0.01 }\n---\n', null, /./],
    ['an unclosed front matter', '---\nid: x\n', null, /not closed/],
  ];
  for (const [what, text, line, says] of cases) {
    const r = S.validatePaste(text);
    if (!('error' in r)) { ok(false, `${what}: refused — it was accepted`); continue; }
    const shown = S.importErrorText(r.error);
    ok(r.error.line === line, `${what}: points at line ${line ?? 'none'} (points at ${r.error.line ?? 'none'})`);
    ok(says.test(r.error.why ?? ''), `${what}: Details says what is wrong ("${r.error.why}")`);
    // #5484 step 6 (Q-MS2 A): the sentence is plain: no setting's path, no quoted value, nothing the parser wrote. MUTATION: `plain` set to `message` → by name.
    ok(!/[\w-]+\.[\w-]+\.[\w-]+|"|: |engine|Prism3 has no/.test(shown.replace(/design\.md/g, '')), `${what}: the sentence is plain ("${shown}")`);
    // A file with no fence is no design.md at all, so its sentence says how one starts and names no line (held below).
    if (what === 'no front matter') continue;
    ok(shown.endsWith(line === null ? ' Fix it in the design.md, then import it again.' : ` Fix line ${line}, then import it again.`), `${what}: ends on what to do${line === null ? '' : `, at line ${line}`} ("${shown}")`);
    ok(!/\bat line \d+/.test(shown) && (shown.match(/\bline \d+/gi) ?? []).length === (line === null ? 0 : 1), `${what}: the parser's own line (counted inside the front matter) is not left to contradict it ("${shown}")`);
  }

  // #5321: the line comes off the engine's error as data (`DesignMdError.frontmatterLine`), never out of its words. The
  // misindented line repeats an earlier line's text, so a read of the words would land on line 2; the field says 5.
  // Literals typed here: the file line counted by hand, and the words as the import shows them.
  {
    const r = S.validatePaste('---\nfoo: 2\nbar:\n  x: 1\n foo: 2\n---\n');
    const shown = 'error' in r ? S.importErrorText(r.error) : '(accepted)';
    ok('error' in r && r.error.line === 5, `#5321 the import takes a misindented line's number from the error's field, not its words (points at ${'error' in r ? r.error.line : 'none'})`);
    ok(shown === 'This design.md couldn’t be read. A line in it is indented by the wrong amount. Fix line 5, then import it again.' && 'error' in r && r.error.why === 'design.md: "foo: 2" is indented 1 space, which fits no block above it; align it with its siblings.',
      `#5321 the import says the line once, and the parser's own words are for Details (${JSON.stringify(['error' in r ? r.error : null])})`);
    ok(S.errorLine('---\nid: x\n---\n', 'design.md: line 7: something', false) === null, '#5321 a line number in the words alone is not read as the line');
  }

  // The missing-fence refusal, verbatim (#5484 step 6, DRAFT, in place of #3553 Q-UI4 A's). Held for both dialects' parsers, each of which throws its own message.
  for (const [what, text] of [['no front matter', 'id: x\nprimary: { l: 0.5, c: 0.1, h: 200 }\n'], ['a standard-dialect brief with no fence', 'name: x\ncolors:\n  primary: "#3366ff"\n']] as const) {
    const r = S.validatePaste(text);
    const shown = 'error' in r ? S.importErrorText(r.error) : '(accepted)';
    ok(shown === 'This isn’t a design.md. It should start with a line of three dashes.', `#3553 Q-UI4 A, #5484 step 6, ${what}: says what it isn't, and how one starts ("${shown}")`);
  }
  ok(S.PASTE_EMPTY === 'Paste a design.md brief or choose a file first.', 'S2: the empty-box sentence is the approved one');
  for (const empty of ['', '   \n  ']) {
    const r = S.validatePaste(empty);
    ok('error' in r && S.importErrorText(r.error) === S.PASTE_EMPTY, `an empty paste box (${JSON.stringify(empty)}) asks for a brief`);
  }
  const file = S.validateDesignMd('');
  ok('error' in file && file.error.text === 'Nothing to import — the file is empty.', 'an empty FILE keeps today\'s sentence');

  for (const id of ['prism3', 'aurora', 'harbor', 'ref-standard']) {
    const text = readFileSync(join(HERE, `../../packages/engine/examples/${id}.design.md`), 'utf8');
    const r = S.validatePaste(text);
    ok('input' in r, `the ${id} example brief imports cleanly`);
  }
}

console.log('\nFile types (S6, G12)\n');
{
  ok(S.FILE_TYPE_ERROR === 'Choose a .md, .markdown or .txt file.', `S6: the wrong-type sentence is the approved one ("${S.FILE_TYPE_ERROR}")`);
  for (const [name, type, want] of [['a.md', '', true], ['a.markdown', '', true], ['a.TXT', '', true], ['brief', 'text/plain', true], ['a.png', 'image/png', false], ['a.pdf', 'application/pdf', false]] as const) {
    ok(S.isDesignMdFile({ name, type }) === want, `G12: "${name}" (${type || 'no type'}) is ${want ? 'accepted' : 'refused'}`);
  }
  ok(S.IMPORT_ACCEPT === '.md,.markdown,.txt,text/markdown,text/plain', 'G12: the pickers offer all three types');
}

console.log('\nOne check for both pastes (the S12 trap)\n');
{
  // Source scan: Start (`shell/start-area.ts`) imports the shared check and neither it nor `main.ts` defines one of its
  // own. The brand menu's import box left with #5345 step 2, so `main.ts` imports none. A browser half (`test:chrome`
  // section 2075) drives Start's box.
  const main = readFileSync(join(HERE, 'src/main.ts'), 'utf8');
  const start = readFileSync(join(HERE, 'src/shell/start-area.ts'), 'utf8');
  const importsShared = (src: string): boolean => /import\s*\{[^}]*\bvalidatePaste\b[^}]*\}\s*from\s*'(\.\.?\/)+state\/start-input'/.test(src);
  ok(!/\bvalidatePaste\b/.test(main), 'the brand menu has no import box of its own (#5345 step 2): main.ts uses no paste check');
  ok(importsShared(start), 'Start imports validatePaste from state/start-input');
  for (const [name, src] of [['main.ts', main], ['shell/start-area.ts', start]] as const) {
    ok(!/(const|function)\s+(validateDesignMd|validatePaste|parseDesignMd)\b/.test(src), `${name} defines no import check of its own`);
    ok(!/\b(parseDesignMd|parseStandardDesignMd|standardToBrandInput)\b/.test(src), `${name} does not parse a design.md itself`);
  }
}

console.log('\n#2241: starting from a pure gray stores no noise hue, and its neutral is gray');
// A pure gray has no hue (#2241). Starting from one, the primary is stored with hue 0 (the stored form), and the neutral,
// which would lean to the color's hue, has none to lean to, so it is gray (chroma 0): the owner's no-hue rule (Q58 B, Q73
// A) as the fallback, which also leaves the shadow untinted. A picked gray takes the same stored form (`oklchOf`).
for (const hx of ['#808080', '#333333']) {
  const seed = S.seedFromColor(hx);
  const t = brandTheme(structuredClone(seed));
  ok(seed.primary.h === 0 && seed.neutral.chroma === 0 && !seed.neutral.auto && t.shadow.tint.hue === null,
    `#2241 starting from ${hx}: the primary stores hue 0, the neutral is gray, and the shadow is untinted (got primary hue ${seed.primary.h}, neutral ${JSON.stringify(seed.neutral)}, shadow hue ${t.shadow.tint.hue})`);
  ok(P.oklchOf(hx).h === 0, `#2241 a picked ${hx} is stored with hue 0 (got ${P.oklchOf(hx).h})`);
}
// The other side: a real color still seeds a neutral that leans to its hue.
{
  const seed = S.seedFromColor('#3366cc');
  ok(seed.neutral.chroma === 0.006 && Math.abs(seed.neutral.hue - seed.primary.h) < 1e-9 && seed.primary.h > 0,
    `#2241 starting from a real color (#3366cc), the neutral still leans to its hue (got ${JSON.stringify(seed.neutral)}, primary hue ${seed.primary.h})`);
}

// #4312 review: a design.md that writes a hex anchor (#4133) is stored as OKLCH, so the color fields can read it;
// it used to pass validation and keep the string, and the primary field showed #NaNNaNNaN. The numbers are the note's
// own literal for #2f6b4f, typed here, not computed by the conversion under test.
{
  const r = S.validateDesignMd('---\nid: probe\nprimary: "#2f6b4f"\nneutral: { hue: 160, chroma: 0.008, anchor: "#2f6b4f" }\nbrandColors:\n  - { name: accent, oklch: "#2f6b4f" }\n---\n');
  const inp = ('input' in r ? r.input : null) as any;
  const near = (o: any): boolean => !!o && typeof o === 'object' && Math.abs(o.l - 0.4794) < 5e-5 && Math.abs(o.c - 0.078) < 5e-5 && Math.abs(o.h - 161.08) < 5e-3;
  ok(near(inp?.primary) && near(inp?.neutral?.anchor) && near(inp?.brandColors?.[0]?.oklch),
    `#4312 a hex-anchored design.md is stored as OKLCH { l: 0.4794, c: 0.078, h: 161.08 } at primary, neutral.anchor and brandColors (got ${JSON.stringify(inp ?? r)})`);
}

// #4312 review: the file's stored brand loads through the same `storedInput` (main.ts's restore-input), so a hex anchor an
// agent's apply-theme stored arrives as OKLCH too. Same typed literal.
{
  const inp = S.storedInput({ id: 'b', primary: '#2f6b4f', neutral: { hue: 160, chroma: 0.008, anchor: '#2f6b4f' }, brandColors: [{ name: 'accent', oklch: '#2f6b4f' }] }) as any;
  const near = (o: any): boolean => !!o && typeof o === 'object' && Math.abs(o.l - 0.4794) < 5e-5 && Math.abs(o.c - 0.078) < 5e-5 && Math.abs(o.h - 161.08) < 5e-3;
  ok(near(inp.primary) && near(inp.neutral?.anchor) && near(inp.brandColors?.[0]?.oklch),
    `#4312 a stored brand with a hex anchor loads as OKLCH at primary, neutral.anchor and brandColors (got ${JSON.stringify(inp)})`);
}

// #3076 — a brief with a brand icon map imports whole: Studio has no control for it yet (Q7 A), so the import must not drop
// it on the way to the plugin, which builds with it.
{
  const brief = '---\nid: icons3076\nprimary: { l: 0.55, c: 0.15, h: 260 }\nneutral: { hue: 260, chroma: 0.01 }\n' +
    'icons: { map: { plus: add, check: checkmark }, glyphs: { add: { path: "M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z" }, checkmark: { path: "M9.5 15.6 5.4 11.5 4 12.9l5.5 5.5L20 7.9z" } } }\n---\n';
  const imp = S.validateDesignMd(brief) as { input?: BrandInput; error?: unknown };
  ok(imp.input?.icons?.map?.plus === 'add' && imp.input?.icons?.glyphs?.add?.path === 'M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z',
    `#3076 a design.md with an icon map imports with the map and its art (got ${JSON.stringify(imp.input?.icons ?? imp.error)})`);
}


/** The first variant of the engine's authored `previewSpec`, reached without a deep import: `resolvePreview(...).spec`
 *  hands a variant that has no `weights` back by reference, so this is the shared object itself. */
const sharedPreviewVariant = (): { weights?: Record<string, string> } =>
  resolvePreview(brandTheme(structuredClone((exampleBrands as Record<string, BrandInput>).prism3))).spec.components[0].variants[0] as { weights?: Record<string, string> };
/** #4548/#4549: no brand input reaches the one refusal only `resolvePreview` makes (an engine bug, by design), so the
 *  engine's own exported `previewSpec` is made unreadable to it: `resolveAllModes` never reads it, the store's rebuild
 *  does. Restored after `fn`. */
const whileOnlyPreviewRefuses = <T>(fn: () => T): T => {
  const v = sharedPreviewVariant();
  const saved = v.weights;
  v.weights = { bogus: 'regular' };
  try { return fn(); } finally { delete v.weights; if (saved) v.weights = saved; }
};
{
  const brief = '---\nid: prev4549\nprimary: { l: 0.55, c: 0.15, h: 260 }\nneutral: { hue: 260, chroma: 0.01 }\n---\n';
  ok('input' in S.validateDesignMd(brief), '#4549 the brief imports with the engine as it ships');
  const r = whileOnlyPreviewRefuses(() => S.validateDesignMd(brief)) as { input?: BrandInput; error?: unknown };
  ok(!r.input && !!r.error, `#4549 a brief only the preview resolution refuses is refused at import, as the store would (${JSON.stringify(r.error ?? 'accepted')})`);
}

console.log(`\n${executed - failed}/${executed} passed.`);
if (failed) process.exit(1);
