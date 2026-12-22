/**
 * DTCG SHAPE GATE (#636): every committed `packages/engine/out/*.tokens.json` through a DTCG validator.
 *
 * The other gates here ask whether a stock Style Dictionary can READ the emitted tokens. This one asks whether each
 * token's `$type` and `$value` have the shape DTCG gives them. The validator is `dtcg-validator.mjs`, copied from
 * TokenPress with one rule corrected to the spec: a font family may be one name as a string (Format §8.3).
 *
 * INDEPENDENCE (docs/34). Nothing here imports the engine, and the expected side of every proof is typed out below:
 *
 *   [PROOF]     authored bad trees, at least one for every code that can fail this gate, each with the code it must
 *               raise at the path it must raise it. An authored good tree must raise nothing. None of them is the
 *               emitter's output, so a validator that stopped seeing a defect fails here even while every emitted file
 *               is clean. The validator's source is read for its codes, so a new one with no bad tree fails. That is
 *               coverage by code: where one code guards several conditions, not every condition has a tree.
 *   [SCOPE]     every file this gate promises is there and holds tokens, by name. Files are read from `out/`, and one
 *               no promise names fails too, so a new projection has to be placed here before it can ship unread.
 *   [REACH]     in a copy of each file, the first and last token's `$type` become a type DTCG doesn't define. Both must
 *               be reported. A validator that skips part of a real tree reads the same as a clean one otherwise.
 *   [SHAPE]     the rule: no finding, HELD aside. A finding is any error, and any warning but EXPERIMENTAL_TYPE.
 *   [HELD]      the known findings on the canonical `<brand>.tokens.json`, the engine's own tree. The files a
 *               consumer gets have none. Each is pinned by file kind, code, path and written form. A pin nothing matches fails, so a fixed one is deleted rather than left to cover the
 *               next defect. HELD is not a pass: the run prints each with its count.
 *
 * WHY `UNKNOWN_TYPE` FAILS HERE THOUGH THE VALIDATOR ONLY WARNS. Format §5.2.2 says `$type`'s value "is one of the
 * values specified in this specification's respective type definitions". The severity is the gate's to set.
 *
 * ONE HOUSE CHECK. `OPACITY_OUT_OF_RANGE` isn't a DTCG rule. It is TokenPress's own, matched on the token's name, and
 * it fails this gate because an opacity outside 0 to 1 is a real defect whatever the spec says.
 *
 * WHAT GREEN DOESN'T MEAN. The projection departs from the spec in two known ways, and the validator reports neither:
 *   - durations are strings (owner decision A on #4123). The validator recognizes the types it calls experimental
 *     (`duration`, `cubicBezier`, `strokeStyle`, `transition`, `gradient`, `border`) and never looks at their values.
 *   - typography values carry `textDecoration`, `textCase` and `fontStyle`, which aren't among Format §9.8's
 *     properties (owner decision A on #4128). The validator doesn't object to a sub-property it doesn't know.
 * The run prints the count of each, and #5643 lists the validator's other differences from the spec. It doesn't follow
 * aliases either; the engine's own gates do.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateDTCGFile } from './dtcg-validator.mjs';

const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'engine', 'out');
const failures = [];
const fail = (label, msg) => failures.push(`${label} ${msg}`);
const pass = (label, msg) => console.log(`  ✓ ${label} ${msg}`);

/** What fails the gate, from one validator run. */
const findings = (tree) => {
  const r = validateDTCGFile(tree);
  return [...r.errors, ...r.warnings.filter((w) => w.code !== 'EXPERIMENTAL_TYPE')];
};

// ---- [PROOF] -----------------------------------------------------------------------------------
const px = (value) => ({ value, unit: 'px' });
const srgb = (...components) => ({ colorSpace: 'srgb', components });
const GOOD = {
  $extensions: { 'org.example': { note: 'file level' } },
  brand: {
    ink: { $type: 'color', $value: { ...srgb(0.1, 0.2, 0.3), alpha: 0.5, hex: '#1a334d' }, $description: 'Ink.' },
    link: { $type: 'color', $value: '{brand.ink}', $deprecated: true },
    space: { 100: { $type: 'dimension', $value: px(8) }, 200: { $type: 'dimension', $value: { value: 1, unit: 'rem' } } },
    face: { $type: 'fontFamily', $value: ['Example Sans', 'sans-serif'] },
    'face-one': { $type: 'fontFamily', $value: 'Example Sans' },
    'face-alias': { $type: 'fontFamily', $value: '{brand.face}' },
    weight: { $type: 'fontWeight', $value: 450 },
    ratio: { $type: 'number', $value: 1.5 },
    fade: { $type: 'duration', $value: { value: 200, unit: 'ms' } },
    body: { $type: 'typography', $value: { fontFamily: '{brand.face}', fontSize: px(16), fontWeight: 400, lineHeight: 1.5, letterSpacing: px(0) } },
    lift: { $type: 'shadow', $value: [{ color: srgb(0, 0, 0), offsetX: px(0), offsetY: px(2), blur: px(4), spread: px(0) }] },
  },
};
/** [what is wrong, the token at `brand.bad`, the code it must raise]. A row's path is `brand.bad` unless it names one. */
const BAD = [
  ['a type DTCG does not define', { $type: 'colour', $value: srgb(0, 0, 0) }, 'UNKNOWN_TYPE'],
  ['no type', { $value: 4 }, 'MISSING_TYPE'],
  ['a token with no value', { $type: 'number', $description: 'Nothing here.' }, 'MISSING_VALUE'],
  ['a color as a hex string', { $type: 'color', $value: '#ff0000' }, 'INVALID_COLOR_VALUE'],
  ['a color with no color space', { $type: 'color', $value: { components: [0, 0, 0] } }, 'MISSING_COLOR_SPACE'],
  ['a color in a space DTCG does not name', { $type: 'color', $value: { colorSpace: 'rgb', components: [0, 0, 0] } }, 'UNKNOWN_COLOR_SPACE'],
  ['a color with no components', { $type: 'color', $value: { colorSpace: 'srgb' } }, 'MISSING_COLOR_COMPONENTS'],
  ['a color with two components', { $type: 'color', $value: srgb(0, 0) }, 'INVALID_COLOR_COMPONENTS'],
  ['a color on the 0–255 scale', { $type: 'color', $value: srgb(255, 0, 0) }, 'INVALID_COLOR_COMPONENT'],
  ['a color component as a string', { $type: 'color', $value: srgb('0', 0, 0) }, 'INVALID_COLOR_COMPONENT'],
  ['an HSL saturation of 200', { $type: 'color', $value: { colorSpace: 'hsl', components: [0, 200, 50] } }, 'INVALID_COLOR_COMPONENT'],
  ['an alpha of 50', { $type: 'color', $value: { ...srgb(0, 0, 0), alpha: 50 } }, 'INVALID_COLOR_ALPHA'],
  ['a dimension as a string', { $type: 'dimension', $value: '16px' }, 'INVALID_DIMENSION_VALUE'],
  ['a dimension whose number is a string', { $type: 'dimension', $value: { value: '16', unit: 'px' } }, 'INVALID_DIMENSION_NUMBER'],
  ['a dimension with no unit', { $type: 'dimension', $value: { value: 0 } }, 'INVALID_DIMENSION_UNIT'],
  ['a dimension in a unit nobody has', { $type: 'dimension', $value: { value: 1, unit: 'furlong' } }, 'UNKNOWN_DIMENSION_UNIT'],
  ['a font family as a number', { $type: 'fontFamily', $value: 12 }, 'INVALID_FONT_FAMILY_VALUE'],
  ['a font stack in one string', { $type: 'fontFamily', $value: 'Example Sans, sans-serif' }, 'INVALID_FONT_FAMILY_VALUE'],
  ['a font family alias with no closing brace', { $type: 'fontFamily', $value: '{brand.face' }, 'INVALID_FONT_FAMILY_VALUE'],
  ['a font family alias with no opening brace', { $type: 'fontFamily', $value: 'brand.face}' }, 'INVALID_FONT_FAMILY_VALUE'],
  ['two font family aliases in one string', { $type: 'fontFamily', $value: '{brand.face}, {brand.face-one}' }, 'INVALID_FONT_FAMILY_VALUE'],
  ['an empty font family', { $type: 'fontFamily', $value: '' }, 'INVALID_FONT_FAMILY_VALUE'],
  ['a font family of spaces', { $type: 'fontFamily', $value: '  ' }, 'INVALID_FONT_FAMILY_VALUE'],
  ['a font family list holding a number', { $type: 'fontFamily', $value: ['Example Sans', 12] }, 'INVALID_FONT_NAME'],
  ['a font weight of 1200', { $type: 'fontWeight', $value: 1200 }, 'INVALID_FONT_WEIGHT_NUMBER'],
  ['a font weight in words DTCG does not list', { $type: 'fontWeight', $value: 'chunky' }, 'INVALID_FONT_WEIGHT_KEYWORD'],
  ['a font weight as a list', { $type: 'fontWeight', $value: [400] }, 'INVALID_FONT_WEIGHT_VALUE'],
  ['a number as a string', { $type: 'number', $value: '1.5' }, 'INVALID_NUMBER_VALUE'],
  ['an opacity of 50 (a house check, not a DTCG rule)', { opacity: { $type: 'number', $value: 50 } }, 'OPACITY_OUT_OF_RANGE', 'brand.bad.opacity'],
  ['a typography value as a string', { $type: 'typography', $value: '16px Example Sans' }, 'INVALID_TYPOGRAPHY_VALUE'],
  ['a typography family as a number', { $type: 'typography', $value: { fontFamily: 12 } }, 'INVALID_TYPOGRAPHY_FONTFAMILY'],
  ['a typography family list holding a number', { $type: 'typography', $value: { fontFamily: ['Example Sans', 12] } }, 'INVALID_TYPOGRAPHY_FONTFAMILY_ITEM'],
  ['a typography weight of 1200', { $type: 'typography', $value: { fontWeight: 1200 } }, 'INVALID_TYPOGRAPHY_FONTWEIGHT'],
  ['a typography weight as a list', { $type: 'typography', $value: { fontWeight: [400] } }, 'INVALID_TYPOGRAPHY_FONTWEIGHT_TYPE'],
  ['a typography style nobody has', { $type: 'typography', $value: { fontStyle: 'wavy' } }, 'INVALID_TYPOGRAPHY_FONTSTYLE'],
  ['a typography style as a number', { $type: 'typography', $value: { fontStyle: 1 } }, 'INVALID_TYPOGRAPHY_FONTSTYLE_TYPE'],
  ['a typography size whose number is a string', { $type: 'typography', $value: { fontSize: { value: '16', unit: 'px' } } }, 'INVALID_TYPOGRAPHY_FONTSIZE_VALUE'],
  ['a typography size whose unit is a number', { $type: 'typography', $value: { fontSize: { value: 16, unit: 1 } } }, 'INVALID_TYPOGRAPHY_FONTSIZE_UNIT'],
  ['a typography letter spacing whose number is a string', { $type: 'typography', $value: { letterSpacing: { value: '0', unit: 'px' } } }, 'INVALID_TYPOGRAPHY_LETTERSPACING_VALUE'],
  ['a typography letter spacing whose unit is a number', { $type: 'typography', $value: { letterSpacing: { value: 0, unit: 1 } } }, 'INVALID_TYPOGRAPHY_LETTERSPACING_UNIT'],
  ['a typography size as a string', { $type: 'typography', $value: { fontSize: '16px' } }, 'INVALID_TYPOGRAPHY_FONTSIZE'],
  ['a typography letter spacing as a number', { $type: 'typography', $value: { letterSpacing: 0.02 } }, 'INVALID_TYPOGRAPHY_LETTERSPACING'],
  ['a typography line height as a string', { $type: 'typography', $value: { lineHeight: '24px' } }, 'INVALID_TYPOGRAPHY_LINEHEIGHT'],
  ['a shadow layer with no blur', { $type: 'shadow', $value: [{ color: srgb(0, 0, 0), offsetX: px(0), offsetY: px(2) }] }, 'MISSING_SHADOW_PROPERTY'],
  ['a shadow layer that is a string', { $type: 'shadow', $value: ['0 2px 4px black'] }, 'INVALID_SHADOW_OBJECT'],
  ['a deprecation that is a number', { $type: 'number', $value: 1, $deprecated: 1 }, 'INVALID_DEPRECATED'],
  ['extensions that are a string', { $type: 'number', $value: 1, $extensions: 'note' }, 'INVALID_EXTENSIONS'],
  ['a description that is not text', { $type: 'number', $value: 1, $description: 7 }, 'INVALID_DESCRIPTION'],
  ['a name holding a brace', { 'a{b': { $type: 'number', $value: 1 } }, 'INVALID_NAME_CHARS', 'brand.bad.a{b'],
  ['a name starting with $', { $nope: { $type: 'number', $value: 1 } }, 'INVALID_NAME_PREFIX', 'brand.bad.$nope'],
];
{
  const good = findings(GOOD);
  for (const f of good) fail('[PROOF]', `the good tree raises ${f.code} at ${f.path}: ${f.message}`);
  let caught = 0;
  for (const [what, token, code, path = 'brand.bad'] of BAD) {
    const got = findings({ brand: { ...GOOD.brand, bad: token } });
    if (got.some((f) => f.code === code && f.path === path)) caught++;
    else fail('[PROOF]', `${what}: expected ${code} at ${path}, got ${got.map((f) => `${f.code} at ${f.path}`).join(', ') || 'nothing'}`);
  }
  // Coverage, both ways: a code with no row is unproven, and a row whose code isn't found means this read broke.
  const source = readFileSync(new URL('./dtcg-validator.mjs', import.meta.url), 'utf8');
  const raised = new Set([...source.matchAll(/this\.add(?:Error|Warning)\(\s*path,\s*'([A-Z_]+)'/g)].map((m) => m[1]));
  raised.delete('EXPERIMENTAL_TYPE');
  const rows = new Set(BAD.map(([, , code]) => code));
  const unproven = [...raised].filter((c) => !rows.has(c));
  const unfound = [...rows].filter((c) => !raised.has(c));
  for (const c of unproven) fail('[PROOF]', `${c}: the validator can raise it and no authored bad tree proves it. Add a row to BAD`);
  for (const c of unfound) fail('[PROOF]', `${c}: a row expects it and the validator's source has no such code`);
  if (caught === BAD.length && !good.length && !unproven.length && !unfound.length) pass('[PROOF]', `${caught} authored bad trees each raise their own code, covering all ${raised.size} codes that can fail this gate; the good tree raises nothing`);
}

// ---- [HELD] ------------------------------------------------------------------------------------
const isAlias = (v) => typeof v === 'string' && /^\{[^{}]+\}$/.test(v);
/**
 * Known findings on the canonical files, which stay as the engine's own tree (#636). `kinds` are file kinds from `kindOf`; `form` is the written form
 * the pin covers, so another wrong value of the same type isn't covered by it. Every pin must match in every brand.
 */
const HELD = [
  {
    id: 'color-string', kinds: ['canonical'], code: 'INVALID_COLOR_VALUE', path: /./,
    form: (t) => typeof t.$value === 'string' && /^(#[0-9a-f]{6}([0-9a-f]{2})?|rgba?\([\d., ]+\))$/i.test(t.$value),
    why: 'a CSS color string. Color module §4.1 asks for an object. The projection writes the object (#4123)',
  },
  {
    id: 'dimension-string', kinds: ['canonical'], code: 'INVALID_DIMENSION_VALUE', path: /./,
    form: (t) => typeof t.$value === 'string' && /^-?\d*\.?\d+(px|rem)$/.test(t.$value),
    why: 'a CSS length string. Format §8.2 asks for an object. The projection writes the object (#4123)',
  },
  {
    id: 'spring-types', kinds: ['canonical'], code: 'UNKNOWN_TYPE', path: /^[^.]+\.motion\.(spring|spring-easing)\.[^.]+$/,
    form: (t) => t.$type === 'spring' || t.$type === 'linearEasing',
    why: '`spring` and `linearEasing`, which DTCG does not define. The projection leaves them out (#642)',
  },
];

// ---- [SCOPE] -----------------------------------------------------------------------------------
/** The files this gate promises to read, by brand. Every brand has those in EVERY_BRAND. */
const EVERY_BRAND = ['', '.base', '.web.base', '.reduced-motion.media', '.mobile.media', '.dark.overlay', '.hc-dark.overlay', '.hc-light.overlay'];
const PROMISED = {
  aurora: EVERY_BRAND,
  harbor: EVERY_BRAND,
  prism3: [...EVERY_BRAND, '.brand-b-dark.overlay', '.brand-b-hc-dark.overlay', '.brand-b-hc-light.overlay', '.brand-b-light.overlay',
    '.mobile.brand-b-dark.media', '.mobile.brand-b-hc-dark.media', '.mobile.brand-b-hc-light.media', '.mobile.brand-b-light.media'],
  'ref-legacy': EVERY_BRAND,
  'ref-standard': EVERY_BRAND,
};
const kindOf = (infix) => (infix === '' ? 'canonical' : infix === '.web.base' ? 'web' : infix.split('.').pop());

/** Every token in a tree, by this gate's own walk: an object with `$value`. The validator's count is never asked. */
const tokensOf = (node, path = '', out = []) => {
  if (!node || typeof node !== 'object') return out;
  if ('$value' in node) out.push([path, node]);
  for (const [k, v] of Object.entries(node)) if (!k.startsWith('$')) tokensOf(v, path ? `${path}.${k}` : k, out);
  return out;
};

const promised = Object.entries(PROMISED).flatMap(([brand, infixes]) => infixes.map((infix) => ({ brand, infix, file: `${brand}${infix}.tokens.json` })));
const present = readdirSync(OUT).filter((f) => f.endsWith('.tokens.json'));
for (const f of present) if (!promised.some((p) => p.file === f)) fail('[SCOPE]', `${f}: in out/, and no promise names it. Add it to PROMISED`);

const heldCount = new Map(HELD.map((h) => [h.id, new Map()]));
const unread = {};
const extra = {};
/** Format §9.8's typography properties. */
const TYPOGRAPHY = ['fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight'];
let files = 0;
let total = 0;
for (const { brand, infix, file } of promised) {
  if (!present.includes(file)) { fail('[SCOPE]', `${file}: promised, and not in out/`); continue; }
  const text = readFileSync(resolve(OUT, file), 'utf8');
  const tree = JSON.parse(text);
  const tokens = tokensOf(tree);
  if (tokens.length < 2) { fail('[SCOPE]', `${file}: holds ${tokens.length} tokens, so there is nothing to check`); continue; }
  files++;
  total += tokens.length;

  // [REACH]: on a copy, so the file read above is untouched.
  const copy = JSON.parse(text);
  const ends = [tokensOf(copy)[0], tokensOf(copy).at(-1)];
  for (const [, t] of ends) t.$type = 'not-a-dtcg-type';
  const seen = findings(copy).filter((f) => f.code === 'UNKNOWN_TYPE').map((f) => f.path);
  for (const [path] of ends) if (!seen.includes(path)) fail('[REACH]', `${file}: ${path} was given a type DTCG doesn't define and the validator said nothing`);

  // [SHAPE], with [HELD] taken out by name.
  const at = new Map(tokens);
  const kind = kindOf(infix);
  for (const f of findings(tree)) {
    const token = at.get(f.path);
    const held = token && HELD.find((h) => h.kinds.includes(kind) && h.code === f.code && h.path.test(f.path) && h.form(token));
    if (held) {
      const key = `${brand} ${kind}`;
      heldCount.get(held.id).set(key, (heldCount.get(held.id).get(key) ?? 0) + 1);
    } else fail('[SHAPE]', `${file}: ${f.path} — ${f.code}: ${f.message}${token ? `; it is ${JSON.stringify({ $type: token.$type, $value: token.$value }).slice(0, 140)}` : ''}`);
  }
  if (kind !== 'canonical') {
    for (const [, t] of tokens) if (['duration', 'cubicBezier', 'strokeStyle', 'transition', 'gradient', 'border'].includes(t.$type) && !isAlias(t.$value)) unread[t.$type] = (unread[t.$type] ?? 0) + 1;
    for (const [, t] of tokens) if (t.$type === 'typography' && !isAlias(t.$value)) for (const k of Object.keys(t.$value)) if (!TYPOGRAPHY.includes(k)) extra[k] = (extra[k] ?? 0) + 1;
  }
}
for (const h of HELD) {
  for (const brand of Object.keys(PROMISED)) for (const kind of h.kinds) {
    if (!heldCount.get(h.id).get(`${brand} ${kind}`)) fail('[HELD]', `${h.id}: nothing in ${brand}'s ${kind} file matches this pin any more. Delete it, or drop that file kind from it`);
  }
}

const has = (label) => failures.some((f) => f.startsWith(label));
if (!has('[SCOPE]')) pass('[SCOPE]', `${files} promised files, ${total} tokens`);
if (!has('[REACH]')) pass('[REACH]', "a type DTCG doesn't define is reported at both ends of every file");
if (!has('[SHAPE]')) pass('[SHAPE]', 'no finding outside the held list');
console.log('\n  Held in the canonical files, not passed (#636):');
for (const h of HELD) console.log(`    ${h.id}: ${[...heldCount.get(h.id).values()].reduce((a, b) => a + b, 0)} tokens in the ${h.kinds.join(' and ')} files. ${h.why}.`);
console.log(`\n  Not checked for shape, in the conforming files: ${Object.entries(unread).map(([t, n]) => `${n} ${t}`).join(', ')}. The validator recognizes these types and doesn't read their values. The durations are strings, a known departure from Format §8.5 (#4123).`);
console.log(`\n  Not reported, in the conforming files: typography properties Format §9.8 doesn't list: ${Object.entries(extra).map(([k, n]) => `${n} ${k}`).join(', ')}. Also a known departure (#4128).`);

if (failures.length) {
  console.error(`\n✗ DTCG shape gate: ${failures.length} failure${failures.length === 1 ? '' : 's'}`);
  for (const f of failures.slice(0, 40)) console.error(`  ${f}`);
  if (failures.length > 40) console.error(`  … and ${failures.length - 40} more`);
  process.exit(1);
}
console.log('\n✓ DTCG shape gate clean.');
