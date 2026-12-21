/**
 * DTCG SHAPE GATE (#636): every committed `packages/engine/out/*.tokens.json` through a DTCG validator.
 *
 * The other gates here ask whether a stock Style Dictionary can READ the emitted tokens. This one asks whether each
 * token's `$type` and `$value` have the shape DTCG gives them. The validator is `dtcg-validator.mjs`, copied from
 * TokenPress, and it is run as it stands.
 *
 * INDEPENDENCE (docs/34). Nothing here imports the engine, and the expected side of every proof is typed out below:
 *
 *   [PROOF]     authored bad trees, one per way a token can be wrong, each with the code it must raise at the path it
 *               must raise it. An authored good tree must raise nothing. None of them is the emitter's output, so a
 *               validator that stopped seeing a defect fails here even while every emitted file is clean.
 *   [SCOPE]     every file this gate promises is there and holds tokens, by name. Files are read from `out/`, and one
 *               no promise names fails too, so a new projection has to be placed here before it can ship unread.
 *   [REACH]     in a copy of each file, the first and last token's `$type` become a type DTCG doesn't define. Both must
 *               be reported. A validator that skips part of a real tree reads the same as a clean one otherwise.
 *   [SHAPE]     the rule: no finding, HELD aside. A finding is any error, and any warning but EXPERIMENTAL_TYPE.
 *   [HELD]      the findings on today's output that are the owner's to rule on, each pinned by file kind, code, path
 *               and written form. A pin nothing matches fails, so a fixed one is deleted rather than left to cover the
 *               next defect. HELD is not a pass: the run prints each with its count.
 *
 * WHY `UNKNOWN_TYPE` FAILS HERE THOUGH THE VALIDATOR ONLY WARNS. Format §5.2.2 says `$type`'s value "is one of the
 * values specified in this specification's respective type definitions". The severity is the gate's to set; the
 * validator's rules are untouched.
 *
 * WHAT GREEN DOESN'T MEAN. The validator recognizes the types it calls experimental (`duration`, `cubicBezier`,
 * `strokeStyle`, `transition`, `gradient`, `border`) and never looks at their values. That is where the one known
 * departure from the spec in the projection sits: durations are strings (owner decision A on #4123). The run prints
 * how many tokens that leaves unread, and #5643 lists the validator's other differences from the spec. It doesn't follow aliases either; the engine's own gates do.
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
  ['an alpha of 50', { $type: 'color', $value: { ...srgb(0, 0, 0), alpha: 50 } }, 'INVALID_COLOR_ALPHA'],
  ['a dimension as a string', { $type: 'dimension', $value: '16px' }, 'INVALID_DIMENSION_VALUE'],
  ['a dimension whose number is a string', { $type: 'dimension', $value: { value: '16', unit: 'px' } }, 'INVALID_DIMENSION_NUMBER'],
  ['a dimension with no unit', { $type: 'dimension', $value: { value: 0 } }, 'INVALID_DIMENSION_UNIT'],
  ['a dimension in a unit nobody has', { $type: 'dimension', $value: { value: 1, unit: 'furlong' } }, 'UNKNOWN_DIMENSION_UNIT'],
  ['a font family as a number', { $type: 'fontFamily', $value: 12 }, 'INVALID_FONT_FAMILY_VALUE'],
  ['a font family list holding a number', { $type: 'fontFamily', $value: ['Example Sans', 12] }, 'INVALID_FONT_NAME'],
  ['a font weight of 1200', { $type: 'fontWeight', $value: 1200 }, 'INVALID_FONT_WEIGHT_NUMBER'],
  ['a font weight in words DTCG does not list', { $type: 'fontWeight', $value: 'chunky' }, 'INVALID_FONT_WEIGHT_KEYWORD'],
  ['a font weight as a list', { $type: 'fontWeight', $value: [400] }, 'INVALID_FONT_WEIGHT_VALUE'],
  ['a number as a string', { $type: 'number', $value: '1.5' }, 'INVALID_NUMBER_VALUE'],
  ['a typography size as a string', { $type: 'typography', $value: { fontSize: '16px' } }, 'INVALID_TYPOGRAPHY_FONTSIZE'],
  ['a typography letter spacing as a number', { $type: 'typography', $value: { letterSpacing: 0.02 } }, 'INVALID_TYPOGRAPHY_LETTERSPACING'],
  ['a typography line height as a string', { $type: 'typography', $value: { lineHeight: '24px' } }, 'INVALID_TYPOGRAPHY_LINEHEIGHT'],
  ['a shadow layer with no blur', { $type: 'shadow', $value: [{ color: srgb(0, 0, 0), offsetX: px(0), offsetY: px(2) }] }, 'MISSING_SHADOW_PROPERTY'],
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
  if (caught === BAD.length && !good.length) pass('[PROOF]', `${caught} authored bad trees each raise their own code; the good tree raises nothing`);
}

// ---- [HELD] ------------------------------------------------------------------------------------
const isAlias = (v) => typeof v === 'string' && /^\{[^{}]+\}$/.test(v);
/**
 * Findings on today's output that wait on the owner. `kinds` are file kinds from `kindOf`; `form` is the written form
 * the pin covers, so another wrong value of the same type isn't covered by it. Every pin must match in every brand.
 */
const HELD = [
  {
    id: 'one-family-string', kinds: ['canonical', 'base'], code: 'INVALID_FONT_FAMILY_VALUE',
    path: /^[^.]+\.core\.font\.typeface\.[^.]+$/,
    form: (t) => typeof t.$value === 'string' && /^[^,{}]*\S[^,{}]*$/.test(t.$value),
    why: 'one family name as a string. Format §8.3 allows it; the copied validator takes only a list',
  },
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
/** The files this gate promises to read, by brand. Every brand has the seven in EVERY_BRAND. */
const EVERY_BRAND = ['', '.base', '.web.base', '.reduced-motion.media', '.dark.overlay', '.hc-dark.overlay', '.hc-light.overlay'];
const PROMISED = {
  aurora: EVERY_BRAND,
  harbor: EVERY_BRAND,
  prism3: [...EVERY_BRAND, '.brand-b-dark.overlay', '.brand-b-light.overlay'],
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
console.log('\n  Held for the owner (#636), not passed:');
for (const h of HELD) console.log(`    ${h.id}: ${[...heldCount.get(h.id).values()].reduce((a, b) => a + b, 0)} tokens in the ${h.kinds.join(' and ')} files. ${h.why}.`);
console.log(`\n  Not checked for shape, in the conforming files: ${Object.entries(unread).map(([t, n]) => `${n} ${t}`).join(', ')}. The validator recognizes these types and doesn't read their values.`);

if (failures.length) {
  console.error(`\n✗ DTCG shape gate: ${failures.length} failure${failures.length === 1 ? '' : 's'}`);
  for (const f of failures.slice(0, 40)) console.error(`  ${f}`);
  if (failures.length > 40) console.error(`  … and ${failures.length - 40} more`);
  process.exit(1);
}
console.log('\n✓ DTCG shape gate clean.');
