/**
 * Prism3 engine — DTCG emit.
 *
 * Emits a W3C Design Tokens tree per theme, in that theme's dialect:
 *  - Ref Legacy regression  -> refds.* / rgb()  (byte-comparable to the real Ref Legacy tokens)
 *  - Prism product  -> prism.* / hex    (DTCG-aligned, Style-Dictionary-ingestible)
 *
 * Every $type in the CANONICAL tree is a standard DTCG type EXCEPT `spring` and
 * `linearEasing` (3 tokens each) — intentional custom types, since DTCG has no
 * spring type yet and no type for a CSS `linear()` curve (#3510). That
 * tree is extension-based and ours, so a type of ours belongs in it. The
 * conforming projection beside it (`buildOverlaySet`) omits both instead: it
 * exists to make a conformance promise, and a type no consumer can resolve makes
 * the promise false while producing `[object Object]` in the same stroke (#642).
 *
 * Two axes: colour (primitive ramps + per-mode semantic aliases) and dimension
 * (a primitive grid + space/radius semantics that alias into it). Each primitive
 * leaf carries engine provenance under $extensions.prism3. The run validates
 * every alias resolves and every mode contrast contract holds. Run:
 *   npx tsx packages/engine/emit-dtcg.ts
 */
import { writeFileSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { contrast, formatRatio } from './color';
import { Theme, brandTheme, BrandInput } from './theme';
import { refLegacyTheme } from './ref-legacy-fixture';
import { resolveAllModes, ModeResult } from './modes';
import { buildOverlaySet, buildWebBase, buildCssOnly, mediaOverlayFiles, phoneReducedFile, brandFiles, scriptWebFiles, isScriptFile } from './emit-dtcg-overlay';
import { buildAiMetadata } from './ai-metadata';
import { parseDesignMd } from './design-md';
import { nearest } from './nearest';
import { overrideNameErrors } from './override-names';
import { buildTree, Stats } from './tree';
import { isEntry } from './entry-point';
import { iconSuccessor } from './icon-set';
import { typedDistanceRefusal } from './motion-patterns';
export { buildTree };

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(here, 'out');
// (outDir is created lazily by emitTheme; no side effect on import.)


// ---------------------------------------------------------------------------
// Reusable emit + validation core — shared by this regression runner AND the
// file-driven CLI (engine/cli.ts). No token logic lives here: buildTree (above)
// is the generator; these persist its output and check the input contract, so
// the CLI is a thin new entry point over the same core, not a second pipeline.

// #4214 (owner decision, 2026-11-20): a brand id that names no file Windows can write is refused WHERE A FILE IS
// WRITTEN, not by the published input schema, which stays as it is. Windows refuses the characters `< > : " | ? *` and
// the control characters in any file name, and reserves the device names CON, PRN, AUX, NUL, COM0–9 and LPT0–9 (with
// the superscript digits ¹ ² ³) as the part before the first dot, whatever the extension and the case. Every platform
// refuses them, so a brand that writes on one machine writes on all of them. Returns why, or undefined. DRAFT wording.
const WINDOWS_RESERVED = /^(CON|PRN|AUX|NUL|COM[0-9¹²³]|LPT[0-9¹²³])$/i;
export const windowsInvalidName = (name: string): string | undefined => {
  const bad = [...name].find((c) => '<>:"|?*'.includes(c) || c.charCodeAt(0) < 32);
  if (bad !== undefined)
    return `'${name}' is not a file name Windows can write: it contains ${JSON.stringify(bad)}. Use a brand id without < > : " | ? * or a control character`;
  const stem = name.split('.')[0].replace(/ +$/, '');
  if (WINDOWS_RESERVED.test(stem))
    return `'${name}' is not a file name Windows can write: '${stem}' is a reserved device name. Use a brand id that isn't CON, PRN, AUX, NUL, COM0–9 or LPT0–9`;
  return undefined;
};

/** The one write guard for a brand's files (#3875, #4214): the path `name` takes inside `dir`, or a thrown error that
 *  names why it can't be written, raised before the caller writes anything. `brandTheme` refuses an id with a path
 *  separator; this is the backstop for one that reached a write another way, and the only place a Windows-invalid id
 *  is refused. `emitTheme` and every other write `cli.ts` makes go through it. */
export const fileInDir = (dir: string, name: string): string => {
  const at = resolve(dir, name);
  if (dirname(at) !== resolve(dir)) throw new Error(`'${name}' would be written outside ${resolve(dir)}, so nothing was written.`);
  const windows = windowsInvalidName(name);
  if (windows) throw new Error(`${windows}; nothing was written.`);
  return at;
};

// Persist a theme's DTCG tree + AI-metadata sidecar to `outDir`; return the built
// tree/modes/stats so the caller can print a summary and gate on the contracts.
export const emitTheme = (theme: Theme, outDir: string, opts: { build?: string } = {}): { tree: any; modes: ModeResult[]; stats: Stats } => {
  // #3875: every file lands directly in `outDir`, through `fileInDir`, checked before anything is written.
  const dir = resolve(outDir);
  const fileIn = (name: string): string => fileInDir(dir, name);
  const files = { tokens: fileIn(`${theme.id}.tokens.json`), ai: fileIn(`${theme.id}.ai.json`), base: fileIn(`${theme.id}.base.tokens.json`) };
  mkdirSync(outDir, { recursive: true });
  const built = buildTree(theme);
  // #3698 R1: a live build (the CLI on a brief) stamps its build identity beside the engine version, before anything
  // below reads the tree. The committed corpus passes none, so its stamps stay the fold's (`build-identity.ts`).
  if (opts.build && opts.build !== built.tree.$extensions.generator.version) built.tree.$extensions.generator.build = opts.build;
  writeFileSync(files.tokens, JSON.stringify(built.tree, null, 2) + '\n');
  // AI-readable metadata sidecar (agent surface for the semantic layer).
  writeFileSync(files.ai, JSON.stringify(buildAiMetadata(theme, built.tree), null, 2) + '\n');
  // The CONFORMING projection (#609), and since #2552 the CONSUMER set itself: base + overlay, composed by the
  // consumer's own multi-source merge, with no `$extensions` anywhere — a token carries `$value`, `$type` and
  // `$description`. The tree above stays the source of truth and keeps every extension (its other modes live
  // there); see `emit-dtcg-overlay.ts` for why overlays and not full per-mode trees, and why the strip is safe here.
  const projected = buildOverlaySet(built.tree);
  writeFileSync(files.base, JSON.stringify(projected.base, null, 2) + '\n');
  for (const { mode, tree } of projected.overlays) {
    writeFileSync(fileIn(`${theme.id}.${mode}.overlay.tokens.json`), JSON.stringify(tree, null, 2) + '\n');
  }
  // #4146 (owner decisions A): the reduced-motion overlay, applied by a media query rather than a theme, so its suffix
  // is `.media.` and no theme-mode reader picks it up. Each duration and preset duration re-pointed at its reduced twin.
  // #4152: each fluid type style at its phone size, also applied by a media query. A mode has its own file only while its
  // phone values differ from the base's, so one an earlier run left in this folder is cleared.
  const media = mediaOverlayFiles(built.tree, projected.base, theme.id);
  for (const { mode } of projected.overlays) {
    const name = `${theme.id}.mobile.${mode}.media.tokens.json`;
    if (!media.some((f) => f.name === name)) rmSync(fileIn(name), { force: true });
  }
  if (!media.some((f) => f.name === phoneReducedFile(theme.id))) rmSync(fileIn(phoneReducedFile(theme.id)), { force: true });   // #1756, the same
  // #5510: the CSS build's twins of these files for a brand with `scripts`, and any script file an earlier run left here.
  const scripts = scriptWebFiles(built.tree, theme.id), written = new Set([...media, ...scripts].map((f) => f.name));
  for (const name of readdirSync(dir)) if (isScriptFile(name, theme.id) && !written.has(name)) rmSync(fileIn(name), { force: true });
  for (const f of scripts) writeFileSync(fileIn(f.name), JSON.stringify(f.tree, null, 2) + '\n');
  for (const f of media) writeFileSync(fileIn(f.name), JSON.stringify(f.tree, null, 2) + '\n');
  // #4155 (owner decision B): the WEB flavor of the base, which only the web build reads. Each typeface carries its
  // fallback stack as the DTCG array; the base above stays single-family for every other platform.
  writeFileSync(fileIn(`${theme.id}.web.base.tokens.json`), JSON.stringify(buildWebBase(built.tree), null, 2) + '\n');
  // The CSS-only source (#3510): custom-typed leaves whose value is already CSS (the springs' `linear()` curves),
  // which the conforming projection omits. Only the shippable token CSS build reads it; see `buildCssOnly`.
  writeFileSync(fileIn(`${theme.id}.css-only.json`), JSON.stringify(buildCssOnly(built.tree), null, 2) + '\n');
  // #4472: what the CSS build needs to write `data-brand` rules, only in a file with an added brand. One left from when
  // this folder's brand had one is cleared, or the build would go on writing rules for it.
  const brands = brandFiles(built.tree, theme.id);
  if (!brands.length) for (const name of [`${theme.id}.brands.json`, `${theme.id}.brand-scope.json`]) rmSync(fileIn(name), { force: true });
  for (const f of brands) writeFileSync(fileIn(f.name), JSON.stringify(f.tree, null, 2) + '\n');
  return built;
};

// Dependency-free validator for the JSON-Schema subset the BrandInput contract
// uses (schema/theme-schema.json) — guards the documented contract against drift
// from the actual white-label input, and gates every CLI run.
// Types the hand-rolled validator understands. A schema `type` outside this set means the
// schema author reached for a construct the validator can't enforce — fail LOUD rather than
// silently vouch for it (CR-04's root cause: a `{"type":"boolean"}` with no boolean branch
// fell through and "matched" anything, incl. inside oneOf → `gradients: "banana"` passed).
const KNOWN_TYPES = new Set(['object', 'array', 'number', 'integer', 'string', 'boolean', 'null']);
/** Every schema keyword `validate` enforces, then the ones that only describe (#4095). A keyword outside this set throws,
 *  as an unknown `type` does: `allOf` was skipped in silence, so `surfaces.light.base: "banana"` validated clean. */
const KNOWN_KEYWORDS = new Set(['$ref', 'oneOf', 'anyOf', 'allOf', 'not', 'enum', 'const', 'type', 'properties', 'required', 'additionalProperties',
  'propertyNames', 'items', 'minItems', 'maxItems', 'minimum', 'exclusiveMinimum', 'maximum', 'pattern', 'minLength',
  '$schema', '$id', '$defs', 'title', 'description', 'default', 'deprecated']);
// #4133, #4200 A (owner decisions 2026-11-19): every message says what failed and what the field takes, in the
// voice standard's §3 pattern, "X is …; it takes …, such as …". These feed the CLI, validate_brand, theme_brand,
// score_consumption and export_theme at once. DRAFT wording, for the owner's voice pass.
/** #4200 A: what a schema `pattern` that has no `title` takes, in words, with an example the pattern accepts, keyed by
 *  the pattern's source. A `title` still wins. Held here rather than as 27 `title`s in `theme-schema.json` because
 *  `tools/list` carries the schema's keywords to every agent on every connect, and these are read only on a refusal.
 *  Before this the message quoted the regex (`it takes a string matching /^[a-z][a-z0-9-]*\.[0-9]+$/`), which names
 *  no next step. `test.ts` (#4200) walks the schema file and fails by path on a pattern this table misses, and on an
 *  example its own pattern refuses. The owner approved every phrase on 2026-12-13. */
export const PATTERN_TAKES: Readonly<Record<string, string>> = {
  '\\S': 'a name that isn\'t blank, such as "Inter"',
  '^[a-z][a-z0-9-]*$': 'a lowercase slug of letters, digits and hyphens, starting with a letter, such as "accent"',
  '^[a-z0-9][a-z0-9-]*$': 'a lowercase name of letters, digits and hyphens, such as "high-contrast"',
  '^[a-z][a-z0-9-]*\\.[0-9]+$': 'a palette color: a ramp and a step joined by a dot, such as "neutral.050"',
  '^(white|black|[a-z][a-z0-9-]*\\.[0-9]+)$': 'white, black or a palette color, such as "neutral.050"',
  '^[a-z][a-z0-9-]*(\\.[a-z0-9-]+)+$': 'a semantic role path, such as "foreground.primary"',
  '^(duration|spring-duration)\\.[a-z0-9-]+$': 'a duration or a spring duration, such as "duration.fast" or "spring-duration.snappy"',
  '^(easing-role|easing|spring)\\.[a-z0-9-]+$': 'an easing role, an easing or a spring, such as "easing-role.enter", "easing.standard" or "spring.snappy"',
  '^duration\\.[a-z0-9-]+$': 'a duration step, such as "duration.fast"',
  '^(easing-role|easing)\\.[a-z0-9-]+$': 'an easing role or an easing, such as "easing-role.enter" or "easing.standard"',
  '^delay\\.[a-z0-9-]+$': 'a motion delay, such as "delay.show"',
  '^preset\\.[a-z0-9-]+(\\.exit)?$': 'a motion preset, such as "preset.fade" or "preset.fade.exit"',
  '^(distance\\.[a-z0-9-]+|space\\.[0-9]+)$': 'a motion distance or a space step, such as "distance.nudge" or "space.200"',
  '^[a-z][a-z0-9-]*(/[a-z][a-z0-9-]*)*$': 'a pattern name: lowercase slugs joined by slashes, such as "dialog/enter"',
  '^\\s*[Mm][MmZzLlHhVvCcSsQqTtAa0-9eE.,\\s+-]*$': 'SVG path data that opens with a move command, such as "M4 12h16"',
};
/** #5330: what one FIELD takes, keyed by its path in `theme-schema.json` (the dotted path `test.ts` walks), for a field
 *  whose pattern another field shares and whose example would not fit it. It wins over `PATTERN_TAKES`. A pattern with
 *  no row in `PATTERN_TAKES` is held here by every field that has it, so `test.ts` fails by path on a field with neither.
 */
export const FIELD_TAKES: Readonly<Record<string, string>> = {
  'properties.modePalettes.additionalProperties.propertyNames': 'a palette: primary or a brand color\'s name, such as "primary"',
  'properties.modePalettes.additionalProperties.additionalProperties': 'a brand color\'s name, a lowercase slug, such as "teal"',
  'properties.modeLevers.additionalProperties.properties.easings.additionalProperties': 'a curve name: one of the six or a brand curve, such as "calm"',
  'properties.motionPersonality.properties.easingRoles.additionalProperties': 'a curve name: one of the six or a brand curve, such as "standard"',
  'properties.motionPersonality.properties.curves.propertyNames': 'a name for a new curve, not one of the six, such as "brisk"',
  'properties.customModes.items.properties.brand': 'a brand name: lowercase words joined by single hyphens, such as "summer-line"',
  'properties.icons.properties.map.additionalProperties': 'an icon name: lowercase words joined by single hyphens, such as "arrow-right"',
  'properties.icons.properties.glyphs.propertyNames': 'an icon name: lowercase words joined by single hyphens, such as "arrow-right"',
};
/** What a string branch with a `pattern` takes: its `title`, else its field's `FIELD_TAKES` row (by schema path `sp`),
 *  else `PATTERN_TAKES`, else the regex as a last resort. */
const patternTakes = (s: any, sp = ''): string => s.title ?? FIELD_TAKES[sp] ?? PATTERN_TAKES[s.pattern] ?? `a string matching /${s.pattern}/`;
/** A schema path one step down: `properties.a` then `.items`. */
const down = (sp: string, k: string): string => (sp ? `${sp}.${k}` : k);
/** How a value reads in a message: `missing`, `null`, `an array`, `an object`, or the value itself. */
const shapeOf = (v: unknown): string =>
  v === undefined ? 'missing' : v === null ? 'null' : Array.isArray(v) ? 'an array' : typeof v === 'object' ? 'an object'
    : typeof v === 'string' ? JSON.stringify(v) : String(v);
const deref = (schema: any, defs: any): any => (schema?.$ref ? deref(defs[schema.$ref.split('/').pop()!], defs) : schema);
const orList = (xs: string[]): string => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}`);
const andList = (xs: string[]): string => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
/** What a schema branch takes, in words: its `title` when it has one, else its enum, else its type. */
const takes = (schema: any, defs: any, sp = ''): string => {
  const s = deref(schema, defs);
  if (s.title) return s.title;
  if (s.enum) return `one of ${orList(s.enum.map((x: unknown) => String(x)))}`;
  if (s.const !== undefined) return JSON.stringify(s.const);
  if (s.oneOf) return orList(s.oneOf.map((b: any, i: number) => takes(b, defs, `${sp}.oneOf[${i}]`)));
  if (s.type === 'object') return s.required?.length ? `an object with ${andList(s.required)}` : 'an object';
  if (s.type === 'array') return 'a list';
  if (s.type === 'number' || s.type === 'integer') {
    const kind = s.type === 'integer' ? 'a whole number' : 'a number';
    if (s.exclusiveMinimum !== undefined) return `${kind} above ${s.exclusiveMinimum}${s.maximum !== undefined ? ` and at most ${s.maximum}` : ''}`;
    if (s.minimum !== undefined && s.maximum !== undefined) return `${kind} from ${s.minimum} to ${s.maximum}`;
    if (s.minimum !== undefined) return `${kind} of at least ${s.minimum}`;
    if (s.maximum !== undefined) return `${kind} of at most ${s.maximum}`;
    return kind;
  }
  if (s.type === 'string') return s.pattern ? patternTakes(s, sp) : s.minLength ? 'a string that isn\'t empty' : 'a string';
  if (s.type === 'boolean') return 'true or false';
  if (s.type === 'null') return 'null';
  return 'a value this schema describes';
};
/** Does a value have the branch's top-level JSON type? Used to pick the one branch of a oneOf a value was MEANT for. */
const typeFits = (data: unknown, schema: any, defs: any): boolean => {
  const s = deref(schema, defs);
  if (s.oneOf) return s.oneOf.some((b: any) => typeFits(data, b, defs));
  const t = s.type;
  if (t === undefined) return true;
  if (t === 'object') return typeof data === 'object' && data !== null && !Array.isArray(data);
  if (t === 'array') return Array.isArray(data);
  if (t === 'number' || t === 'integer') return typeof data === 'number';
  if (t === 'null') return data === null;
  return typeof data === t;
};
// `sp` is the schema path of `schema` in `theme-schema.json` (#5330), so a field can say what it alone takes.
const validate = (data: any, schema: any, defs: any, path = '', sp = ''): string[] => {
  for (const k of Object.keys(schema)) if (!KNOWN_KEYWORDS.has(k))
    throw new Error(`the brand input schema uses the keyword "${k}" at ${path || 'the brand input'}, which the validator doesn't check yet. Teach emit-dtcg.ts's validator the keyword before the schema uses it.`);
  if (schema.$ref) return validate(data, defs[schema.$ref.split('/').pop()!], defs, path, `$defs.${schema.$ref.split('/').pop()}`);
  const at = path || 'the brand input';
  // #6777: a typed distance is told the nearest step, in the engine's words, not the field's fixed example.
  const typed = sp.endsWith('.properties.distance') ? typedDistanceRefusal(data) : null;
  if (typed) return [`${at}: ${typed}`];
  if (schema.oneOf) {
    if (schema.oneOf.some((s: any, i: number) => validate(data, s, defs, path, `${sp}.oneOf[${i}]`).length === 0)) return [];
    // An object or list that has the type of exactly one branch: report THAT branch's errors (`primary.l is 2; …`), not
    // a bare "matches none". A scalar lists every branch instead: `"blue"` may be a misspelled stop or a misspelled
    // hex, so naming only the string branch would hide the other form the field takes.
    const fitting = schema.oneOf.map((s: any, i: number) => ({ s, i })).filter(({ s }: { s: any }) => typeFits(data, s, defs));
    if (fitting.length === 1 && typeof data === 'object' && data !== null) return validate(data, fitting[0].s, defs, path, `${sp}.oneOf[${fitting[0].i}]`);
    const stops = schema.oneOf.flatMap((b: any) => deref(b, defs).enum ?? []).filter((x: unknown) => typeof x === 'string');
    const near = typeof data === 'string' ? nearest(data, stops) : undefined;
    return [`${at} is ${shapeOf(data)}; it takes ${takes(schema, defs, sp)}${near ? `. Did you mean ${JSON.stringify(near)}?` : ''}`];
  }
  const e: string[] = [];
  // `anyOf` (#5325): at least one branch must pass. `theme-schema.json` uses it for `outlineHoverFill.<mode>` (`hover`
  // or `sets`). A branch with no `type` still enforces its `required`, which only the object arm below reads.
  if (schema.anyOf) {
    const passes = (b: any, i: number): boolean =>
      (b.required ?? []).every((k: string) => typeof data === 'object' && data !== null && k in data)
      && validate(data, b, defs, path, `${sp}.anyOf[${i}]`).length === 0;
    if (!schema.anyOf.some(passes)) {
      const wants = schema.anyOf.map((b: any) => b.required?.length ? andList(b.required.map((k: string) => `'${k}'`)) : takes(b, defs));
      e.push(`${at} needs one of: ${wants.join(' or ')}; add one of them`);
    }
  }
  // `allOf` (#4095): every branch must pass. `theme-schema.json` gives each `surfaces.<mode>` tier its shape through one.
  if (schema.allOf) schema.allOf.forEach((b: any, i: number) => e.push(...validate(data, b, defs, path, `${sp}.allOf[${i}]`)));
  // `not` (#4095): the branch must fail. The schema uses it to keep a new curve's name off the six the engine ships.
  if (schema.not && validate(data, schema.not, defs, path, `${sp}.not`).length === 0) e.push(`${at} is ${shapeOf(data)}; it takes ${takes(schema, defs, sp)}`);
  // Value constraints — type-INDEPENDENT. `enum` was previously only checked under
  // type:string, so a numeric enum (titleFloor: [16,18]) went unenforced (CR-04).
  if (schema.enum && !schema.enum.includes(data)) {
    const near = typeof data === 'string' ? nearest(data, schema.enum.filter((x: unknown) => typeof x === 'string')) : undefined;
    e.push(`${at} is ${shapeOf(data)}; it takes ${takes({ enum: schema.enum }, defs)}${near ? `. Did you mean ${JSON.stringify(near)}?` : ''}`);
  }
  if (schema.const !== undefined && data !== schema.const) e.push(`${at} is ${shapeOf(data)}; it takes ${JSON.stringify(schema.const)}`);
  const t = schema.type;
  if (t !== undefined && !KNOWN_TYPES.has(t))
    throw new Error(`the brand input schema uses type "${t}" at ${at}, which the validator doesn't check yet. Teach emit-dtcg.ts's validator the type before the schema uses it.`);
  if (t === 'object') {
    if (typeof data !== 'object' || data === null || Array.isArray(data)) return [`${at} is ${shapeOf(data)}; it takes ${takes(schema, defs)}`];
    const props = schema.properties ?? {};
    for (const req of schema.required ?? []) if (!(req in data)) {
      const sub = props[req];
      e.push(`${path ? `${path}.${req}` : req} is missing; ${path ? path : 'the brand input'} requires it${sub ? `, and it takes ${takes(sub, defs, down(down(sp, 'properties'), req))}` : ''}`);
    }
    // `additionalProperties` has TWO forms and only the first was implemented (#391):
    //   false   → the unknown-key guard below
    //   {schema}→ a sub-schema applied to every value `properties` does not cover, which is how you
    //             type a map with open keys. `modeLevers` is exactly that shape, so its ENTIRE subtree
    //             — radius range, density enum, typeSizes floors — was walked into and dropped on the
    //             floor. Seven nodes across the contract. `brandTheme()` still threw at resolve time,
    //             so the engine was never at risk; what was unenforced is the PUBLISHED contract, which
    //             is what design.md authors and the plugin/web hosts read first. The #281 shape one
    //             level up: a gate reporting clean because it never looked.
    const ap = schema.additionalProperties;
    const apSchema = ap && typeof ap === 'object' && !Array.isArray(ap) ? ap : undefined;
    if (ap === false) for (const k of Object.keys(data)) if (!(k in props)) {
      const near = nearest(k, Object.keys(props));
      e.push(`${path ? `${path}.${k}` : k} is not a field of ${path || 'the brand input'}; ${near ? `did you mean ${near}?` : `it takes ${orList(Object.keys(props).slice(0, 12))}${Object.keys(props).length > 12 ? ', and more: list_levers or schema/theme-schema.json lists every field' : ''}`}`);
    }
    // `true` and absent stay permissive — only the object form carries a sub-schema to apply.
    // `propertyNames` (#3076): every key validated as a string against the sub-schema, so an open-keyed map can name its
    // keys' shape (`icons.glyphs`) rather than leave it to the engine's refusal alone.
    if (schema.propertyNames) for (const k of Object.keys(data)) e.push(...validate(k, { type: 'string', ...schema.propertyNames }, defs, `${path ? path + '.' : ''}${k} (key)`, down(sp, 'propertyNames')));
    for (const [k, v] of Object.entries(data)) {
      const sub = props[k] ?? apSchema;
      if (sub) e.push(...validate(v, sub, defs, path ? `${path}.${k}` : k, props[k] ? down(down(sp, 'properties'), k) : down(sp, 'additionalProperties')));
    }
  } else if (t === 'array') {
    if (!Array.isArray(data)) return [`${at} is ${shapeOf(data)}; it takes a list`];
    if (schema.minItems !== undefined && data.length < schema.minItems) e.push(`${at} has ${data.length} item(s); it takes at least ${schema.minItems}`);
    if (schema.maxItems !== undefined && data.length > schema.maxItems) e.push(`${at} has ${data.length} item(s); it takes at most ${schema.maxItems}`);
    if (schema.items) data.forEach((it, i) => e.push(...validate(it, schema.items, defs, `${path}[${i}]`, down(sp, 'items'))));
  } else if (t === 'number' || t === 'integer') {
    // Reject NaN / ±Infinity: they pass `typeof === 'number'` and make every min/max comparison
    // false, so an unchecked `Number('soft')` → NaN would validate as a legal number (M-14).
    const bad = typeof data !== 'number' || !Number.isFinite(data)
      || (t === 'integer' && !Number.isInteger(data))
      || (schema.minimum !== undefined && data < schema.minimum) || (schema.maximum !== undefined && data > schema.maximum)
      || (schema.exclusiveMinimum !== undefined && data <= schema.exclusiveMinimum);
    if (bad) e.push(`${at} is ${shapeOf(data)}; it takes ${takes(schema, defs, sp)}`);
  } else if (t === 'string') {
    if (typeof data !== 'string' || (schema.minLength !== undefined && data.length < schema.minLength)) e.push(`${at} is ${shapeOf(data)}; it takes ${takes(schema, defs, sp)}`);
    else if (schema.pattern && !new RegExp(schema.pattern).test(data))
      // #5131: `FPO-default-icon` is the one removed icon name outside the icon-name shape, so it is refused here, before
      // `icon-map.ts` can name its successor. DRAFT wording.
      e.push(`${at} is ${shapeOf(data)}; it takes ${patternTakes(schema, sp)}${sp.startsWith('properties.icons.') && iconSuccessor(data) ? `. That icon is now '${iconSuccessor(data)}'` : ''}`);
  } else if (t === 'boolean') {
    if (typeof data !== 'boolean') e.push(`${at} is ${shapeOf(data)}; it takes true or false`);
  } else if (t === 'null') {
    // Used as an explicit OPT-OUT branch inside a oneOf (e.g. `families.mono: null` = no mono
    // face). Distinct from an omitted key, which keeps the default.
    if (data !== null) e.push(`${at} is ${shapeOf(data)}; it takes null`);
  }
  return e;
};
/** One row of `modes-report.md`'s contract table. The contrast cell prints through `formatRatio`, FLOORED, so a pair
 *  measuring 4.496 against a 4.5 floor reads `4.49` beside its ❌, never `4.50` (#3759, the #3697 L3 rule). */
export const contractReportRow = (roleKey: string, r: { path: string; ratio: number; min: number }, namespace: string): string => {
  const checked = r.min > 0, pass = !checked || r.ratio >= r.min;
  return `| ${roleKey} | ${r.path.replace(namespace + '.', '')} | ${checked ? formatRatio(r.ratio, { bare: true }) : '—'} | ${checked ? r.min : '—'} | ${checked ? (pass ? '✅' : '❌') : '·'} |`;
};
const brandSchema = JSON.parse(readFileSync(resolve(here, './schema/theme-schema.json'), 'utf8'));
/** Validate a parsed BrandInput against the canonical theme-schema.json contract. */
export const validateBrandInput = (input: unknown): string[] => {
  const errors = validate(input, brandSchema, brandSchema.$defs ?? {});
  // Which colors a brand has depends on its settings, so the names under `overrides` are held here, not by the schema (#6376).
  return errors.length ? errors : overrideNameErrors(input as BrandInput);
};
/** One schema node's refusals for `data`, read against the brand schema's `$defs`: how `test.ts` reaches a nested
 *  `pattern` without building a whole brand around it (#4200). */
export const validateSchemaNode = (data: unknown, schema: unknown, path = 'the value', schemaPath = ''): string[] => validate(data, schema, brandSchema.$defs ?? {}, path, schemaPath);
/** #4200 C: the header over a schema failure, shared by the CLI and every brand-taking MCP tool, so one phrase names
 *  the kind across both surfaces. The lines under it each say what the field takes. DRAFT, for the owner's voice pass. */
export const FAILS_SCHEMA = 'the brand input fails the schema';
/** Read + compile a committed example brand's design.md into a BrandInput (I/O shell). */
export const readExampleBrand = (relPath: string): BrandInput =>
  parseDesignMd(readFileSync(resolve(here, relPath), 'utf8')).input;

// ---------------------------------------------------------------------------
// Regression runner — runs ONLY when this module is executed directly, so
// importing it for its exports (cli.ts) has no side effects. Emits the Ref Legacy
// regression theme plus the three committed example brands — Prism3 (the canonical
// default theme, #1296), Aurora and Harbor — each compiled FROM its design.md
// (examples/*.design.md). Those files are the
// single source of truth: out/*.tokens.json is faithful to the CLI path by
// construction, and test.ts confirms it byte-for-byte.
const isMain = isEntry(import.meta.url);
if (isMain) {
  const prism3Input = readExampleBrand('./examples/prism3.design.md');
  const auroraInput = readExampleBrand('./examples/aurora.design.md');
  const harborInput = readExampleBrand('./examples/harbor.design.md');
  const themes: Theme[] = [refLegacyTheme(), brandTheme(prism3Input), brandTheme(auroraInput), brandTheme(harborInput)];
  const md: string[] = ['# Prism3 modes & scales — generated mappings, contrast contracts, dimension axis', ''];
  let ok = true;

  for (const theme of themes) {
    const { tree, modes, stats } = emitTheme(theme, outDir);
    const outPath = resolve(outDir, `${theme.id}.tokens.json`);

    console.log(`\n[${theme.id}] ${theme.root}.* / ${theme.colorFormat}`);
    for (const n of theme.notes) console.log(`   · ${n}`);
    console.log(`  colour: ${stats.colorLeaves} leaves, palettes ${theme.palettes.map((p) => p.palette).join(', ')} (danger ← ${theme.roleToPalette.danger})`);
    console.log(`  dimension: ${stats.dimLeaves} grid primitives, ${stats.spaceTokens} space + ${stats.radiusTokens} radius + ${stats.sizeSteps} component sizes`);
    console.log(`    space (${theme.dims.spaceBase}px rhythm): ${theme.dims.space.filter((s) => s.key !== '0').map((s) => `${s.key}=${s.px}`).join(' ')}`);
    console.log(`    radius (scale ${theme.dims.radiusScaleValue}): ${theme.dims.radius.map((r) => `${r.name}=${r.px}`).join(' ')}`);
    console.log(`    sizes (${theme.dims.density}): ${theme.dims.sizes.map((z) => `${z.name}=${z.height}h`).join(' ')}`);
    console.log(`  typography: ${stats.fontSizes} size primitives (${theme.typography.sizesPx[0]}–${theme.typography.sizesPx[theme.typography.sizesPx.length - 1]}px, rem), ${stats.fontWeights} weights + ${theme.typography.weightRoles.length} roles (${theme.typography.weightRoles.map((w) => `${w.role}=${w.value}`).join(' ')}), ${theme.typography.lineHeights.length} line-heights, ${theme.typography.letterSpacings.length} tracking`);
    console.log(`    families: ${theme.typography.families.map((f) => `${f.group}=${f.stack[0]}`).join(' ')}${theme.typography.families[0].variable ? ' [variable]' : ''} · scale '${theme.typography.typeScale}'`);
    {
      // one line per group: sizes (unique) × the weight set it ships (+link marker).
      const byGroup: Record<string, { sizes: Set<string>; weights: Set<string>; link: boolean }> = {};
      for (const c of theme.typography.composites) {
        const e = (byGroup[c.group] ??= { sizes: new Set(), weights: new Set(), link: false });
        e.sizes.add(c.variant ? `${c.variant}=${c.sizePx}` : String(c.sizePx));
        e.weights.add(c.weightRole); if (c.link) e.link = true;
      }
      console.log(`  type: ${stats.typeComposites} composites — ${Object.entries(byGroup).map(([g, e]) => `${g}[${[...e.sizes].join(' ')} · w:${[...e.weights].join('/')}${e.link ? ' +link' : ''}]`).join(' ')}`);
      const fl = theme.typography.composites.filter((c) => c.sizeMinPx !== c.sizePx);
      console.log(`  fluid: ${theme.typography.fluid ? `${fl.length} composites ${theme.typography.minViewport}–${theme.typography.maxViewport}px (e.g. ${fl.slice(0, 3).map((c) => `${c.path} ${c.sizeMinPx}→${c.sizePx}`).join(', ')})` : 'OFF (static)'}`);
    }
    console.log(`  shadow: ${theme.shadow.steps.length}-step ramp + inset, ${theme.shadow.steps[0].light.length}-layer, softness ${theme.shadow.softness}, tint(hue ${theme.shadow.tint.hue}, amount ${theme.shadow.tint.amount}) — mode-aware (black, 2.5x light's alpha in dark); elevation = foreground tier + shadow (no colour group)`);
    console.log(`  layout: ${theme.layout.breakpoints.length} breakpoints (${theme.layout.breakpoints.map((b) => `${b.name}=${b.px}`).join(' ')}); grid cols ${theme.layout.grid.map((g) => g.columns).join('/')}, gutter ${theme.layout.grid.map((g) => g.gutterPx).join('/')} + margin ${theme.layout.grid.map((g) => g.marginPx).join('/')} (spacing aliases); container max ${theme.layout.containerMax}/narrow ${theme.layout.containerNarrow}`);
    console.log(`  gradient: ${theme.gradient.gradients.length ? theme.gradient.gradients.map((g) => `${g.name}(${g.kind}${g.kind === 'linear' ? ` ${g.angle}°` : ''}, ${g.stops.length} stops, ${g.interpolation}, worst-on-white ${g.worstOnWhite}:1)`).join(' · ') : 'none (opt-in axis)'}`);
    console.log(`  aliases: ${stats.resolved}/${stats.aliases} resolve | mode contracts: ${stats.modePass}/${stats.modeChecks} pass`);
    console.log(`  [written] ${outPath}`);
    if (stats.broken.length) { ok = false; stats.broken.forEach((b) => console.log(`   ❌ ${b.reason}: ${b.path} -> {${b.ref}}${b.mode ? ` (${b.mode})` : ''}${b.chain ? ` — ${b.chain.join(' -> ')}` : ''}`)); }
    if (stats.modePass < stats.modeChecks) ok = false;

    md.push(`# Theme: ${theme.id} (${theme.root}.* / ${theme.colorFormat})`, '');
    for (const n of theme.notes) md.push(`- ${n}`);
    md.push('', `Palettes: ${theme.palettes.map((p) => p.palette).join(', ')}. Danger draws from \`${theme.roleToPalette.danger}\`.`, '');
    for (const mr of modes) {
      md.push(`## ${theme.id} — color mode: ${mr.mode}`, '', '| role | → step | contrast | floor | result |', '|---|---|---|---|---|');
      for (const [roleKey, r] of Object.entries(mr.roles)) md.push(contractReportRow(roleKey, r, theme.namespace));
      md.push('');
    }
    md.push(`## ${theme.id} — dimension axis`, '', `Grid (${stats.dimLeaves} primitives, px): ${theme.dims.grid.join(', ')}`, '');
    md.push(`Space — numbered multiplier, \`${theme.dims.spaceBase}px\` rhythm (reference tier, density-free):`, '', '| token | px | × base |', '|---|---|---|');
    for (const s of theme.dims.space) md.push(`| space.${s.key} | ${s.px} | ${s.mult}× |`);
    md.push('', `Radius — scale \`${theme.dims.radiusScaleValue}\`:`, '', '| token | px |', '|---|---|');
    for (const r of theme.dims.radius) md.push(`| radius.${r.name} | ${r.px}${r.pill ? ' (pill)' : ''} |`);
    md.push('', `Component sizes — t-shirt, density \`${theme.dims.density}\` (control heights; each component states its own padding and gaps as \`space.*\` steps, which density moves one step):`, '', '| size | height |', '|---|---|');
    for (const z of theme.dims.sizes) md.push(`| size.${z.name} | ${z.height}px |`);
    md.push('');
  }

  // BrandInput ↔ schema conformance — every example input (compiled from its
  // design.md) + the worked schema example.
  const exampleInput = JSON.parse(readFileSync(resolve(here, './schema/theme-schema.example.json'), 'utf8'));
  console.log('');
  for (const [label, input] of [['prism3 (from design.md)', prism3Input], ['aurora (from design.md)', auroraInput], ['harbor (from design.md)', harborInput], ['theme-schema.example.json', exampleInput]] as const) {
    const errs = validateBrandInput(input);
    if (errs.length) { ok = false; console.log(`[schema] ❌ ${label} violates theme-schema.json:`); errs.forEach((x) => console.log(`   ${x}`)); }
    else console.log(`[schema] ✓ ${label} conforms to the BrandInput contract`);
  }

  writeFileSync(resolve(here, 'modes-report.md'), md.join('\n') + '\n');
  console.log(`\n[written] ${resolve(here, 'modes-report.md')}`);
  if (!ok) process.exitCode = 1;
}
