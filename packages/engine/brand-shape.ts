/**
 * THE TYPE OF EVERY BRAND FIELD, checked once, first, in `brandTheme`. Pure: it reaches the plugin and studio bundles,
 * and carries no `node:` import.
 *
 * WHY HERE. The published contract, `schema/theme-schema.json`, is read from disk by `emit-dtcg.ts`, so the CLI and the
 * MCP server hold it and the hosts that bundle the engine don't: a brand opened in Studio, or stored in a Figma file,
 * reached the engine and then the screen with its types unread. Every route calls `brandTheme`, so the types are held
 * here. Ranges, enums, names and references stay with the checks that already refuse them by name.
 *
 * WHAT HOLDS THIS TABLE (docs/34). `test.ts`'s `brand types` arm walks the schema, puts each wrong type at each field, and
 * expects a refusal that names the field: the schema is the oracle, and this table is never derived from it. A field some
 * other check already refuses, whatever its type, is `any` here.
 *
 * TWO READINGS OF ONE TABLE (#6059). `assertBrandTypes` holds the types, for every brand, and leaves a name it doesn't know
 * alone, so a brand a later build saved still opens. `assertBrandSettings` also refuses that name, and the few choices and
 * limits no other check refuses. It is for a design.md being imported, where a misspelled setting would otherwise do
 * nothing without a word. `test.ts`'s `brand settings` arm holds both against the schema.
 */
import { nearest } from './nearest';

/** What a value may be. A name is a plain type. `[x]` is a list of `x`. `{ or: [...] }` is any one of them. Otherwise an
 *  object: a key ending in `*` is required, `*` alone is every key not named, and a key named by neither is one Prism3 doesn't
 *  have. `unless` names a key that is required until one of the keys listed for it is set. `one` (the choices a field takes) and `min` (a number's limits) are read by `assertBrandSettings` only. */
type Plain = 'text' | 'number' | 'true or false' | 'null' | 'any';
type Limits = { readonly min: number; readonly max?: number; readonly whole?: true };
type Choice = { readonly one: ReadonlyArray<string | number> };
type Shape = Plain | Choice | Limits | readonly [Shape] | { readonly or: readonly Shape[] } | { readonly fields: Readonly<Record<string, Shape>>; readonly called?: string; readonly unless?: Readonly<Record<string, readonly string[]>> };

const T = 'text', N = 'number', B = 'true or false', ANY = 'any';
const o = (fields: Record<string, Shape>): Shape => ({ fields });
const or = (...shapes: Shape[]): Shape => ({ or: shapes });
const every = (s: Shape): Shape => o({ '*': s });
/** The same shape at each of the names. */
const each = (names: string, s: Shape): Record<string, Shape> => Object.fromEntries(names.split(' ').map((k) => [k, s]));
const UP: Limits = { min: 0 }, UNIT: Limits = { min: 0, max: 1 }, COUNT: Limits = { min: 1, whole: true };
/** Names another check holds, or a map whose names are the brand's own. */
const OPEN = every(ANY);

const GROUPS = 'display title body label caption eyebrow code', WEIGHTS = 'subtle default emphasis strong max';
const GROUP: Shape = { one: GROUPS.split(' ') }, WEIGHT: Shape = { one: WEIGHTS.split(' ') };
const byGroup = (s: Shape): Shape => o(each(GROUPS, s)), byWeight = (s: Shape): Shape => o(each(WEIGHTS, s));
const LADDER: Shape = { one: [1, 1.05, 1.1, 1.15, 1.2, 1.25, 1.3, 1.4, 1.45, 1.5, 1.55, 1.6, 1.65, 1.75, 2] };
const EASINGS = o(each('default enter exit emphasized', T));
const LINE_HEIGHTS = o(each('tight snug compact cozy normal relaxed loose', N)), LETTER_SPACINGS = o(each('tighter tight snug normal wide wider', N));

/** A color: hex anchors are OKLCH by the time this runs (`resolveHexAnchors`). */
const COLOR: Shape = { fields: { 'l*': UNIT, 'c*': UP, 'h*': N }, called: 'a hex color, or an object with l, c and h' };
const STATUS = o({ l: UNIT, c: UP, 'h*': N, 'chroma*': UP });
const FACE = or(T, [T]);
const FAMILIES = each('display title body label caption eyebrow', FACE);
const STEP = or(T, N, o({ 'palette*': T, 'step*': N }));

/** Four fields take a wrong type here because a check past this one names it better: a surface's `floorStep` lists the steps, a
 *  preset's and a pattern's slots list their choices, a breakpoint names the one before it, and a curve says it is four numbers,
 *  in the words Studio's curve editor gives first. */
const BRAND = o({
  id: T, name: T, root: T,
  modes: [T],
  customModes: [o({ 'name*': T, 'base*': T, brand: T, brandName: T })],
  overrides: every(every(o({ palette: T, step: T }))),
  modeAnchors: every(every(N)),
  modePalettes: every(every(T)),
  modeLevers: every(o({
    ...each('radius tempo density', ANY),
    easings: EASINGS, families: o({ ...FAMILIES, code: FACE }), italicDefault: [T], weights: byWeight(N), lineHeights: every(ANY), letterSpacings: every(ANY),
    shadow: o({ softness: ANY, tint: o({ hue: ANY, amount: ANY }) }), typeSizes: o(each('display title eyebrow', every(N))),
  })),
  'primary*': COLOR, primaryPins: [COLOR],
  // The grays read their hue from a pinned gray or the primary when either is on, and their strength from a pinned gray (`neutralRamp`).
  // Otherwise one left out built every gray as `#NaNNaNNaN` (#6292).
  'neutral*': { fields: { hue: or(N, T), chroma: or(N, T), anchor: COLOR, auto: B, pins: [COLOR] }, unless: { hue: ['anchor', 'auto'], chroma: ['anchor'] } },
  brandColors: [o({ 'name*': T, 'oklch*': COLOR, pins: [COLOR], ramp: T })],
  actionPalette: T, linkPalette: T, accentPalette: T,
  roleColors: o(each('success warning danger info action', T)),
  surfaces: every(o({ base: STEP, floorStep: or(N, T), secondary: STEP, tertiary: STEP, inverseBase: STEP, inverseSecondary: STEP, inverseTertiary: STEP })),
  status: o(each('success warning danger info', STATUS)),
  // Settings with a list of choices, each refused by name where it is read.
  ...each('disabledStrategy rampStrength iconContrast outlineInteraction outlineHoverFill outlineWash neutralEmphasis raisedSurface scrimStrength secondaryTextGround interactiveGround interactiveBorder glassRoles radioDot statusSubtleInks', ANY),
  ...each('density controlShape fieldStyle searchFieldStyle tagStyle dialogTitleSize bannerStyle componentSizes rtlComponents currentIndicator buttonIcons buttonContentSize buttonLabelWeight buttonTextHover buttonBorderWeight personality', ANY),
  disabledMin: { min: 3, max: 4.5 }, strictInteractiveContrast: B, exactBrandColor: B, radiusHairline: B,
  interactivePalettes: [o({ name: T, 'palette*': T, anchorStep: N })],
  actionAnchorStep: N, destructiveAnchorStep: N, linkStateRungs: o(each('hover pressed visited', COUNT)),
  motionPersonality: o({
    tempo: ANY, easingRoles: EASINGS, curves: every([ANY]), presets: OPEN, patterns: every(every(OPEN)),
    brandOnly: every(o({ kind: T, damping: UP, stiffness: UP, baseMs: UP, msPerPx: UP, minMs: UP, maxMs: UP, coastTauMs: UP, rubberBand: UNIT, parallax: UP })),
  }),
  typography: o({
    families: o({ ...FAMILIES, code: or(T, [T], 'null'), variable: or(B, byGroup(B)) }),
    typefaceLibrary: [T], weightRoles: byWeight(ANY), ...each('typeScale displayCeiling titleFloor captionFloor sizeFloor', ANY),
    sizes: o({ ...each('display title eyebrow', every(N)), caption: o({ md: N, lg: N }) }), sizeOverrides: every(every(o({ desktop: N, mobile: N }))),
    responsive: o({ fluid: B, minViewport: N, maxViewport: N }),
    weights: byGroup([WEIGHT]), faces: every(every(o({ 'family*': T, 'style*': T }))),
    links: [T], underline: o(each('thickness offset', or(N, { one: ['auto'] }))), italics: [GROUP], italicDefault: [T],
    lineHeights: LINE_HEIGHTS, letterSpacings: LETTER_SPACINGS, leadingShift: byGroup(N), trackingShift: byGroup(N), tracking: byGroup(T), leading: byGroup(T),
    scripts: o({ arabic: o({ 'font*': T, sizes: byGroup(every(N)), lineHeights: byGroup(LADDER), weights: byWeight({ min: 1, max: 1000, whole: true }) }) }),
  }),
  shadow: o({ softness: or(N, T), tint: o({ hue: N, amount: N }) }),
  layout: o({ breakpoints: [or(N, 'null')], columns: N, columnOverrides: every(N), gutterOverrides: every(N), marginOverrides: every(N), containerMax: or(N, T), containerNarrow: or(N, T), cardGap: T }),
  gradients: or(B, [o({ 'name*': T, kind: T, angle: N, center: [UNIT], shape: T, interpolation: T, samples: { min: 2, max: 32, whole: true }, 'stops*': [o({ 'palette*': T, 'step*': N, 'position*': UNIT })] })]),
  radiusScale: or(N, T), baseMd: N, buttonMinWidthMultiplier: N,
  icons: o({ map: OPEN, glyphs: every(o({ path: ANY, fillRule: ANY })) }),
});

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
/** How a value reads in a refusal. */
const shown = (v: unknown): string => v === null ? 'null' : Array.isArray(v) ? 'a list' : typeof v === 'object' ? 'an object' : typeof v === 'number' ? String(v) : JSON.stringify(v);
const takes = (s: Shape): string => typeof s === 'string' ? (s === 'number' ? 'a number' : s) : 'one' in s ? (typeof s.one[0] === 'string' ? T : 'a number') : 'min' in s ? 'a number'
  : 'or' in s ? s.or.map(takes).join(' or ') : 'fields' in s ? s.called ?? 'an object' : 'a list';
/** A number the engine can work with. `NaN` and `Infinity` are JavaScript numbers no design.md can hold, and `resolveVocabulary`'s
 *  copy turns either into null, which the color math reads as 0 (#5805). */
const isNumber = (v: unknown): boolean => typeof v === 'number' && Number.isFinite(v);
/** Whether `v` is the kind of value `s` describes, its contents unread. */
const fits = (v: unknown, s: Shape): boolean => typeof s === 'string'
  ? (s === 'any' || (s === 'text' ? typeof v === 'string' : s === 'number' ? isNumber(v) : s === 'null' ? v === null : typeof v === 'boolean'))
  : 'one' in s ? typeof v === typeof s.one[0] && (typeof v !== 'number' || isNumber(v)) : 'min' in s ? isNumber(v)
  : 'or' in s ? s.or.some((x) => fits(v, x)) : 'fields' in s ? isObject(v) : Array.isArray(v);

const and = (words: ReadonlyArray<string | number>): string => words.length < 2 ? words.join() : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
/** What a choice or a limit takes, in full, when `v` is outside it. DRAFT words. */
const outside = (v: unknown, s: Choice | Limits): string | null => {
  if ('one' in s) return s.one.includes(v as string | number) ? null : s.one.length === 1 ? `a number, or ${s.one[0]}` : `one of ${and(s.one).replace(/ and (?=[^ ]+$)/, ' or ')}`;
  const n = v as number, max = s.max ?? Infinity;
  return n >= s.min && n <= max && (!s.whole || Number.isInteger(n)) ? null
    : `a ${s.whole ? 'whole ' : ''}number ${s.max === undefined ? `of ${s.min} or more` : `from ${s.min} to ${s.max}`}`;
};
/** A name Prism3 has no setting for. DRAFT words. */
const unknownName = (k: string, at: string, fields: Readonly<Record<string, Shape>>): string => {
  const known = Object.keys(fields).map((f) => f.replace(/\*$/, '')), near = nearest(k, known);
  return `${at ? `${at}.` : ''}${k}: Prism3 has no setting by this name.${near ? ` Did you mean ${near}?` : at && known.length <= 12 ? ` ${at} takes ${and(known)}.` : ''}`;
};

/** The first thing wrong under `v`, as a refusal, or null: a value of the wrong type, and with `all`, also a name, a choice or
 *  a limit. An absent field is fine unless required. */
const wrongIn = (v: unknown, s: Shape, at: string, all: boolean): string | null => {
  const refuse = (must: string): string => `${at || 'the brand input'}: ${shown(v)} is invalid — must be ${must}`;
  if (!fits(v, s)) return refuse(takes(s));
  if (typeof s === 'string') return null;
  if ('one' in s || 'min' in s) { const must = all ? outside(v, s) : null; return must && refuse(must); }
  if ('or' in s) { const branch = s.or.find((x) => fits(v, x)); return branch === undefined ? null : wrongIn(v, branch, at, all); }
  if (!('fields' in s)) {
    for (const [i, x] of (v as unknown[]).entries()) { const bad = wrongIn(x, s[0], `${at}[${i}]`, all); if (bad) return bad; }
    return null;
  }
  const value = v as Record<string, unknown>;
  for (const [k, x] of Object.entries(value)) {
    const own = (key: string): Shape | undefined => (Object.prototype.hasOwnProperty.call(s.fields, key) ? s.fields[key] : undefined);
    const sub = own(k) ?? own(`${k}*`) ?? own('*');
    const bad = x === undefined ? null : sub !== undefined ? wrongIn(x, sub, `${at ? `${at}.` : ''}${k}`, all) : all ? unknownName(k, at, s.fields) : null;
    if (bad) return bad;
  }
  for (const [k, sub] of Object.entries(s.fields)) if (k.length > 1 && k.endsWith('*') && value[k.slice(0, -1)] === undefined) return `${at ? `${at}.` : ''}${k.slice(0, -1)}: missing — must be ${takes(sub)}`;
  for (const [k, others] of Object.entries(s.unless ?? {})) if (value[k] === undefined && !others.some((x) => value[x])) return `${at ? `${at}.` : ''}${k}: missing — must be ${takes(s.fields[k]!)}`;
  return null;
};

/** `input` with its blank settings left out: a setting written with no value (`linkPalette:`) reads as null, and means "not
 *  set". A font category keeps its null: on `code` it means "no code font", and on any other it is refused, since only
 *  `code` can be left out (#415). A list's own entries are left alone, so a null among them is still refused. The same
 *  object comes back when nothing is blank. */
export const withoutBlanks = <V>(input: V, at = ''): V => {
  if (typeof input !== 'object' || input === null) return input;
  let changed = false;
  const next = (v: unknown, k: string): unknown => { const w = withoutBlanks(v, k); changed ||= w !== v; return w; };
  if (Array.isArray(input)) { const list = input.map((v) => next(v, '')); return (changed ? list : input) as V; }
  const kept = Object.entries(input).filter(([k, v]) => v !== null || (at === '.typography.families' && k !== 'variable'));
  const out = Object.fromEntries(kept.map(([k, v]) => [k, next(v, `${at}.${k}`)]));
  return (changed || kept.length < Object.keys(input).length ? out : input) as V;
};

/** Refuse a brand holding a value of the wrong type, naming the field, the value and what the field takes. */
export const assertBrandTypes = (input: unknown): void => {
  const bad = wrongIn(input, BRAND, '', false);
  if (bad) throw new Error(bad);
};

/** Refuse a brand someone is importing if anything in it would be dropped or misread: everything `assertBrandTypes` refuses, a
 *  name Prism3 has no setting for (with the one it may have meant), and a choice or a limit no other check refuses. */
export const assertBrandSettings = (input: unknown): void => {
  const bad = wrongIn(input, BRAND, '', true);
  if (bad) throw new Error(bad);
};
