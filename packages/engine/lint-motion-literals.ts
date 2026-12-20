/**
 * Prism3 engine — MOTION LITERALS GATE (#3413 P1).
 *
 *   npx tsx packages/engine/lint-motion-literals.ts
 *
 * The `prism3-motion` skill teaches one rule above the rest (R1): every timing is a `motion.*` token,
 * never a number, because the brand's tempo scales the duration ramp and a typed value is right for one
 * brand at most. A skill that breaks its own rule teaches the break, so this gate holds the skill to it.
 *
 * TWO HALVES, each with its own oracle:
 *
 *   1. LITERALS — the skill's text carries no duration, curve or spring constant. The oracle is the SHAPE
 *      of a literal, typed below: a number with `ms`/`s` (`.2s` too), a spelled-out count of seconds, `cubic-bezier(`,
 *      `steps(`, `linear(`, the CSS `ease-*` and `step-start`/`step-end` keywords, a four-number curve, a number after `damping` /
 *      `stiffness` / `mass` / `bounce` / `velocity`, and a `motion.duration-ms.*` primitive step (a number
 *      spelled as a path).
 *   2. RESOLUTION — every `motion.*` path the skill names resolves, as a token or a family, in EVERY
 *      brand's committed `out/<brand>.tokens.json`.
 *   3. REDUCED ORDER (#3491 Q88 A, #3493) — R3 says an exit is never longer than its entrance. Under
 *      reduced motion the twins are not ordered (a reduced `fast` can outlast a reduced `normal`), so a
 *      recipe's `**Reduced:**` form that names a reduced role per direction ("`…normal` entering and
 *      `…fast` leaving", or "both ways") is checked against the EMITTED milliseconds in every brand, with
 *      aliases followed to the primitive. The oracle is the emission, never the skill's wording: a role
 *      name that sounds shorter is not trusted to be shorter. A floor on direction pairs read keeps the
 *      half from passing a parse that stopped reaching the recipes.
 *   4. DEF AGREEMENT (#3490, #3543, owner decision A, 2026-11-18) — the skill's recipes are the decision, so
 *      each def a recipe governs says the same under reduced motion. `RECIPE_DEFS`, authored here, maps a recipe
 *      to its defs. A def's `motion.reduceMotion` names exactly the `motion.duration-reduced.*` roles the recipe's
 *      `**Reduced:**` form names; a code-only note that speaks of reduced motion names no other; and where the
 *      recipe keeps a fade, neither keeps no fade or deletes the motion ("instantly", "no transition"). The two
 *      sides are authored apart, the skill by its recipes and the defs by their owners; neither is read from the
 *      other, and the map is neither's. A recipe renamed or a def dropped from the map's targets fails as
 *      REPRESENTED. Its limit: it reads role names and a handful of deleting words, not the whole sentence, so a
 *      def that names the right role for the wrong track passes; and a row or a group, which describes its
 *      nested control's motion in passing, is not mapped.
 *      The same defs' `motion.enter` names a `motion.*` token unless it is only "none" (#4554): every recipe binds its
 *      entrance to one, so an entrance in prose alone ("Fades in.") is a def that dropped it. Its limit: it asks that a
 *      token is named, not that it is the recipe's (half 5 holds that the name exists). An exit is not required to name
 *      a token, because one legitimately runs "the same timing" back or leaves with its host; but every motion.* name a
 *      governed def's `motion.exit` does cite is one its recipe section binds, as a path or as "the `<name>` preset"
 *      (#4740: the banner's exit had drifted to a step and a role while its recipe binds `motion.preset.fade.exit`), or
 *      it fails as DEF EXIT OFF-RECIPE. And every `motion.delay.*` a recipe binds is named in each governed def's motion
 *      prose (#3486), or it fails as DEF DELAY UNNAMED. Their limit: the recipe's table is read as one bag of names, so
 *      an exit that cites the recipe's entrance token passes this arm, and so does any shorter form of a name the
 *      recipe binds: `motion.preset.fade` beside `motion.preset.fade.exit`, even a bare `motion.preset` (half 5 and the
 *      reviewer hold the job).
 *   4b. STILL (#4528, Q-M4 A) — a recipe that never animates governs its defs too: `STILL_DEFS`, authored here, maps the
 *      skill's Focus recipe to `focus-ring`. Each has all three `motion` fields, or fails as DEF MOTION MISSING, and names
 *      no motion.* token in them, or fails as DEF STILL ANIMATES.
 *   4c. NESTED (#3665) — a row whose motion is its nested control's names the control's patterns: `NESTED_MOTION`,
 *      authored here, maps `switch-row` to `switch-control`, and the two `motion.patterns` lists must match, or it fails
 *      as DEF NESTED PATTERNS. The default motion then reads under `enter` and only its substitute under `reduceMotion`.
 *   4d. DECIDED (#4769, owner decision A, 2026-12-04) — a def whose motion an owner decision binds outside the recipes:
 *      `DECIDED_DEFS`, authored here from the decision, maps `field-message` to the `fade/in` pattern, `tag` to
 *      `motion.preset.pop` entering and `motion.preset.fade.exit` and `motion.preset.expand` leaving, at popover/open's
 *      start scale, and `tag-group` to `motion.preset.move` for its reflow. #4955 (owner decision, 2026-12-05: state and
 *      crossfade, no scale) adds the tag's selection: its `motion.enter` names `motion.preset.state` (the `hover`
 *      pattern), and no sentence that names its check mark says it scales. A def's patterns that differ fail as DEF
 *      DECIDED PATTERNS, a decided name its field never cites as DEF DECIDED UNNAMED, and a percentage in its motion prose
 *      other than the named pattern's start scale (read from `MOTION_PATTERNS`, the engine's data), or none at all, as DEF
 *      DECIDED SCALE; a part the decision keeps unscaled, named in a sentence that says "scale", fails as DEF DECIDED
 *      UNSCALED. Its limit: it asks that each name is cited in its field, not what the sentence around it says; and
 *      the unscaled part is read by its name, so a sentence that scales it under another name passes.
 *   4e. RECIPES AGAINST R3 (#4939, owner decision A, 2026-12-05) — half 4 takes each recipe as the oracle for its defs,
 *      so a recipe that breaks R3 passes its own break on, and its def agrees with it: the Badge recipe left on
 *      `motion.duration.fast` with `motion.easing-role.exit` beside a `fade` entrance. So every recipe table with an exit
 *      column is read row by row: where a row's entrance names a preset that carries an exit half, its exit names no
 *      `motion.duration.*` step and no `motion.easing-role.*` role, or it fails as RECIPE EXIT OFF-PRESET, and it does
 *      bind that half, or it fails as RECIPE EXIT UNBOUND (an exit naming no token misses R3 too). A row that plays
 *      "on the <track>'s preset" (the Dialog's three panels, on the backdrop's) reads that track's row in the same
 *      table, its entrance for the preset owed and its exit for the half bound; a reference to no other row fails as
 *      RECIPE TRACK UNRESOLVED. And every
 *      `motion.preset.<name>.exit` a recipe's table binds is the one its `**Reduced:**` form leaves on, as
 *      `motion.preset.<name>.exit.duration-reduced`, or it fails as RECIPE REDUCED OFF-PRESET. Which presets carry an
 *      exit half is read from the emission (each brand's `.exit`), never from the skill. A floor on the rows read keeps
 *      a parse that stopped reaching the tables from passing (8 rows, 2026-12-05). Its limit: a row's exit is read
 *      against the same row's entrance, so an exit that names another track's preset by path passes.
 *   4f. RECIPE DELAYS (#4973, owner decision, 2026-12-05, on #4942) — half 4's delay check reads each recipe as the
 *      oracle for its defs, so a delay dropped from a recipe silently drops from what its defs owe. `RECIPE_DELAYS`,
 *      typed here from the owner decisions, lists the `motion.delay.*` names each recipe binds: the spinner's and
 *      Progress's `show` and `min-show`. Every recipe section binds exactly its typed list (none, when untyped): a typed
 *      name the section never cites fails as RECIPE DELAY UNBOUND, a cited name the list lacks as RECIPE DELAY UNTYPED,
 *      and a typed recipe the skill lacks as REPRESENTED. Its limit: it reads which delays a recipe names, not the job
 *      its sentence gives each one.
 *   5. DEF RESOLUTION (#4745, #4775) — every `motion.*` name a def cites in a field that SHIPS resolves. Half 2's
 *      resolver (`scanPaths`, the same oracle: each brand's committed `out/<brand>.tokens.json`) runs over every
 *      `SHIPPED_FIELDS` entry in every registered def (its prop descriptions, `docs.*`, `ai.*`, `accessibility.*`,
 *      `content.*`, the motion prose and the rest, typed by hand from the `components.ai.json` and `.md` emitters), and
 *      over each code-only note that names motion. A name is read as a path (`motion.delay.show`) or as its custom
 *      property (`var(--motion-duration-fast)`, the path with each dot a hyphen); a def field's own name
 *      (`motion.reduceMotion`, `motion.enter`) is not a token and is not read. A misspelled `motion.preset.fdae` fails as
 *      DEF UNRESOLVED PATH, naming the def, the field (`props[5].description`) and the name. The token set is read from
 *      the emission, never from the defs it checks. REPRESENTED: each def `RECIPE_DEFS` governs cites at least one name
 *      that resolves in every brand, each `SHIPPED_FIELDS` entry is read in at least one def, and a typed floor on names
 *      read keeps a PATH that rotted from passing on zero. COVERAGE: every string field the committed
 *      `components.ai.json` ships is in `SHIPPED_FIELDS` or in `NOT_PROSE` (names, ids and enums, each with its reason),
 *      so a field the emitter starts to ship, or one dropped from the list, fails by name. `notes.*` does not ship and is
 *      not read. Its limits: a name is checked for existence, not for its job (see below); the `.md`-only part captions
 *      are held by the typed list alone, since `components.ai.json` does not carry them.
 *   6. LOOP EXCEPTIONS (#4328, owner decision OD-S3 A on #4109) — R7 slows a functional loop under reduced motion, and
 *      names the loops that stop instead. `STOPPED_LOOPS`, typed here, lists those defs. Each one's `motion.reduceMotion`
 *      says its loop stops and names no slowed loop period (`motion.duration-reduced.spin` or `.sweep`), and R7 names it
 *      in a bullet that says it stops. Either side drifting fails as LOOP EXCEPTION, naming the def; a def gone from the
 *      registry, or an R7 the parse can't find, fails as REPRESENTED. Its limit: it reads a stop verb and the def's name,
 *      not the whole sentence.
 *
 * WHY THE LITERAL ORACLE IS A SHAPE AND NOT THE EMITTED VALUES (docs/34, sub-shape 2). The tempting
 * version reads the emitted durations and flags any number that equals one. That oracle is derived from
 * the subject's neighbour, and it passes an off-ramp `180ms`, the very value an agent invents. A shape
 * regex flags every duration, on the ramp or off it. So nothing in half 1 imports from `theme.ts` or reads
 * `out/**`: the duplication between this list and the engine's units is the gate.
 *
 * ALLOWANCES. A number that is not a motion timing (WCAG 2.2.2's "five seconds" is a threshold a reader
 * checks, not a duration to bind) is admitted in `ALLOWED` by its exact text and file, with the reason.
 * A false positive is fixed by an allowance, never by narrowing a pattern (the `NOT_EN_GB` rule). An
 * allowance no finding uses fails as stale, so the list cannot outlive its text.
 *
 * SCOPE. Every file under `skills/prism3-motion/` for halves 1-3. Half 1 also reads every registered def's
 * `motion.enter`, `motion.exit` and `motion.reduceMotion`, and each of its code-only notes that names motion (#4174,
 * owner decision (a), 2026-11-19): a def names the token, never its number, and the brand's generated sidecar
 * (`<brand>.ai.json`) prints each token's resolved value. A def's allowances are keyed `def:<id>`. Half 4 reads the
 * defs a recipe governs, and halves 4b and 4c the defs `STILL_DEFS` and `NESTED_MOTION` name.
 *
 * WHAT IT CANNOT SEE, stated so it is not trusted past it: a rule that names a real token for the wrong
 * job (`motion.preset.fade` on an exit). The names are checked; the judgment is the reviewer's.
 * Half 3 reads only a reduced role tagged with its direction; an untagged one is not ordered by it.
 *
 * Mutations, each failing by name (recorded in the PR): `200ms` in the skill → DURATION LITERAL;
 * `cubic-bezier(0.2, 0, 0, 1)` in a recipe → CURVE LITERAL; `motion.easing-role.enter` renamed in the
 * skill → UNRESOLVED PATH; `200ms` in a def's `motion.enter` → DURATION LITERAL naming `def:<id>`; the accordion's reduced form back to `…normal` opening and `…fast` closing →
 * REDUCED EXIT LONGER; the banner's `reduceMotion` back to "appears and goes instantly" → DEF REDUCED DELETES and
 * DEF REDUCED ROLES naming `banner`; the banner's `motion.enter` back to "Fades in." → DEF ENTER UNNAMED naming
 * `banner`; `tab-item` dropped from the registry's ids in `RECIPE_DEFS` → REPRESENTED; the banner's `motion.enter` token misspelled
 * `motion.preset.fdae` → DEF UNRESOLVED PATH naming `def:banner (motion.enter)`; every brand's path set emptied →
 * DEF UNRESOLVED PATH on each def citation and REPRESENTED naming each governed def; the tooltip's `delay` prop
 * description misspelled `motion.delay.shwo` → DEF UNRESOLVED PATH naming `def:tooltip (props[5].description)`; the
 * spinner's `var(--motion-duration-spin)` misspelled → DEF UNRESOLVED PATH naming the code-only note;
 * `props[].description` dropped from `SHIPPED_FIELDS` → COVERAGE naming it (#4775); the banner's `motion.exit` back to
 * `motion.duration.fast` with `motion.easing-role.exit` → DEF EXIT OFF-RECIPE naming `banner` (#4740); the progress's
 * `motion.delay.min-show` dropped from its exit → DEF DELAY UNNAMED naming `progress` (#3486); the focus ring's `motion`
 * field removed → DEF MOTION MISSING naming `focus-ring` (#4528); the switch row's motion back to `enter: 'none'` with
 * no patterns → DEF NESTED PATTERNS naming `switch-row` (#3665); R7's skeleton bullet saying the pulse
 * slows → LOOP EXCEPTION naming Skeleton; the skeleton's `reduceMotion` slowing its pulse on `motion.duration-reduced.sweep` →
 * LOOP EXCEPTION twice, naming `skeleton` (#4328); the tag's start scale back to 90% → DEF DECIDED SCALE naming `tag`; the field message's
 * `motion` back to hand prose with no patterns → DEF DECIDED PATTERNS naming `field-message`; the tag group's reflow back to
 * "on the same duration" → DEF DECIDED UNNAMED naming `tag-group` (#4769); the Badge recipe's exit back to `motion.duration.fast` with
 * `motion.easing-role.exit` → RECIPE EXIT OFF-PRESET naming Badge; the badge's `motion.exit` back to the same → DEF EXIT
 * OFF-RECIPE naming `badge`; the Badge recipe's reduced form back to `motion.duration-reduced.normal` both ways → RECIPE
 * REDUCED OFF-PRESET naming Badge; the Dialog's centered panel exit on `motion.duration.fast` with `motion.easing-role.exit` →
 * RECIPE EXIT OFF-PRESET naming Dialog's Panel, centered; the Badge recipe's exit naming no token → RECIPE EXIT UNBOUND naming
 * Badge (#4939); the spinner recipe's `motion.delay.min-show` row dropped → RECIPE DELAY UNBOUND naming Spinner, delayed
 * show; the spinner's `motion.delay.min-show` dropped from its exit → DEF DELAY UNNAMED naming `spinner`; both dropped
 * together → RECIPE DELAY UNBOUND alone (#4973).
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { componentDefs } from './components';
import type { ComponentDef } from './component-schema';
import { codeOnlyText } from './code-only-register';
import { MOTION_PATTERNS } from './motion-patterns';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../..');
const SKILL_DIR = 'skills/prism3-motion';
const OUT = resolve(here, 'out');

type Finding = { file: string; kind: string; text: string; line: number };

// ---- half 1: the literal shapes, typed here and nowhere else -------------------------------------
const NUM = String.raw`-?\d*\.?\d+`;
const SHAPES: { kind: string; re: RegExp; what: string }[] = [
  // A number with a time unit, a leading-dot one (`.2s`, valid CSS) and an upper-case unit included (#3564). The
  // lookbehind keeps `R11s`-style labels and dotted versions out: `v1.2s` is rejected at `1` and at `.2`.
  { kind: 'DURATION LITERAL', re: /(?<![\w.])(?:\d+(?:\.\d+)?|\.\d+)\s?(?:ms|s)\b/gi, what: 'a number with a time unit' },
  { kind: 'DURATION LITERAL', re: /\b(?:\d+(?:\.\d+)?|zero|one|two|three|four|five|six|seven|eight|nine|ten|half a)[\s-]+(?:milliseconds?|seconds?)\b/gi, what: 'a count of seconds or milliseconds' },
  { kind: 'CURVE LITERAL', re: /\b(?:cubic-bezier|steps|linear)\s*\(/g, what: 'a CSS timing function' },
  { kind: 'CURVE LITERAL', re: /(?<![\w-])ease(?:-in-out|-in|-out)?(?![\w-])/g, what: 'a CSS easing keyword' },
  { kind: 'CURVE LITERAL', re: /(?<![\w-])step-(?:start|end)(?![\w-])/g, what: 'a CSS step keyword' },
  // The bare `linear` keyword (#3592), only where it is a timing function: after a duration (`200ms linear`), inside a
  // `transition`/`animation`/`*-timing-function` declaration, or as an `easing`/`ease` value. Not after a `.`, so
  // `motion.easing.linear` stays a token name, and not as a word in prose or a list of shape names (`linear`,
  // `standard`, … in the skill's easing row), where it names a curve rather than spelling one.
  { kind: 'CURVE LITERAL', re: /(?:(?<![\w.])(?:\d+(?:\.\d+)?|\.\d+)\s?m?s\s+|(?:timing-function|transition|animation)\s*:[^;\n`]*?(?<![\w.-])|\beas(?:e|ing)\s*[:=]\s*['"])linear(?![\w(-])/gi, what: 'the CSS linear keyword' },
  { kind: 'CURVE LITERAL', re: new RegExp(String.raw`[\[(]\s*${NUM}\s*,\s*${NUM}\s*,\s*${NUM}\s*,\s*${NUM}\s*[\])]`, 'g'), what: 'a four-number curve' },
  { kind: 'SPRING LITERAL', re: new RegExp(String.raw`\b(?:damping|stiffness|mass|bounce|velocity)(?:\s+ratio)?(?:\s+of)?\s*[:=]?\s*${NUM}\b`, 'gi'), what: 'a spring constant' },
  { kind: 'PRIMITIVE STEP', re: /(?<![\w.-])motion\.duration-ms\.[a-z0-9*-]+/g, what: 'a duration primitive, which is a number spelled as a path' },
];

const lineOf = (text: string, at: number): number => text.slice(0, at).split('\n').length;

/** Half 1 over one file's text. The live run and the self-check both call this function. */
export const scanLiterals = (text: string, file: string): Finding[] => {
  const out: Finding[] = [];
  for (const s of SHAPES) for (const m of text.matchAll(s.re)) out.push({ file, kind: s.kind, text: m[0], line: lineOf(text, m.index!) });
  return out;
};

// ---- half 2: resolution against the committed emission -------------------------------------------
// A path ends where a name ends (#4775): not before a letter, so the def field `motion.reduceMotion` is not read as the
// token `motion.reduce`.
const PATH = /(?<![\w.-])motion\.[a-z0-9-]+(?:\.(?:[a-z0-9-]+|\*))*(?![\w])/g;
/** The def's own `motion` field names, which prose cites as fields and never as tokens (#4775). Typed here from
 *  `ComponentDef['motion']`, not read from it; a brand that emits one of these as a token fails as FIELD NAME IS A TOKEN,
 *  so the skip cannot hide a real name. */
export const DEF_FIELD_NAMES: readonly string[] = ['motion.enter', 'motion.exit', 'motion.reduceMotion', 'motion.patterns'];
/** A token cited as its CSS custom property, `var(--motion-duration-fast)` (#4775). The emitted property is the path with
 *  each dot a hyphen behind the brand's prefix (`--pds3-motion-duration-fast`); a def writes it prefix-free. */
const CSS_VAR = /(?<![\w-])--motion-[a-z0-9]+(?:-[a-z0-9]+)*(?![\w-])/g;
const cssNamesOf = new WeakMap<Set<string>, Set<string>>();
/** A brand's path set spelled as custom properties, `motion.duration.fast` → `--motion-duration-fast`. */
const cssNames = (set: Set<string>): Set<string> => {
  let out = cssNamesOf.get(set);
  if (!out) cssNamesOf.set(set, (out = new Set([...set].map((p) => `--${p.replace(/\./g, '-')}`))));
  return out;
};

/** Every path under the brand root, leaves AND families, so `motion.duration-reduced.*` and a family named
 *  whole both resolve. Read from the committed DTCG, not from a live engine run. */
export const pathsOf = (doc: Record<string, unknown>): Set<string> => {
  const root = Object.keys(doc).find((k) => !k.startsWith('$'));
  const out = new Set<string>();
  const walk = (node: unknown, prefix: string): void => {
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
      if (k.startsWith('$')) continue;
      const p = prefix ? `${prefix}.${k}` : k;
      out.add(p);
      if (v && typeof v === 'object' && !('$value' in (v as object))) walk(v, p);
    }
  };
  if (root) walk(doc[root], '');
  return out;
};

/** Half 2 over one file's text, against each brand's path set. Returns findings and how many names it read. */
export const scanPaths = (text: string, file: string, brands: Map<string, Set<string>>): { findings: Finding[]; read: number } => {
  const findings: Finding[] = [];
  let read = 0;
  for (const m of text.matchAll(PATH)) {
    const raw = m[0];
    if (DEF_FIELD_NAMES.includes(raw)) continue;
    read++;
    const want = raw.endsWith('.*') ? raw.slice(0, -2) : raw;
    const missing = [...brands].filter(([, set]) => !set.has(want)).map(([b]) => b);
    if (missing.length) findings.push({ file, kind: 'UNRESOLVED PATH', text: `${raw} (missing in ${missing.length} of ${brands.size} brands)`, line: lineOf(text, m.index!) });
  }
  for (const m of text.matchAll(CSS_VAR)) {
    read++;
    const missing = [...brands].filter(([, set]) => !cssNames(set).has(m[0])).map(([b]) => b);
    if (missing.length) findings.push({ file, kind: 'UNRESOLVED PATH', text: `${m[0]} (missing in ${missing.length} of ${brands.size} brands)`, line: lineOf(text, m.index!) });
  }
  return { findings, read };
};

// ---- half 3: reduced order, against the emitted milliseconds -----------------------------------
/** Milliseconds per brand for every `motion.duration-reduced.<role>`, following `{…}` aliases to the
 *  primitive's `$value` ("50ms", "0.05s" or `{ value, unit }`). Read from the committed DTCG. */
export const reducedMs = (doc: Record<string, unknown>): Map<string, number> => {
  const root = Object.keys(doc).find((k) => !k.startsWith('$'))!;
  const at = (path: string): unknown => path.split('.').reduce<unknown>((n, k) => (n as Record<string, unknown> | undefined)?.[k], doc);
  const ms = (v: unknown, depth = 0): number => {
    if (depth > 8) throw new Error('alias loop');
    if (typeof v === 'string') {
      const a = /^\{(.+)\}$/.exec(v);
      if (a) return ms((at(a[1]) as { $value: unknown }).$value, depth + 1);
      const m = /^(-?\d*\.?\d+)(ms|s)$/.exec(v);
      if (m) return Number(m[1]) * (m[2] === 's' ? 1000 : 1);
    }
    if (v && typeof v === 'object' && 'value' in v && 'unit' in v) {
      const o = v as { value: number; unit: string };
      return o.value * (o.unit === 's' ? 1000 : 1);
    }
    throw new Error(`unreadable duration ${JSON.stringify(v)}`);
  };
  const motion = (doc[root] as Record<string, Record<string, unknown>>).motion ?? {};
  const fam = (motion['duration-reduced'] ?? {}) as Record<string, { $value?: unknown }>;
  const out = new Map(Object.entries(fam).filter(([k, v]) => !k.startsWith('$') && v && '$value' in v).map(([k, v]) => [k, ms(v.$value)]));
  // #2857 phase 2: a preset's own reduced duration, and its exit half's, read as `preset.<name>` and `preset.<name>.exit`.
  type Half = { 'duration-reduced'?: { $value?: unknown }; exit?: Half };
  for (const [name, p] of Object.entries((motion.preset ?? {}) as Record<string, Half>)) {
    if (name.startsWith('$')) continue;
    if (p?.['duration-reduced'] && '$value' in p['duration-reduced']) out.set(`preset.${name}`, ms(p['duration-reduced'].$value));
    if (p?.exit?.['duration-reduced'] && '$value' in p.exit['duration-reduced']) out.set(`preset.${name}.exit`, ms(p.exit['duration-reduced'].$value));
  }
  return out;
};

const ENTER_WORDS = 'entering|opening|arriving';
const EXIT_WORDS = 'leaving|closing|exiting';
const TAGGED = new RegExp(String.raw`\x60motion\.(?:duration-reduced\.([a-z0-9-]+)|preset\.([a-z0-9-]+(?:\.exit)?)\.duration-reduced)\x60\s+(${ENTER_WORDS}|${EXIT_WORDS}|both ways|both directions)\b`, 'gi');
/** A reduced duration's token name from its key: `normal` → `motion.duration-reduced.normal`, `preset.fade.exit` →
 *  `motion.preset.fade.exit.duration-reduced`. */
const reducedName = (key: string): string => (key.startsWith('preset.') ? `motion.${key}.duration-reduced` : `motion.duration-reduced.${key}`);

/** Half 3 over one file's text. Each `**Reduced:**` paragraph's direction-tagged reduced roles are paired,
 *  and the exit's milliseconds compared with the entrance's in every brand. Shared by the run and the self-check. */
export const scanReducedOrder = (text: string, file: string, brands: Map<string, Map<string, number>>): { findings: Finding[]; paragraphs: number; pairs: number } => {
  const findings: Finding[] = [];
  let paragraphs = 0, pairs = 0;
  for (const m of text.matchAll(/\*\*Reduced:\*\*[\s\S]*?(?=\n\s*\n|$)/g)) {
    paragraphs++;
    const para = m[0];
    const enter: string[] = [], exit: string[] = [];
    for (const t of para.matchAll(TAGGED)) {
      const key = t[1] ?? `preset.${t[2]}`;
      const dir = t[3].toLowerCase();
      if (dir.startsWith('both')) { enter.push(key); exit.push(key); }
      else if (new RegExp(`^(?:${ENTER_WORDS})$`).test(dir)) enter.push(key);
      else exit.push(key);
    }
    const line = lineOf(text, m.index!);
    if (enter.length && !exit.length) findings.push({ file, kind: 'REDUCED ORDER UNREAD', text: `a reduced entrance on ${enter.join(', ')} with no tagged exit`, line });
    if (exit.length && !enter.length) findings.push({ file, kind: 'REDUCED ORDER UNREAD', text: `a reduced exit on ${exit.join(', ')} with no tagged entrance`, line });
    for (const en of enter) for (const ex of exit) {
      pairs++;
      const longer: string[] = [];
      for (const [b, roles] of brands) {
        const a = roles.get(en), z = roles.get(ex);
        if (a === undefined || z === undefined) { findings.push({ file, kind: 'REDUCED ORDER UNREAD', text: `${b} emits no ${reducedName(a === undefined ? en : ex)}`, line }); continue; }
        if (z > a) longer.push(`${b} ${z} > ${a}ms`);
      }
      if (longer.length) findings.push({ file, kind: 'REDUCED EXIT LONGER', text: `exits on ${reducedName(ex)}, enters on ${reducedName(en)}: ${longer.join('; ')}`, line });
    }
  }
  return { findings, paragraphs, pairs };
};

// ---- half 6: the loops that stop under reduced motion (#4328) --------------------------------------
/** The defs whose loop STOPS under reduced motion, where R7 slows every other functional loop. Authored here, from the
 *  owner decision (OD-S3 A on #4109), never read from the skill or the defs. */
export const STOPPED_LOOPS: readonly string[] = ['skeleton'];
const STOP = /\bstops?\b/i;
const SLOWED_PERIOD = /motion\.duration-reduced\.(?:spin|sweep)\b/;
/** R7's text, from its bold label up to R8's. */
export const ruleR7 = (skill: string): string | undefined => /\*\*R7\.[\s\S]*?(?=\n\*\*R8\.)/.exec(skill)?.[0];
/** Half 6 for one def: its reduced prose stops the loop, and R7 names it as stopping. */
export const scanLoopException = (r7: string, def: Pick<ComponentDef, 'id' | 'name' | 'motion'>): string[] => {
  const bad: string[] = [];
  const own = def.motion?.reduceMotion ?? '';
  if (!STOP.test(own)) bad.push(`LOOP EXCEPTION: ${def.id}'s motion.reduceMotion doesn't say its loop stops; STOPPED_LOOPS lists it (OD-S3 A)`);
  const slowed = SLOWED_PERIOD.exec(own);
  if (slowed) bad.push(`LOOP EXCEPTION: ${def.id}'s motion.reduceMotion names ${slowed[0]}, a slowed loop period; STOPPED_LOOPS lists it as stopping (OD-S3 A)`);
  const name = new RegExp(String.raw`\b${def.name.toLowerCase()}\b`, 'i');
  const bullets = r7.split(/\n(?=- )/);
  if (!bullets.some((b) => name.test(b) && STOP.test(b))) bad.push(`LOOP EXCEPTION: R7 has no bullet naming ${def.name} with a loop that stops; STOPPED_LOOPS lists ${def.id} (OD-S3 A)`);
  return bad;
};

// ---- half 4: each def's reduced prose agrees with its recipe (#3490, #3543) -------------------------
/** Which defs each recipe governs. Authored here, never read from the skill or the defs: a recipe renamed, or a def
 *  dropped from the registry, fails by name instead of leaving a def with no recipe to agree with. */
export const RECIPE_DEFS: Record<string, readonly string[]> = {
  Dialog: ['dialog'],
  Accordion: ['accordion'],
  'Tabs indicator': ['tab-item', 'tabs'],
  'Toast and banner': ['toast', 'banner'],
  Badge: ['badge'],
  'Spinner, delayed show': ['spinner'],
  Progress: ['progress'],
  // The controls themselves. A row or a group carries its nested control's motion and describes it in passing, so its
  // prose is not held here; a row that names its control's patterns is held by half 4c (`NESTED_MOTION`) instead.
  'Selection controls': ['checkbox-control', 'radio-control'],
  // #2857 phase 2: these two travel on `motion.preset.move` (Q-PT5 A), so they have a recipe of their own.
  'Switch and segmented control': ['switch-control', 'segmented-control-segment', 'segmented-control'],
};
/** A reduced duration named either way: a role's twin (`motion.duration-reduced.normal`, read as `normal`) or a preset's
 *  own (`motion.preset.surface.exit.duration-reduced`, read as `preset.surface.exit`, #2857 phase 2). */
const REDUCED_ROLE = /motion\.(?:duration-reduced\.([a-z0-9-]+)|preset\.([a-z0-9-]+(?:\.exit)?)\.duration-reduced)/g;
/** Words that delete the motion outright. A recipe that keeps a fade (R7: substitute, don't delete) is contradicted
 *  by any of them. "At once" is not here: the recipes themselves change a height or an underline at once. */
const DELETES = /\binstant(?:ly)?\b|\bno transition\b|\bwith no animation\b|\bwithout a transition\b/i;
/** A fade named in any form: fade, fades, faded, fading. */
const FADES = /\bfad(?:e|es|ed|ing)\b/i;
const rolesIn = (text: string): string[] => [...new Set([...text.matchAll(REDUCED_ROLE)].map((m) => m[1] ?? `preset.${m[2]}`))].sort();

/** The `**Reduced:**` paragraph of each `### <recipe>` section, by recipe name. */
export const recipeReduced = (skill: string): Map<string, string> => {
  const out = new Map<string, string>();
  for (const sec of skill.split(/\n(?=### )/)) {
    const name = /^### (.+)$/m.exec(sec)?.[1]?.trim();
    const para = /\*\*Reduced:\*\*[\s\S]*?(?=\n\s*\n|$)/.exec(sec)?.[0];
    if (name && para) out.set(name, para.replace(/\s+/g, ' ').trim());
  }
  return out;
};

/** Half 4 for one def against its recipe's reduced paragraph. `reduceMotion` must name exactly the recipe's reduced
 *  roles; a code-only note that speaks of reduced motion may name only those roles; and where the recipe keeps a fade,
 *  neither may delete the motion. Shared by the run and the self-check. */
export const scanDefReduced = (recipe: string, para: string, def: Pick<ComponentDef, 'id' | 'motion' | 'anatomy'>): string[] => {
  const bad: string[] = [];
  const want = rolesIn(para);
  const keepsFade = FADES.test(para);
  const own = def.motion?.reduceMotion ?? '';
  if (!own) bad.push(`DEF REDUCED MISSING: ${def.id} has no motion.reduceMotion, and the "${recipe}" recipe gives one`);
  else {
    const got = rolesIn(own);
    if (got.join() !== want.join()) bad.push(`DEF REDUCED ROLES: ${def.id}'s motion.reduceMotion names [${got.join(', ')}]; the "${recipe}" recipe's reduced form names [${want.join(', ')}]`);
    if (keepsFade && !FADES.test(own)) bad.push(`DEF REDUCED DELETES: ${def.id}'s motion.reduceMotion keeps no fade; the "${recipe}" recipe substitutes a fade (R7)`);
    if (keepsFade && DELETES.test(own)) bad.push(`DEF REDUCED DELETES: ${def.id}'s motion.reduceMotion says "${DELETES.exec(own)![0]}"; the "${recipe}" recipe substitutes a fade (R7)`);
  }
  for (const note of codeOnlyText(def.anatomy?.codeOnly).filter((t) => /reduced[- ]motion/i.test(t))) {
    const extra = rolesIn(note).filter((r) => !want.includes(r));
    if (extra.length) bad.push(`DEF REDUCED ROLES: a code-only note on ${def.id} names [${extra.join(', ')}], which the "${recipe}" recipe's reduced form does not`);
    if (keepsFade && DELETES.test(note)) bad.push(`DEF REDUCED DELETES: a code-only note on ${def.id} says "${DELETES.exec(note)![0]}" under reduced motion; the "${recipe}" recipe substitutes a fade (R7)`);
  }
  return bad;
};

/** Half 4's entrance check (#4554): a governed def's `motion.enter` names a `motion.*` token, or says only "none". */
const NAMES_TOKEN = /(?<![\w-])motion\.[a-z]/;
const ONLY_NONE = /^none\b[^.]*\.?$/i;
export const scanDefEnter = (recipe: string, def: Pick<ComponentDef, 'id' | 'motion'>): string[] => {
  const enter = def.motion?.enter?.trim() ?? '';
  if (ONLY_NONE.test(enter) || NAMES_TOKEN.test(enter)) return [];
  return [`DEF ENTER UNNAMED: ${def.id}'s motion.enter names no motion.* token ("${enter || '(empty)'}"); the "${recipe}" recipe binds its entrance to one`];
};

/** Each `### <recipe>` section's whole text, up to the next heading of either level, by recipe name (#4740). */
export const recipeSections = (skill: string): Map<string, string> => {
  const out = new Map<string, string>();
  for (const sec of skill.split(/\n(?=### )/)) {
    const name = /^### (.+)$/m.exec(sec)?.[1]?.trim();
    if (name) out.set(name, sec.split(/\n(?=## )/)[0]);
  }
  return out;
};
/** The motion.* names a recipe section binds: each path it spells, and each preset it names short ("the `expand`
 *  preset", read as `motion.preset.expand`). */
const recipeNames = (section: string): Set<string> => new Set([
  ...[...section.matchAll(PATH)].map((m) => m[0]),
  ...[...section.matchAll(/\x60([a-z0-9-]+)\x60 preset\b/g)].map((m) => `motion.preset.${m[1]}`),
]);
/** A name the recipe binds, or the stem of one it binds (`motion.preset.expand` beside `motion.preset.expand.duration`). */
const recipeBinds = (names: Set<string>, n: string): boolean => names.has(n) || [...names].some((r) => r.startsWith(`${n}.`));

/** Half 4's exit check (#4740): every motion.* name a governed def's `motion.exit` cites is one its recipe binds, or
 *  a shorter form of one (so an entrance preset beside its `.exit` half passes), so an exit cannot drift to a step and
 *  a role where the recipe binds a preset's exit half. An exit that names nothing
 *  ("None.", "the same timing back") is not held here; half 5 holds that a name exists. */
export const scanDefExit = (recipe: string, section: string, def: Pick<ComponentDef, 'id' | 'motion'>): string[] => {
  const names = recipeNames(section);
  return [...new Set([...(def.motion?.exit ?? '').matchAll(PATH)].map((m) => m[0]))].filter((n) => !recipeBinds(names, n))
    .map((n) => `DEF EXIT OFF-RECIPE: ${def.id}'s motion.exit names ${n}, which the "${recipe}" recipe does not bind`);
};
/** Half 4's delay check (#3486): every `motion.delay.*` a recipe binds is named in each governed def's motion prose,
 *  so a def cannot leave its wait as a bare prop or a number beside a recipe that binds it. */
export const scanDefDelays = (recipe: string, section: string, def: Pick<ComponentDef, 'id' | 'motion'>): string[] => {
  const own = ['enter', 'exit', 'reduceMotion'].map((k) => def.motion?.[k as 'enter'] ?? '').join(' ');
  const said = new Set([...own.matchAll(PATH)].map((m) => m[0]));
  return [...recipeNames(section)].filter((n) => n.startsWith('motion.delay.') && !said.has(n))
    .map((n) => `DEF DELAY UNNAMED: ${def.id}'s motion prose never names ${n}, which the "${recipe}" recipe binds`);
};
/** Half 4f (#4973): which `motion.delay.*` names each recipe binds, typed here from the owner decisions, never read
 *  from the skill. Half 4's delay check takes the recipe as the oracle for its defs, so a delay dropped from the recipe
 *  drops from what its defs owe and nothing fails; this list is the recipe's own memory. The spinner's recipe binds
 *  `motion.delay.min-show` beside `motion.delay.show` (owner decision, 2026-12-05, on #4942), as Progress does. */
export const RECIPE_DELAYS: Record<string, readonly string[]> = {
  'Spinner, delayed show': ['motion.delay.show', 'motion.delay.min-show'],
  Progress: ['motion.delay.show', 'motion.delay.min-show'],
};
/** Half 4f for one recipe section: it binds exactly the delays `RECIPE_DELAYS` types for it (none, when untyped). */
export const scanRecipeDelays = (recipe: string, section: string): string[] => {
  const want = RECIPE_DELAYS[recipe] ?? [];
  const got = [...recipeNames(section)].filter((n) => n.startsWith('motion.delay.'));
  return [
    ...want.filter((n) => !got.includes(n)).map((n) => `RECIPE DELAY UNBOUND: the "${recipe}" recipe never binds ${n}, which RECIPE_DELAYS types for it`),
    ...got.filter((n) => !want.includes(n)).map((n) => `RECIPE DELAY UNTYPED: the "${recipe}" recipe binds ${n}, which RECIPE_DELAYS does not type for it`),
  ];
};

/** Half 4e (#4939): the recipes against R3. Each table row of a recipe section, split into its cells, with the header's
 *  entrance column (the first after the track, "Enter" or "Open") and its "Exit" or "Close" column. A table with no
 *  exit column (a selection change, a step list) is not read. */
export const recipeExitRows = (section: string): { track: string; enter: string; exit: string }[] => {
  const rows: { track: string; enter: string; exit: string }[] = [];
  const cells = (line: string): string[] => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
  let exitAt = -1;
  for (const line of section.split('\n')) {
    if (!line.trim().startsWith('|')) { exitAt = -1; continue; }
    const c = cells(line);
    if (c.every((x) => /^:?-+:?$/.test(x))) continue;
    if (exitAt === -1) { exitAt = c.findIndex((x) => /^(?:Exit|Close)$/.test(x)); if (exitAt < 0) exitAt = -2; continue; }
    if (exitAt > 1) rows.push({ track: c[0], enter: c[1] ?? '', exit: c[exitAt] ?? '' });
  }
  return rows;
};
/** The presets a cell names: each `motion.preset.<name>` path, read to its preset, and "the `<name>` preset". */
const presetsIn = (cell: string): string[] => [...new Set([
  ...[...cell.matchAll(/(?<![\w.-])motion\.preset\.([a-z0-9-]+)/g)].map((m) => m[1]),
  ...[...cell.matchAll(/\x60([a-z0-9-]+)\x60 preset\b/g)].map((m) => m[1]),
])];
/** The preset exit halves a cell binds, each `motion.preset.<name>.exit`. */
const halvesIn = (cell: string): string[] => [...new Set([...cell.matchAll(/(?<![\w.-])motion\.preset\.([a-z0-9-]+)\.exit\b/g)].map((m) => m[1]))];
/** The tracks a cell plays on by reference, "the <track>'s preset" (the Dialog's panels, on the backdrop's preset). */
const trackRefsIn = (cell: string): string[] => [...new Set([...cell.matchAll(/\bthe ([a-z][a-z -]*?)'s preset\b/gi)].map((m) => m[1].toLowerCase()))];
/** Half 4e for one recipe (#4939): where a row's entrance plays on a preset that carries an exit half (`withExit`, read
 *  from the emission), R3 binds the exit to that half. So the row's exit names no duration step and no easing role
 *  (RECIPE EXIT OFF-PRESET), and it does bind that half (RECIPE EXIT UNBOUND): an exit naming no token misses R3 too.
 *  A row that plays "on the <track>'s preset" reads that track's row in the same table, its entrance for the preset
 *  owed and its exit for the half bound, so the Dialog's three panels are held with their backdrop; a reference to no
 *  track in the table fails as RECIPE TRACK UNRESOLVED. And every preset exit half the recipe's table binds is the one
 *  its `**Reduced:**` form leaves on, `motion.preset.<name>.exit.duration-reduced` (RECIPE REDUCED OFF-PRESET). Before
 *  it, a recipe was the oracle for its defs and nothing held the recipe: the Badge recipe left on `motion.duration.fast`
 *  with `motion.easing-role.exit` beside a `fade` entrance, and its def agreed with it. Its limit: a row's entrance is
 *  read against the same row's exit, so an exit that names another track's preset by path passes. */
export const scanRecipeExit = (recipe: string, section: string, reduced: string, withExit: ReadonlySet<string>): { bad: string[]; rows: number } => {
  const bad: string[] = [];
  const halves = new Set<string>();
  const all = recipeExitRows(section);
  const find = (name: string) => all.find((r) => { const t = r.track.toLowerCase(); return t === name || t.startsWith(`${name},`) || t.startsWith(`${name} `); });
  /** A cell's own reads plus those of each track it refers to (one level: a referenced row is read as written). */
  const resolve = (cell: string, side: 'enter' | 'exit', own: (c: string) => string[], track: string): string[] => {
    const out = new Set(own(cell));
    for (const ref of trackRefsIn(cell)) {
      const row = find(ref);
      if (!row || row.track === track) { bad.push(`RECIPE TRACK UNRESOLVED: the "${recipe}" recipe's ${track} ${side} plays on the ${ref}'s preset, and its table has no other ${ref} row`); continue; }
      for (const p of own(row[side])) out.add(p);
    }
    return [...out];
  };
  let rows = 0;
  for (const row of all) {
    const bound = resolve(row.exit, 'exit', halvesIn, row.track);
    for (const p of bound) halves.add(p);
    const owed = resolve(row.enter, 'enter', presetsIn, row.track).filter((p) => withExit.has(p));
    if (!owed.length) continue;
    rows++;
    const why = `its entrance plays on the ${owed.map((p) => `\x60${p}\x60`).join(', ')} preset, so R3 binds ${owed.map((p) => `motion.preset.${p}.exit`).join(', ')}`;
    const loose = [...new Set([...row.exit.matchAll(PATH)].map((m) => m[0]).filter((n) => /^motion\.(?:duration|easing-role)\./.test(n)))];
    if (loose.length) bad.push(`RECIPE EXIT OFF-PRESET: the "${recipe}" recipe's ${row.track} exit names ${loose.join(' and ')}; ${why}`);
    else if (!owed.some((p) => bound.includes(p))) bad.push(`RECIPE EXIT UNBOUND: the "${recipe}" recipe's ${row.track} exit binds no preset exit half; ${why}`);
  }
  for (const p of halves) if (!reduced.includes(`motion.preset.${p}.exit.duration-reduced`)) bad.push(`RECIPE REDUCED OFF-PRESET: the "${recipe}" recipe leaves on motion.preset.${p}.exit, and its **Reduced:** form never names motion.preset.${p}.exit.duration-reduced (R3)`);
  return { bad, rows };
};

// ---- half 4b: a recipe that never animates (#4528)---------------------------------------------------
/** Which defs a still recipe governs: the def has a `motion` field saying so, and names no motion.* token, because the
 *  recipe binds none (the skill's Focus recipe, Q-M4 A). Authored here, as `RECIPE_DEFS` is. */
export const STILL_DEFS: Record<string, readonly string[]> = { Focus: ['focus-ring'] };
export const scanDefStill = (recipe: string, def: Pick<ComponentDef, 'id' | 'motion'>): string[] => {
  const bad: string[] = [];
  for (const k of ['enter', 'exit', 'reduceMotion'] as const) {
    const text = def.motion?.[k]?.trim();
    if (!text) { bad.push(`DEF MOTION MISSING: ${def.id} has no motion.${k}; the "${recipe}" recipe says it never animates, and the def states that where it is defined`); continue; }
    for (const m of text.matchAll(PATH)) bad.push(`DEF STILL ANIMATES: ${def.id}'s motion.${k} names ${m[0]}; the "${recipe}" recipe binds no motion.* token`);
  }
  return bad;
};

// ---- half 4c: a row names its nested control's patterns (#3665) -----------------------------------------
/** A row whose motion is its nested control's, by row id. The row's `motion` names the control's patterns, so the
 *  generated default motion reads under enter and only its substitute under reduceMotion. Authored here. */
export const NESTED_MOTION: Record<string, string> = { 'switch-row': 'switch-control' };
export const scanDefNested = (row: Pick<ComponentDef, 'id' | 'motion'>, control: Pick<ComponentDef, 'id' | 'motion'>): string[] => {
  const want = control.motion?.patterns ?? [];
  const got = row.motion?.patterns ?? [];
  if (!want.length) return [`REPRESENTED: ${control.id}, which NESTED_MOTION names for ${row.id}, has no motion.patterns to compare`];
  return got.join() === want.join() ? [] : [`DEF NESTED PATTERNS: ${row.id}'s motion names patterns [${got.join(', ')}]; its nested ${control.id} plays [${want.join(', ')}], and the row names them too, so its default motion is not filed under reduceMotion`];
};

// ---- half 4d: defs bound by an owner decision rather than a recipe (#4769) ----------------------------------
/** Defs whose motion an owner decision binds, outside the skill's recipes (#4769, owner decision A, 2026-12-04: reuse
 *  existing patterns and add no new number). Each entry types what the def's motion names, authored here from the
 *  decision and never read from the def: `patterns`, its `motion.patterns` list; `enter` and `exit`, the motion.* names
 *  that field cites; `scaleOf`, the pattern whose start scale every percentage in the def's motion prose is (the tag
 *  enters at the popover's scale, so a percentage of its own fails); `unscaled`, parts the decision keeps unscaled, so
 *  no sentence of the def's motion prose that names one says "scale" (#4955: the tag's check mark fades in on its
 *  selection, with no scale). */
export type Decided = { patterns?: readonly string[]; enter?: readonly string[]; exit?: readonly string[]; scaleOf?: string; unscaled?: readonly string[] };
export const DECIDED_DEFS: Record<string, Decided> = {
  'field-message': { patterns: ['fade/in'] },
  // #4955 (owner decision, 2026-12-05): the selection's tint, outline and check mark change on `motion.preset.state`.
  tag: { enter: ['motion.preset.pop', 'motion.preset.state'], exit: ['motion.preset.fade.exit', 'motion.preset.expand'], scaleOf: 'popover/open', unscaled: ['check mark'] },
  'tag-group': { exit: ['motion.preset.move'] },
};
/** Half 4d for one def. `scale` is the start scale of the decision's `scaleOf` pattern, read by the caller from
 *  `MOTION_PATTERNS`, the engine's data, which the def's hand-typed prose does not derive from. */
export const scanDefDecided = (def: Pick<ComponentDef, 'id' | 'motion'>, want: Decided, scale?: number): string[] => {
  const bad: string[] = [];
  if (want.patterns) {
    const got = def.motion?.patterns ?? [];
    if (got.join() !== want.patterns.join()) bad.push(`DEF DECIDED PATTERNS: ${def.id}'s motion names patterns [${got.join(', ')}]; the owner decision binds it to [${want.patterns.join(', ')}] (#4769)`);
  }
  for (const k of ['enter', 'exit'] as const) {
    const said = new Set([...(def.motion?.[k] ?? '').matchAll(PATH)].map((m) => m[0]));
    for (const n of want[k] ?? []) if (!said.has(n)) bad.push(`DEF DECIDED UNNAMED: ${def.id}'s motion.${k} never names ${n}, which the owner decision binds it to (#4769)`);
  }
  if (want.scaleOf) {
    if (scale === undefined) bad.push(`REPRESENTED: DECIDED_DEFS names ${want.scaleOf}'s start scale for ${def.id}, and no such scale track exists`);
    else {
      const own = ['enter', 'exit', 'reduceMotion'].map((k) => def.motion?.[k as 'enter'] ?? '').join(' ');
      const pcts = [...own.matchAll(/(\d+(?:\.\d+)?)\s?%/g)].map((m) => Number(m[1]));
      const at = Math.round(scale * 100);
      if (!pcts.length) bad.push(`DEF DECIDED SCALE: ${def.id}'s motion prose names no start scale; the owner decision binds it to ${want.scaleOf}'s ${at}% (#4769)`);
      for (const p of pcts) if (p !== at) bad.push(`DEF DECIDED SCALE: ${def.id}'s motion prose names ${p}%; the owner decision binds its start scale to ${want.scaleOf}'s ${at}%, never a number of its own (#4769)`);
    }
  }
  for (const part of want.unscaled ?? []) for (const k of ['enter', 'exit', 'reduceMotion'] as const) {
    for (const sentence of (def.motion?.[k] ?? '').split(/(?<=\.)\s+/)) {
      if (sentence.toLowerCase().includes(part) && /\bscal(e|es|ed|ing)\b/i.test(sentence) && !/\bno scale\b/i.test(sentence)) bad.push(`DEF DECIDED UNSCALED: ${def.id}'s motion.${k} scales its ${part} ("${sentence.trim()}"); the owner decision keeps it unscaled (#4955)`);
    }
  }
  return bad;
};

// ---- half 1 over the defs (#4174) -------------------------------------------------------------------
/** A code-only note "names motion" when it says the word, as a token (`motion.duration.fast`), a custom property
 *  (`var(--motion-duration-spin)`) or prose (`reduced motion`). */
const NAMES_MOTION = /motion/i;
/** Half 1 over one def's motion prose: its three `motion` fields, and each code-only note that names motion. Each
 *  finding's `file` is `def:<id>` and its `kind` keeps the shape's name; `text` leads with the field it was read in.
 *  Shared by the run and the self-check. Returns the findings and how many texts it read. */
/** A def's motion prose as `[field, text]` pairs: its three `motion` fields, and each code-only note that names motion.
 *  Halves 1 and 5 both read exactly these texts. */
export const defMotionTexts = (def: Pick<ComponentDef, 'id' | 'motion' | 'anatomy'>): [string, string][] => {
  const texts: [string, string][] = [];
  for (const k of ['enter', 'exit', 'reduceMotion'] as const) if (def.motion?.[k]) texts.push([`motion.${k}`, def.motion[k]!]);
  codeOnlyText(def.anatomy?.codeOnly).forEach((t, i) => { if (NAMES_MOTION.test(t)) texts.push([`code-only note ${i + 1}`, t]); });
  return texts;
};
export const scanDefLiterals = (def: Pick<ComponentDef, 'id' | 'motion' | 'anatomy'>): { findings: Finding[]; read: number } => {
  const texts = defMotionTexts(def);
  const findings: Finding[] = [];
  for (const [where, t] of texts) for (const f of scanLiterals(t, `def:${def.id}`)) findings.push({ ...f, text: f.text, line: 0, kind: `${f.kind} (${where})` });
  return { findings, read: texts.length };
};

// ---- half 5: every motion.* name a def cites resolves (#4745, #4775) ---------------------------------
/** EVERY SHIPPED DEF FIELD THAT CAN CARRY PROSE, typed by hand (#4775). Read off the two emitters, not off the defs:
 *  `projectDef` (`project-def.ts`, the `components.ai.json` entry) and the doc section model
 *  (`component-doc-sections.ts`, the `out/components/<id>.md` page). `[]` walks an array, `*` every key. The COVERAGE
 *  arm holds this list and `NOT_PROSE` against the committed `components.ai.json`, so a field the emitter starts to ship
 *  fails by name until it is placed in one of them; the `.md`-only part captions are the one entry it cannot see. */
export const SHIPPED_FIELDS: readonly string[] = [
  'name', 'summary', 'description',
  'props[].type', 'props[].default', 'props[].description',
  'accessibility.role', 'accessibility.wcag[]', 'accessibility.keyboard', 'accessibility.focus', 'accessibility.aria',
  'content.labelPattern', 'content.errorPattern', 'content.emptyPattern', 'content.dialogPattern', 'content.metaphorRules',
  'docs.usage', 'docs.do[]', 'docs.dont[]', 'docs.implementation[]', 'docs.contentGuidelines',
  'ai.primaryPurpose', 'ai.whenToUse', 'ai.avoidWhen', 'ai.triggerKeywords[]',
  'motion.enter', 'motion.exit', 'motion.reduceMotion',
  'composition.replacesPatterns[]',
  // The `.md` page's anatomy captions (`component-doc-sections.ts`); `components.ai.json` does not carry them.
  'anatomy.parts.*.note',
];
/** The shipped string fields that are names, not prose, each with why it cannot cite a token by spelling. Typed by
 *  hand. `notes.*` and `anatomy.codeOnly` are not here because neither ships (#1623): `notes.*` is not scanned at all,
 *  and the code-only notes that name motion stay in scope as half 5 read them before (#4745). */
export const NOT_PROSE: Record<string, string> = {
  'id': 'a kebab-case def id',
  'aliases[]': 'kebab-case ids, validated (#1700)',
  'category': 'a closed vocabulary',
  'status': 'draft, stable or deprecated',
  'inherits': 'a registered def id',
  'props[].name': 'a prop name',
  'props[].values[]': 'an enum value',
  'props[].anyOf[]': 'a def id a slot accepts',
  'props[].requiredOneOf': 'a kebab-case group name, validated (#4250)',
  'states[]': 'the closed STATES vocabulary',
  'variants.*.values[]': 'an axis value',
  'variants.*.kind': 'runtime or authoring',
  'ai.commonPartners[]': 'a def id',
  'composition.composesWith[]': 'a def id',
  'composition.alternativeTo[]': 'a def id',
  'composition.supersedes[]': 'a def id',
  'composition.supersededBy[]': 'a def id',
  'composition.planned[]': 'a planned def id',
  'motion.patterns[]': 'a pattern name from MOTION_PATTERNS, slash-separated (`dialog/enter`), never a token path (#2857)',
  'syncBoundary[].class': 'a code-only register class',
  'syncBoundary[].disposition': 'a disposition name',
  // #822: the content model, keyed by prop name (walked as `*`, as `variants` is). Every string in it is a closed word,
  // an id or a part name; its prose lives in `content`, which is scanned.
  'contentModel.*.kind': 'a closed content kind',
  'contentModel.*.part': 'an anatomy part id',
  'contentModel.*.accepts[]': 'a def id a list accepts',
  'contentModel.*.budget.unit': 'words, chars or sentences',
  'contentModel.*.overflow': 'a closed overflow word',
};
/** The texts at one typed field of a def, each labeled with its concrete path (`props[5].description`). */
export const fieldTexts = (def: unknown, field: string): [string, string][] => {
  let at: [string, unknown][] = [['', def]];
  for (const seg of field.split('.')) {
    const many = seg.endsWith('[]');
    const key = many ? seg.slice(0, -2) : seg;
    const next: [string, unknown][] = [];
    for (const [p, v] of at) {
      if (!v || typeof v !== 'object') continue;
      for (const [k, x] of key === '*' ? Object.entries(v) : [[key, (v as Record<string, unknown>)[key]] as const]) {
        const q = p ? `${p}.${k}` : k;
        if (!many) { if (x !== undefined) next.push([q, x]); }
        else if (Array.isArray(x)) x.forEach((y, i) => next.push([`${q}[${i}]`, y]));
      }
    }
    at = next;
  }
  return at.filter((e): e is [string, string] => typeof e[1] === 'string' && e[1].length > 0);
};
type DefLike = Pick<ComponentDef, 'id'> & Partial<Omit<ComponentDef, 'id'>>;
/** The texts half 5 reads in one def, as `[field, label, text]`: every `SHIPPED_FIELDS` entry, then each code-only note
 *  that names motion. `fields` narrows the shipped list, for the self-check. */
export const defCitingTexts = (def: DefLike, fields: readonly string[] = SHIPPED_FIELDS): [string, string, string][] => [
  ...fields.flatMap((f) => fieldTexts(def, f).map(([label, t]) => [f, label, t] as [string, string, string])),
  ...codeOnlyText(def.anatomy?.codeOnly).flatMap((t, i) => (NAMES_MOTION.test(t) ? [['anatomy.codeOnly', `code-only note ${i + 1}`, t] as [string, string, string]] : [])),
];
/** Half 2's resolver over one def's shipped prose and its motion code-only notes, against each brand's emitted path
 *  set. Each finding's `file` is `def:<id>`, its `kind` names the field, and its `text` is the name with the brands it
 *  is missing in. `read` counts the names cited, `resolved` those found in every brand (none when there is no brand to
 *  find them in), and `perField` the texts read per typed field. Shared by the run and the self-check. */
export const scanDefPaths = (def: DefLike, brands: Map<string, Set<string>>, fields: readonly string[] = SHIPPED_FIELDS): { findings: Finding[]; read: number; resolved: number; perField: Map<string, number> } => {
  const findings: Finding[] = [];
  const perField = new Map<string, number>();
  let read = 0;
  for (const [field, where, t] of defCitingTexts(def, fields)) {
    perField.set(field, (perField.get(field) ?? 0) + 1);
    const res = scanPaths(t, `def:${def.id}`, brands);
    read += res.read;
    for (const f of res.findings) findings.push({ ...f, line: 0, kind: `DEF ${f.kind} (${where})` });
  }
  return { findings, read, resolved: brands.size ? read - findings.length : 0, perField };
};
/** The string fields a `components.ai.json` entry ships, as typed-field spellings (`props[].description`,
 *  `variants.*.kind`). The COVERAGE arm's oracle: read from the committed emission, never from the lists it checks. */
export const shippedStringFields = (entry: unknown): Set<string> => {
  const out = new Set<string>();
  const walk = (v: unknown, p: string): void => {
    if (typeof v === 'string') { out.add(p); return; }
    if (Array.isArray(v)) v.forEach((x) => walk(x, `${p}[]`));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, p ? `${p}.${p === 'variants' || p === 'contentModel' ? '*' : k}` : k);
  };
  walk(entry, '');
  return out;
};

// ---- allowances ------------------------------------------------------------------------------------
type Allowance = { file: string; text: string; reason: string };
const ALLOWED: Allowance[] = [
  {
    file: `${SKILL_DIR}/SKILL.md`,
    text: 'five seconds',
    reason: 'WCAG 2.2.2 (Pause, Stop, Hide): the threshold past which moving content needs a pause control. R8 cites the criterion; it is a limit a reader checks, not a timing to bind.',
  },
];

/** Splits findings into kept and admitted, counting each allowance's uses. Shared by the run and the self-check. */
export const admit = (findings: Finding[], allowed: Allowance[], used: Map<Allowance, number>): Finding[] =>
  findings.filter((f) => {
    const a = allowed.find((x) => x.file === f.file && x.text.toLowerCase() === f.text.toLowerCase());
    if (!a) return true;
    used.set(a, (used.get(a) ?? 0) + 1);
    return false;
  });

// ---- self-check: every shape still fires, through the live functions -----------------------------
const selfCheck = (): string[] => {
  const bad: string[] = [];
  const kinds = (s: string): string[] => scanLiterals(s, 'fixture').map((f) => f.kind);
  const fires: [string, string][] = [
    ['fades over 200ms', 'DURATION LITERAL'],
    ['a 0.3s fade', 'DURATION LITERAL'],
    ['transition: opacity .2s', 'DURATION LITERAL'],
    ['a delay of 150MS', 'DURATION LITERAL'],
    ['animation-timing-function: step-end', 'CURVE LITERAL'],
    ['step-start then hold', 'CURVE LITERAL'],
    ['transition: transform 200ms linear', 'CURVE LITERAL'],
    ['animation-timing-function: linear;', 'CURVE LITERAL'],
    ["{ easing: 'linear' }", 'CURVE LITERAL'],
    ['waits 1.5 s', 'DURATION LITERAL'],
    ['after two seconds', 'DURATION LITERAL'],
    ['for 300 milliseconds', 'DURATION LITERAL'],
    ['transition: opacity cubic-bezier(0.2, 0, 0, 1)', 'CURVE LITERAL'],
    ['steps(4, end)', 'CURVE LITERAL'],
    ['use ease-out here', 'CURVE LITERAL'],
    ['the curve [0.4, 0, 1, 1]', 'CURVE LITERAL'],
    ['stiffness: 700', 'SPRING LITERAL'],
    ['a damping ratio of 0.9', 'SPRING LITERAL'],
    ['bind `motion.duration-ms.200`', 'PRIMITIVE STEP'],
  ];
  for (const [sample, kind] of fires) if (!kinds(sample).includes(kind)) bad.push(`${kind} no longer fires on "${sample}"`);
  const clean = 'R11 starts `motion.stagger` apart on `motion.preset.fade`; WCAG 2.2.2; a 44px target; the easing role decelerates; #3484.';
  // Dotted versions stay out of the leading-dot arm (#3564): neither half of `v1.2s` is a duration.
  // #3592: `linear` as a token name, in the skill's list of shape names, and as an English word stays clean.
  const linearNames = 'spin on `motion.easing.linear`; | `motion.easing.*` | `linear`, `standard`, `decelerate` |; a linear bar fills; linear-progress';
  const noise = [...scanLiterals(clean, 'fixture'), ...scanLiterals('since v1.2s and 0.238.5s builds', 'fixture'), ...scanLiterals(linearNames, 'fixture')];
  if (noise.length) bad.push(`the clean sample fires: ${noise.map((f) => `${f.kind} "${f.text}"`).join(', ')}`);

  const brands = new Map([['a', new Set(['motion', 'motion.easing-role', 'motion.easing-role.enter'])], ['b', new Set(['motion', 'motion.easing-role', 'motion.easing-role.enter'])]]);
  if (scanPaths('`motion.easing-role.enter` and `motion.easing-role.*`', 'fixture', brands).findings.length) bad.push('a resolving path or family is reported as unresolved');
  if (!scanPaths('`motion.easing-role.arrive`', 'fixture', brands).findings.some((f) => f.kind === 'UNRESOLVED PATH')) bad.push('UNRESOLVED PATH no longer fires on a renamed role');
  const oneBrand = new Map([...brands, ['c', new Set(['motion'])]]);
  if (!scanPaths('`motion.easing-role.enter`', 'fixture', oneBrand).findings.some((f) => f.text.includes('missing in 1 of 3 brands'))) bad.push('a path missing in one brand of several resolves');
  if (scanPaths('`prism3-motion`, `lint-motion-literals.ts`, `motionPersonality.tempo`', 'fixture', brands).read) bad.push('a name that only contains "motion" is read as a token path');

  const rb = new Map([['a', new Map([['fast', 100], ['normal', 50]])], ['b', new Map([['fast', 50], ['normal', 50]])]]);
  const inverted = scanReducedOrder('**Reduced:** fades on `motion.duration-reduced.normal` opening and\n`motion.duration-reduced.fast` closing.', 'fixture', rb);
  if (!inverted.findings.some((f) => f.kind === 'REDUCED EXIT LONGER' && f.text.includes('a 100 > 50ms') && !f.text.includes('b '))) bad.push('REDUCED EXIT LONGER no longer fires on an exit that outlasts its entrance in one brand');
  const shared = scanReducedOrder('**Reduced:** fades on `motion.duration-reduced.normal` both ways.', 'fixture', rb);
  if (shared.findings.length || shared.pairs !== 1) bad.push('one reduced role both ways is not read as an ordered pair');
  if (scanReducedOrder('**Reduced:** fades on `motion.duration-reduced.fast` entering and `motion.duration-reduced.normal` leaving.', 'fixture', rb).findings.length) bad.push('an exit no longer than its entrance is reported');
  if (!scanReducedOrder('**Reduced:** fades on `motion.duration-reduced.normal` leaving.', 'fixture', rb).findings.some((f) => f.kind === 'REDUCED ORDER UNREAD')) bad.push('a reduced exit with no tagged entrance passes unread');
  const doc = { $schema: 'x', z: { motion: { 'duration-ms': { 50: { $value: '50ms' }, 100: { $value: { value: 0.1, unit: 's' } } }, 'duration-reduced': { normal: { $value: '{z.motion.duration-ms.50}' }, fast: { $value: '{z.motion.duration-ms.100}' } } } } };
  const ms = reducedMs(doc);
  if (ms.get('normal') !== 50 || ms.get('fast') !== 100) bad.push(`reducedMs does not follow aliases to the primitive (read ${JSON.stringify([...ms])})`);
  // #2857 phase 2: a preset's own reduced duration, and its exit half's, are read and ordered like a role's twin.
  const pdoc = { z: { motion: { 'duration-reduced': {}, preset: { fade: { 'duration-reduced': { $value: '80ms' }, exit: { 'duration-reduced': { $value: '100ms' } } } } } } };
  const pms = reducedMs(pdoc);
  if (pms.get('preset.fade') !== 80 || pms.get('preset.fade.exit') !== 100) bad.push(`reducedMs does not read a preset's reduced durations (read ${JSON.stringify([...pms])})`);
  const pinv = scanReducedOrder('**Reduced:** fades on `motion.preset.fade.duration-reduced` arriving and\n`motion.preset.fade.exit.duration-reduced` leaving.', 'fixture', new Map([['a', pms]]));
  if (!pinv.findings.some((f) => f.kind === 'REDUCED EXIT LONGER' && f.text.includes('motion.preset.fade.exit.duration-reduced'))) bad.push('REDUCED EXIT LONGER no longer fires on a preset exit half that outlasts its entrance');
  if (rolesIn('on motion.preset.surface.exit.duration-reduced and motion.duration-reduced.fast').join() !== 'fast,preset.surface.exit') bad.push('rolesIn does not read a preset\'s reduced duration');

  const para = '**Reduced:** fades only, on `motion.duration-reduced.normal` both ways. The height changes at once.';
  const agree = { id: 'x', motion: { reduceMotion: 'Under prefers-reduced-motion it fades only, on motion.duration-reduced.normal both ways, and the height changes at once.' } };
  if (scanDefReduced('R', para, agree).length) bad.push(`a def that agrees with its recipe is reported: ${scanDefReduced('R', para, agree).join('; ')}`);
  if (!scanDefReduced('R', para, { id: 'x', motion: { reduceMotion: 'It fades on motion.duration-reduced.fast.' } }).some((b) => b.startsWith('DEF REDUCED ROLES'))) bad.push('DEF REDUCED ROLES no longer fires on a def naming another reduced role');
  if (!scanDefReduced('R', para, { id: 'x', motion: { reduceMotion: 'It appears and goes instantly.' } }).some((b) => b.startsWith('DEF REDUCED DELETES'))) bad.push('DEF REDUCED DELETES no longer fires on a def that drops the fade');
  if (!scanDefReduced('R', para, { id: 'x', motion: {} }).some((b) => b.startsWith('DEF REDUCED MISSING'))) bad.push('DEF REDUCED MISSING no longer fires on a def with no reduced prose');
  const note = { id: 'x', motion: agree.motion, anatomy: { codeOnly: [{ description: 'motion — under prefers-reduced-motion both are instant.' }] } } as unknown as ComponentDef;
  if (!scanDefReduced('R', para, note).some((b) => b.includes('code-only note'))) bad.push('a code-only note that drops the fade under reduced motion passes');
  if (scanDefEnter('R', { id: 'x', motion: { enter: 'Fades in on motion.preset.fade.' } }).length || scanDefEnter('R', { id: 'x', motion: { enter: 'none (present on mount)' } }).length) bad.push('DEF ENTER UNNAMED fires on an entrance that names a token, or on one that is only "none"');
  if (!scanDefEnter('R', { id: 'x', motion: { enter: 'Fades in. Its space is reserved.' } }).some((b) => b.startsWith('DEF ENTER UNNAMED'))) bad.push('DEF ENTER UNNAMED no longer fires on an entrance in prose alone');
  if (!scanDefEnter('R', { id: 'x', motion: {} }).some((b) => b.startsWith('DEF ENTER UNNAMED'))) bad.push('DEF ENTER UNNAMED no longer fires on a def with no entrance');
  if (recipeReduced('### A\n\ntext\n\n**Reduced:** fades on `motion.duration-reduced.fast`.\n\n### B\n\nno reduced form').get('A') !== '**Reduced:** fades on `motion.duration-reduced.fast`.') bad.push('recipeReduced no longer reads a recipe\'s reduced paragraph');
  // #4740, #3486, #4528, #3665: the exit, delay, still and nested arms.
  const skillFix = '### R\n\n| collapses and fades, on `motion.preset.fade.exit`; panel on the `expand` preset; waits `motion.delay.show` |\n\n## Next\n\n`motion.duration.fast`';
  const sec = recipeSections(skillFix).get('R') ?? '';
  if (!sec.includes('motion.delay.show') || sec.includes('motion.duration.fast')) bad.push('recipeSections no longer reads a recipe section, or reads past the next ## heading');
  if (scanDefExit('R', sec, { id: 'x', motion: { exit: 'Fades on motion.preset.fade.exit; the panel eases closed on motion.preset.expand.' } }).length) bad.push('DEF EXIT OFF-RECIPE fires on an exit the recipe binds');
  if (!scanDefExit('R', sec, { id: 'x', motion: { exit: 'Fades on motion.duration.fast with motion.easing-role.exit.' } }).some((b) => b.startsWith('DEF EXIT OFF-RECIPE: x\'s motion.exit names motion.duration.fast'))) bad.push('DEF EXIT OFF-RECIPE no longer fires on an exit naming a step the recipe does not bind');
  if (scanDefDelays('R', sec, { id: 'x', motion: { enter: 'After motion.delay.show it fades in.' } }).length) bad.push('DEF DELAY UNNAMED fires on a def that names the delay');
  if (!scanDefDelays('R', sec, { id: 'x', motion: { enter: 'After `delay` it fades in.' } }).some((b) => b.startsWith('DEF DELAY UNNAMED'))) bad.push('DEF DELAY UNNAMED no longer fires on a def that leaves the delay unnamed');
  // #4973: the recipe's delays against RECIPE_DELAYS, both ways.
  const spin = '### Spinner, delayed show\n\n| waits | `motion.delay.show` |\n| stays | `motion.delay.min-show` |\n';
  if (scanRecipeDelays('Spinner, delayed show', recipeSections(spin).get('Spinner, delayed show') ?? '').length) bad.push('RECIPE DELAY UNBOUND or UNTYPED fires on a recipe binding exactly its typed delays');
  if (!scanRecipeDelays('Spinner, delayed show', '| waits | `motion.delay.show` |').some((b) => b.startsWith('RECIPE DELAY UNBOUND') && b.includes('motion.delay.min-show'))) bad.push('RECIPE DELAY UNBOUND no longer fires on a recipe that drops a typed delay');
  if (!scanRecipeDelays('Dialog', '| waits | `motion.delay.show` |').some((b) => b.startsWith('RECIPE DELAY UNTYPED'))) bad.push('RECIPE DELAY UNTYPED no longer fires on a recipe binding a delay RECIPE_DELAYS does not type');
  if (scanDefStill('F', { id: 'x', motion: { enter: 'None. It appears at once.', exit: 'None.', reduceMotion: 'The same.' } }).length) bad.push('a still def that agrees with its recipe is reported');
  if (!scanDefStill('F', { id: 'x' }).some((b) => b.startsWith('DEF MOTION MISSING'))) bad.push('DEF MOTION MISSING no longer fires on a still def with no motion field');
  if (!scanDefStill('F', { id: 'x', motion: { enter: 'Fades in on motion.preset.fade.', exit: 'None.', reduceMotion: 'The same.' } }).some((b) => b.startsWith('DEF STILL ANIMATES'))) bad.push('DEF STILL ANIMATES no longer fires on a still def that binds a token');
  if (scanDefNested({ id: 'r', motion: { patterns: ['a/b'] } }, { id: 'c', motion: { patterns: ['a/b'] } }).length) bad.push('DEF NESTED PATTERNS fires on a row naming its control\'s patterns');
  if (!scanDefNested({ id: 'r', motion: { enter: 'none' } }, { id: 'c', motion: { patterns: ['a/b'] } }).some((b) => b.startsWith('DEF NESTED PATTERNS'))) bad.push('DEF NESTED PATTERNS no longer fires on a row that drops its control\'s patterns');

  // #4939: the recipes against R3.
  const r3 = '### R\n\n| Track | Enter | Exit |\n|---|---|---|\n| Dot | fades in, on the `fade` preset | fades out, on `motion.preset.fade.exit` |\n| Count | only the number changes, on `motion.duration.normal` | — |\n\n**Reduced:** fades on `motion.preset.fade.duration-reduced` and `motion.preset.fade.exit.duration-reduced`.';
  const r3sec = recipeSections(r3).get('R') ?? '', r3red = recipeReduced(r3).get('R') ?? '', fx = new Set(['fade']);
  const r3ok = scanRecipeExit('R', r3sec, r3red, fx);
  if (r3ok.bad.length || r3ok.rows !== 1) bad.push(`a recipe that leaves on its preset's exit half is reported, or its rows misread: ${JSON.stringify(r3ok)}`);
  if (!scanRecipeExit('R', r3sec.replace('`motion.preset.fade.exit`', '`motion.duration.fast` with `motion.easing-role.exit`'), r3red, fx).bad.some((b) => b.startsWith('RECIPE EXIT OFF-PRESET: the "R" recipe\'s Dot exit names motion.duration.fast and motion.easing-role.exit'))) bad.push('RECIPE EXIT OFF-PRESET no longer fires on an exit on a step and a role beside a preset entrance');
  if (!scanRecipeExit('R', r3sec, r3red.replace('`motion.preset.fade.exit.duration-reduced`', '`motion.duration-reduced.normal`'), fx).bad.some((b) => b.startsWith('RECIPE REDUCED OFF-PRESET'))) bad.push('RECIPE REDUCED OFF-PRESET no longer fires on a reduced form that leaves off the preset');
  if (scanRecipeExit('R', r3sec.replace('`motion.preset.fade.exit`', '`motion.duration.fast`'), r3red, new Set()).bad.length) bad.push('RECIPE EXIT OFF-PRESET fires where the entrance preset carries no exit half');
  // A row on another track's preset, read by reference (the Dialog's panels on the backdrop's preset).
  const r3p = '### P\n\n| Track | Enter | Exit |\n|---|---|---|\n| Backdrop | opacity, on `motion.preset.surface` | opacity, on `motion.preset.surface.exit` |\n| Panel, centered | scales up, on the backdrop\'s preset | the reverse, on the backdrop\'s preset |\n\n**Reduced:** fades on `motion.preset.surface.duration-reduced` and `motion.preset.surface.exit.duration-reduced`.';
  const r3psec = recipeSections(r3p).get('P') ?? '', r3pred = recipeReduced(r3p).get('P') ?? '', sx = new Set(['surface']);
  const r3pok = scanRecipeExit('P', r3psec, r3pred, sx);
  if (r3pok.bad.length || r3pok.rows !== 2) bad.push(`a row on the backdrop's preset is reported, or not read by reference: ${JSON.stringify(r3pok)}`);
  if (!scanRecipeExit('P', r3psec.replace('the reverse, on the backdrop\'s preset', 'the reverse, on `motion.duration.fast` with `motion.easing-role.exit`'), r3pred, sx).bad.some((b) => b.startsWith('RECIPE EXIT OFF-PRESET: the "P" recipe\'s Panel, centered exit names motion.duration.fast and motion.easing-role.exit; its entrance plays on the `surface` preset'))) bad.push('RECIPE EXIT OFF-PRESET no longer fires on a panel row that plays on the backdrop\'s preset');
  if (!scanRecipeExit('P', r3psec.replace('the reverse, on the backdrop\'s preset', 'the reverse'), r3pred, sx).bad.some((b) => b.startsWith('RECIPE EXIT UNBOUND: the "P" recipe\'s Panel, centered exit'))) bad.push('RECIPE EXIT UNBOUND no longer fires on a by-reference row whose exit binds nothing');
  if (!scanRecipeExit('R', r3sec.replace('fades out, on `motion.preset.fade.exit`', 'fades out'), r3red, fx).bad.some((b) => b.startsWith('RECIPE EXIT UNBOUND: the "R" recipe\'s Dot exit binds no preset exit half'))) bad.push('RECIPE EXIT UNBOUND no longer fires on an exit naming no token');
  if (!scanRecipeExit('P', r3psec.replace('scales up, on the backdrop\'s preset', 'scales up, on the scrim\'s preset'), r3pred, sx).bad.some((b) => b.startsWith('RECIPE TRACK UNRESOLVED'))) bad.push('RECIPE TRACK UNRESOLVED no longer fires on a reference to no track in the table');
  if (recipeExitRows('| Track | On a change |\n|---|---|\n| Box | fades on `motion.duration.fast` |').length) bad.push('recipeExitRows reads a table with no exit column');

  // #4769: the decided arm.
  const dec: Decided = { patterns: ['a/b'], enter: ['motion.preset.pop'], scaleOf: 'p' };
  if (scanDefDecided({ id: 'x', motion: { patterns: ['a/b'], enter: 'Scales up from 95% on motion.preset.pop.' } }, dec, 0.95).length) bad.push('the decided arm reports a def that agrees with its decision');
  if (!scanDefDecided({ id: 'x', motion: { enter: 'Scales up from 95% on motion.preset.pop.' } }, dec, 0.95).some((b) => b.startsWith('DEF DECIDED PATTERNS'))) bad.push('DEF DECIDED PATTERNS no longer fires on a def that drops its patterns');
  if (!scanDefDecided({ id: 'x', motion: { patterns: ['a/b'], enter: 'Scales up from 95% as it fades in.' } }, dec, 0.95).some((b) => b.startsWith('DEF DECIDED UNNAMED'))) bad.push('DEF DECIDED UNNAMED no longer fires on an entrance in prose');
  if (!scanDefDecided({ id: 'x', motion: { patterns: ['a/b'], enter: 'Scales up from 90% on motion.preset.pop.' } }, dec, 0.95).some((b) => b.startsWith('DEF DECIDED SCALE'))) bad.push('DEF DECIDED SCALE no longer fires on a start scale of its own');
  if (!scanDefDecided({ id: 'x', motion: { patterns: ['a/b'], enter: 'Fades in on motion.preset.pop.' } }, dec, 0.95).some((b) => b.startsWith('DEF DECIDED SCALE'))) bad.push('DEF DECIDED SCALE no longer fires on prose that names no start scale');
  // #4955: the unscaled part, typed by hand.
  const uns: Decided = { unscaled: ['check mark'] };
  if (scanDefDecided({ id: 'x', motion: { enter: 'It scales up from 95%. On selection, the check mark fades in, with no scale.' } }, uns).length) bad.push('DEF DECIDED UNSCALED fires on a check mark that fades in, beside a sentence that scales something else');
  if (!scanDefDecided({ id: 'x', motion: { enter: 'On selection, the tint crossfades and the check mark scales in.' } }, uns).some((b) => b.startsWith('DEF DECIDED UNSCALED'))) bad.push('DEF DECIDED UNSCALED no longer fires on a check mark that scales in');
  if (!scanDefDecided({ id: 'x', motion: { reduceMotion: 'The check mark is scaled from 90%.' } }, uns).some((b) => b.startsWith('DEF DECIDED UNSCALED'))) bad.push('DEF DECIDED UNSCALED no longer reads motion.reduceMotion');

  const defFix = { id: 'x', motion: { enter: 'Fades in over `motion.duration.fast`.' }, anatomy: { codeOnly: [{ description: 'motion — the slide is 0ms under reduced motion.' }, { description: 'timing — closes after 6000ms.' }] } } as unknown as ComponentDef;
  const defClean = scanDefLiterals(defFix);
  if (defClean.read !== 2 || defClean.findings.length !== 1 || !defClean.findings[0].kind.startsWith('DURATION LITERAL (code-only note 1)')) bad.push(`scanDefLiterals reads ${defClean.read} texts and finds ${JSON.stringify(defClean.findings.map((f) => f.kind))}; want 2 texts (the enter field and the note that names motion) and one DURATION LITERAL in note 1`);
  const defBrands = new Map([['a', new Set(['motion.preset', 'motion.preset.fade', 'motion.duration-reduced'])], ['b', new Set(['motion.preset', 'motion.preset.fade', 'motion.duration-reduced'])]]);
  const resolving = scanDefPaths({ id: 'x', motion: { enter: 'Fades in on motion.preset.fade.', reduceMotion: 'Fades on motion.duration-reduced.* under prefers-reduced-motion.' } }, defBrands);
  if (resolving.findings.length || resolving.read !== 2 || resolving.resolved !== 2) bad.push(`scanDefPaths on two resolving names reads ${resolving.read}, resolves ${resolving.resolved} and finds ${JSON.stringify(resolving.findings)}; want 2, 2 and none`);
  const typo = scanDefPaths({ id: 'x', motion: { enter: 'Fades in on motion.preset.fade.' }, anatomy: { codeOnly: [{ description: 'motion — leaves on motion.preset.fdae.' }] } } as unknown as ComponentDef, defBrands);
  if (!typo.findings.some((f) => f.kind === 'DEF UNRESOLVED PATH (code-only note 1)' && f.file === 'def:x' && f.text.startsWith('motion.preset.fdae (missing in 2 of 2 brands)')) || typo.resolved !== 1) bad.push(`DEF UNRESOLVED PATH no longer fires, by def and field, on a misspelled name in a def (found ${JSON.stringify(typo.findings)})`);
  if (scanDefPaths({ id: 'x', motion: { enter: 'Fades in on motion.preset.fade.' } }, new Map()).resolved) bad.push('scanDefPaths counts a name as resolved with no brand to resolve it in');
  // #4775: a def field's name is not a token, whether camel-case (`motion.reduceMotion`, once read as `motion.reduce`) or not.
  const fieldNames = scanPaths('Set `motion.reduceMotion`, `motion.enter`, `motion.exit` and motion.patterns; the motion.reduceMotion field.', 'fixture', brands);
  if (fieldNames.read || fieldNames.findings.length) bad.push(`a def field name is read as a token path (read ${fieldNames.read}, found ${JSON.stringify(fieldNames.findings.map((f) => f.text))})`);
  // #4775: a token cited as its custom property resolves through the brand's path set, and a misspelled one fails.
  const cssBrands = new Map([['a', new Set(['motion.duration', 'motion.duration.fast', 'motion.duration-reduced.fast'])]]);
  const css = scanPaths('opacity var(--motion-duration-fast), and var(--motion-duration-reduced-fast) under reduced motion', 'fixture', cssBrands);
  if (css.read !== 2 || css.findings.length) bad.push(`a resolving var(--motion-…) is not read, or is reported (read ${css.read}, found ${JSON.stringify(css.findings)})`);
  if (!scanPaths('var(--motion-duration-fsat)', 'fixture', cssBrands).findings.some((f) => f.kind === 'UNRESOLVED PATH' && f.text.startsWith('--motion-duration-fsat'))) bad.push('UNRESOLVED PATH no longer fires on a misspelled var(--motion-…)');
  // #4775: the shipped fields outside the motion prose are read, labeled by their concrete path; `notes.*` is not.
  const wide = scanDefPaths({ id: 'x', props: [{ name: 'a', type: 'number', description: 'none' }, { name: 'delay', type: 'number', description: 'Defaults to motion.preset.fdae.' }], docs: { usage: 'u', implementation: ['Fade on `motion.preset.fade`.'] }, notes: { unverified: ['motion.preset.nope'] } } as unknown as DefLike, defBrands);
  if (wide.read !== 2 || wide.findings.length !== 1 || wide.findings[0].kind !== 'DEF UNRESOLVED PATH (props[1].description)') bad.push(`scanDefPaths over props and docs reads ${wide.read} names and finds ${JSON.stringify(wide.findings.map((f) => f.kind))}; want 2 (notes.* unread) and one DEF UNRESOLVED PATH (props[1].description)`);
  if (wide.perField.get('docs.implementation[]') !== 1 || wide.perField.get('props[].description') !== 2 || wide.perField.has('notes.unverified[]')) bad.push(`scanDefPaths counts texts per field as ${JSON.stringify([...wide.perField])}`);
  if (fieldTexts({ anatomy: { parts: { a: { note: 'n' }, b: {} } } }, 'anatomy.parts.*.note').map(([l]) => l).join() !== 'anatomy.parts.a.note') bad.push('fieldTexts no longer walks a `*` key');
  if ([...shippedStringFields({ id: 'x', props: [{ description: 'd', values: ['a'] }], variants: { size: { kind: 'authoring' } }, required: false })].join() !== 'id,props[].description,props[].values[],variants.*.kind') bad.push('shippedStringFields no longer spells an entry\'s string fields as typed fields');
  if (!scanDefLiterals({ id: 'x', motion: { enter: 'Fades in over 200ms.' } }).findings.some((f) => f.kind === 'DURATION LITERAL (motion.enter)' && f.file === 'def:x')) bad.push('DURATION LITERAL no longer fires on a number in a def\'s motion.enter');

  const allow: Allowance[] = [{ file: 'fixture', text: 'five seconds', reason: 'fixture' }];
  const used = new Map<Allowance, number>();
  if (admit(scanLiterals('for more than five seconds', 'fixture'), allow, used).length || used.get(allow[0]) !== 1) bad.push('an exact allowance does not admit its text');
  if (!admit(scanLiterals('for more than six seconds', 'fixture'), allow, new Map()).length) bad.push('an allowance admits text it does not name');
  if (!admit(scanLiterals('for more than five seconds', 'other'), allow, new Map()).length) bad.push('an allowance admits its text in a file it does not name');
  return bad;
};

// ---- the run ---------------------------------------------------------------------------------------
const failures: string[] = [];
for (const b of selfCheck()) failures.push(`SELF-CHECK: ${b}`);

const files: string[] = [];
const walk = (dir: string): void => {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) walk(p);
    else files.push(relative(repo, p));
  }
};
if (existsSync(join(repo, SKILL_DIR))) walk(join(repo, SKILL_DIR));
if (!files.includes(`${SKILL_DIR}/SKILL.md`)) failures.push(`REPRESENTED: ${SKILL_DIR}/SKILL.md is missing, so the skill the gate exists for is not scanned`);

const brandFiles = existsSync(OUT) ? readdirSync(OUT).filter((f) => /^[a-z0-9-]+\.tokens\.json$/.test(f) && !f.includes('.base.') && !f.includes('.overlay.')) : [];
const brands = new Map(brandFiles.map((f) => [f.replace('.tokens.json', ''), pathsOf(JSON.parse(readFileSync(join(OUT, f), 'utf8')))]));
if (!brands.size) failures.push('REPRESENTED: no out/<brand>.tokens.json was found, so no path can resolve');
for (const [b, set] of brands) if (!set.has('motion.easing-role')) failures.push(`REPRESENTED: ${b}.tokens.json has no motion.easing-role family; the tree's shape moved and this gate reads the wrong level`);

const reducedBrands = new Map(brandFiles.map((f) => [f.replace('.tokens.json', ''), reducedMs(JSON.parse(readFileSync(join(OUT, f), 'utf8')))]));
for (const [b, roles] of reducedBrands) if (roles.size < 6) failures.push(`REPRESENTED: ${b}.tokens.json yields ${roles.size} motion.duration-reduced roles, under 6; half 3 reads the wrong level`);

const used = new Map<Allowance, number>();
let literalsAdmitted = 0, pathsRead = 0, reducedParas = 0, reducedPairs = 0;
for (const f of files) {
  const text = readFileSync(join(repo, f), 'utf8');
  const lit = scanLiterals(text, f);
  const kept = admit(lit, ALLOWED, used);
  literalsAdmitted += lit.length - kept.length;
  const res = scanPaths(text, f, brands);
  pathsRead += res.read;
  const ord = scanReducedOrder(text, f, reducedBrands);
  reducedParas += ord.paragraphs;
  reducedPairs += ord.pairs;
  for (const x of [...kept, ...res.findings, ...ord.findings]) failures.push(`${x.kind}: ${x.file}:${x.line} "${x.text}"`);
}
// Half 4: each def's reduced prose against its recipe.
let defsRead = 0;
{
  const skillPath = join(repo, SKILL_DIR, 'SKILL.md');
  const recipes = existsSync(skillPath) ? recipeReduced(readFileSync(skillPath, 'utf8')) : new Map<string, string>();
  const sections = existsSync(skillPath) ? recipeSections(readFileSync(skillPath, 'utf8')) : new Map<string, string>();
  for (const [recipe, ids] of Object.entries(RECIPE_DEFS)) {
    const para = recipes.get(recipe);
    if (!para) { failures.push(`REPRESENTED: the skill has no "### ${recipe}" recipe with a **Reduced:** form, and RECIPE_DEFS maps defs to it`); continue; }
    for (const id of ids) {
      const def = componentDefs.find((d) => d.id === id);
      if (!def) { failures.push(`REPRESENTED: no def "${id}" in the registry, and RECIPE_DEFS maps it to "${recipe}"`); continue; }
      defsRead++;
      failures.push(...scanDefReduced(recipe, para, def));
      failures.push(...scanDefEnter(recipe, def));
      const section = sections.get(recipe) ?? '';
      failures.push(...scanDefExit(recipe, section, def));
      failures.push(...scanDefDelays(recipe, section, def));
    }
  }
}
// Half 4e: every recipe against R3 (#4939). The presets that carry an exit half are read from the emission: a preset
// counts when every brand emits its `.exit`.
let recipeExitRowsRead = 0, recipeDelaysRead = 0;
{
  const skillPath = join(repo, SKILL_DIR, 'SKILL.md');
  const skill = existsSync(skillPath) ? readFileSync(skillPath, 'utf8') : '';
  const presets = new Set([...brands.values()].flatMap((set) => [...set].map((n) => /^motion\.preset\.([a-z0-9-]+)\.exit$/.exec(n)?.[1]).filter((x): x is string => !!x)));
  const withExit = new Set([...presets].filter((p) => [...brands.values()].every((set) => set.has(`motion.preset.${p}.exit`))));
  if (brands.size && !withExit.size) failures.push('REPRESENTED: no brand emits a motion.preset.<name>.exit half, so the recipes cannot be read against R3');
  const reduced = recipeReduced(skill);
  for (const [recipe, section] of recipeSections(skill)) {
    const res = scanRecipeExit(recipe, section, reduced.get(recipe) ?? '', withExit);
    recipeExitRowsRead += res.rows;
    failures.push(...res.bad);
    // Half 4f (#4973): the recipe's delays against the typed list.
    failures.push(...scanRecipeDelays(recipe, section));
    if (RECIPE_DELAYS[recipe]) recipeDelaysRead++;
  }
  for (const recipe of Object.keys(RECIPE_DELAYS)) if (!recipeSections(skill).has(recipe)) failures.push(`REPRESENTED: the skill has no "### ${recipe}" recipe, and RECIPE_DELAYS types delays for it`);
}
// Halves 4b and 4c: a still recipe's defs (#4528), and a row against its nested control (#3665).
let stillRead = 0, nestedRead = 0;
{
  const skillPath = join(repo, SKILL_DIR, 'SKILL.md');
  const sections = existsSync(skillPath) ? recipeSections(readFileSync(skillPath, 'utf8')) : new Map<string, string>();
  for (const [recipe, ids] of Object.entries(STILL_DEFS)) {
    if (!sections.has(recipe)) { failures.push(`REPRESENTED: the skill has no "### ${recipe}" recipe, and STILL_DEFS maps defs to it`); continue; }
    for (const id of ids) {
      const def = componentDefs.find((d) => d.id === id);
      if (!def) { failures.push(`REPRESENTED: no def "${id}" in the registry, and STILL_DEFS maps it to "${recipe}"`); continue; }
      stillRead++;
      failures.push(...scanDefStill(recipe, def));
    }
  }
  for (const [rowId, controlId] of Object.entries(NESTED_MOTION)) {
    const row = componentDefs.find((d) => d.id === rowId), control = componentDefs.find((d) => d.id === controlId);
    if (!row || !control) { failures.push(`REPRESENTED: NESTED_MOTION maps "${rowId}" to "${controlId}", and the registry lacks ${!row ? rowId : controlId}`); continue; }
    nestedRead++;
    failures.push(...scanDefNested(row, control));
  }
}
// Half 4d: the defs an owner decision binds outside the recipes (#4769).
let decidedRead = 0;
for (const [id, want] of Object.entries(DECIDED_DEFS)) {
  const def = componentDefs.find((d) => d.id === id);
  if (!def) { failures.push(`REPRESENTED: no def "${id}" in the registry, and DECIDED_DEFS names it`); continue; }
  decidedRead++;
  const scale = want.scaleOf ? MOTION_PATTERNS.find((p) => p.name === want.scaleOf)?.tracks.find((t) => t.transform === 'scale')?.scale : undefined;
  failures.push(...scanDefDecided(def, want, scale));
}
// Half 6: the loops that stop under reduced motion, in the defs and in R7 (#4328).
let loopsRead = 0;
{
  const skillPath = join(repo, SKILL_DIR, 'SKILL.md');
  const r7 = existsSync(skillPath) ? ruleR7(readFileSync(skillPath, 'utf8')) : undefined;
  if (!r7) failures.push('REPRESENTED: the skill has no **R7.** rule ahead of **R8.**, and STOPPED_LOOPS needs it to name each loop that stops');
  else for (const id of STOPPED_LOOPS) {
    const def = componentDefs.find((d) => d.id === id);
    if (!def) { failures.push(`REPRESENTED: no def "${id}" in the registry, and STOPPED_LOOPS lists it`); continue; }
    loopsRead++;
    failures.push(...scanLoopException(r7, def));
  }
}
// Half 1 over the defs (#4174) and half 5 (#4745): every registered def's motion prose.
let defTextsRead = 0, defNamesRead = 0, defNamesResolved = 0;
const resolvingDefs = new Set<string>();
const fieldTextsRead = new Map<string, number>();
for (const def of componentDefs) {
  const { findings, read } = scanDefLiterals(def);
  defTextsRead += read;
  for (const x of admit(findings, ALLOWED, used)) failures.push(`${x.kind}: ${x.file} "${x.text}"`);
  const res = scanDefPaths(def, brands);
  defNamesRead += res.read;
  defNamesResolved += res.resolved;
  for (const [f, n] of res.perField) fieldTextsRead.set(f, (fieldTextsRead.get(f) ?? 0) + n);
  if (res.resolved) resolvingDefs.add(def.id);
  for (const x of res.findings) failures.push(`${x.kind}: ${x.file} "${x.text}"`);
}
// #4775: each typed shipped field was read in at least one def, so a field whose walk stopped reaching it fails by name.
for (const f of SHIPPED_FIELDS) if (!fieldTextsRead.get(f)) failures.push(`REPRESENTED: half 5 read no text at ${f} in any of ${componentDefs.length} defs; SHIPPED_FIELDS names it, so the walk is not reaching it`);
// #4775 COVERAGE: every string field the committed components.ai.json ships is scanned or excluded by name.
{
  const aiPath = join(OUT, 'components', 'components.ai.json');
  const entries = existsSync(aiPath) ? Object.values((JSON.parse(readFileSync(aiPath, 'utf8')) as { components?: Record<string, unknown> }).components ?? {}) : [];
  if (!entries.length) failures.push('REPRESENTED: out/components/components.ai.json has no components, so no shipped field can be checked against SHIPPED_FIELDS');
  const shipped = new Map<string, number>();
  for (const e of entries) for (const f of shippedStringFields(e)) shipped.set(f, (shipped.get(f) ?? 0) + 1);
  for (const [f, n] of shipped) if (!SHIPPED_FIELDS.includes(f) && !(f in NOT_PROSE)) failures.push(`COVERAGE: components.ai.json ships ${f} (in ${n} defs), which SHIPPED_FIELDS does not scan and NOT_PROSE does not exclude`);
  for (const f of SHIPPED_FIELDS) if (f in NOT_PROSE) failures.push(`COVERAGE: ${f} is both scanned and excluded as not prose`);
}
// The field-name skip cannot hide a token: no brand emits a def field's name as a path.
for (const [b, set] of brands) for (const n of DEF_FIELD_NAMES) if (set.has(n)) failures.push(`FIELD NAME IS A TOKEN: ${b}.tokens.json emits ${n}, which the path scan skips as a def field name`);
// Half 5 is represented: each governed def cites a name that resolves, and the scan reached the registry's names.
for (const [recipe, ids] of Object.entries(RECIPE_DEFS)) for (const id of ids) {
  if (componentDefs.some((d) => d.id === id) && !resolvingDefs.has(id)) failures.push(`REPRESENTED: ${id}, governed by the "${recipe}" recipe, cites no motion.* name that resolves in every brand, so half 5 resolved nothing for it`);
}
// A floor on def names read: 240 motion.* names across 44 defs (2026-12-02, #4775: 213 in the motion prose, 3 in props and
// docs, 24 spelled `var(--motion-…)`), so a scan reading a handful has stopped reaching them. Raised from 150 by hand.
const MIN_DEF_NAMES = 200;
if (defNamesRead < MIN_DEF_NAMES) failures.push(`REPRESENTED: read ${defNamesRead} motion.* names in the defs' shipped fields and motion code-only notes, under the floor of ${MIN_DEF_NAMES}; half 5 is not reaching the registry`);
// A floor on def texts read: 200 texts across the defs carry motion prose (2026-11-19), so a scan reading a handful has stopped reaching them.
const MIN_DEF_TEXTS = 150;
if (defTextsRead < MIN_DEF_TEXTS) failures.push(`REPRESENTED: read ${defTextsRead} def motion texts, under the floor of ${MIN_DEF_TEXTS}; the def scan is not reaching the registry`);
for (const a of ALLOWED) if (!used.get(a)) failures.push(`STALE ALLOWANCE: "${a.text}" in ${a.file} matches nothing. Remove it from ALLOWED`);
// A floor on names read: the skill binds every rule and recipe to tokens, so a scan that reads a handful
// has stopped reaching the text (a PATH regex that rotted reads zero and finds nothing to fail).
const MIN_PATHS = 40;
if (files.length && pathsRead < MIN_PATHS) failures.push(`REPRESENTED: read ${pathsRead} motion.* names, under the floor of ${MIN_PATHS}; the path scan is not reaching the skill`);
// Floors for half 3: five recipes carry a `**Reduced:**` form, and the accordion and the toast and banner
// each name a reduced role per direction. A parse that reads fewer has stopped reaching them.
const MIN_REDUCED_PARAS = 5, MIN_REDUCED_PAIRS = 2;
/** Half 4e's floor (#4939): the table rows whose entrance plays on a preset with an exit half: 8 (2026-12-05), the
 *  Dialog's backdrop, its three panels (on the backdrop's preset, read by reference) and its content, the toast, the
 *  banner and the badge's count or dot. Under it, the parse stopped reaching them. */
const MIN_RECIPE_EXIT_ROWS = 8;
if (files.length && recipeExitRowsRead < MIN_RECIPE_EXIT_ROWS) failures.push(`REPRESENTED: read ${recipeExitRowsRead} recipe rows whose entrance plays on a preset with an exit half, under the floor of ${MIN_RECIPE_EXIT_ROWS}; the recipe-against-R3 check is not reaching the tables`);
if (files.length && reducedParas < MIN_REDUCED_PARAS) failures.push(`REPRESENTED: read ${reducedParas} **Reduced:** forms, under the floor of ${MIN_REDUCED_PARAS}`);
if (files.length && reducedPairs < MIN_REDUCED_PAIRS) failures.push(`REPRESENTED: read ${reducedPairs} reduced enter/exit pairs, under the floor of ${MIN_REDUCED_PAIRS}; the reduced-order check is not reaching the recipes`);

if (failures.length) {
  console.error(`❌ motion literals: ${failures.length} failure(s)`);
  for (const f of failures) console.error(`  ✗ ${f}`);
  process.exit(1);
}
console.log(`✅ motion literals: ${files.length} file(s) under ${SKILL_DIR}; 0 duration, curve or spring literals (${literalsAdmitted} admitted by ${ALLOWED.length} allowance(s)); ${pathsRead} motion.* names, each resolving in all ${brands.size} brands; ${reducedPairs} reduced enter/exit pair(s) in ${reducedParas} reduced form(s), no exit longer than its entrance; ${defsRead} def(s) whose reduced prose agrees with its recipe, whose entrance names a token, and whose exit and delays are the recipe's; ${recipeExitRowsRead} recipe row(s) leaving on their entrance preset's exit half (R3); ${recipeDelaysRead} recipe(s) binding exactly their typed delays; ${stillRead} still def(s) that bind no motion token; ${nestedRead} row(s) naming their nested control's patterns; ${decidedRead} def(s) naming what their owner decision binds; ${loopsRead} loop(s) that stop under reduced motion, said in the def and in R7; ${defTextsRead} def motion text(s) with no literal; ${defNamesResolved} of ${defNamesRead} motion.* name(s) cited in ${resolvingDefs.size} def(s) across ${SHIPPED_FIELDS.length} shipped field(s) and the motion code-only notes, each resolving in all ${brands.size} brands`);
