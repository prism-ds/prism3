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
 * other check already refuses, whatever its type, is left out here.
 */

/** What a value may be. A name is a plain type. `[x]` is a list of `x`. `{ or: [...] }` is any one of them. Otherwise an
 *  object: a key ending in `*` is required, `*` alone is every key not named, and a key named by neither is left alone. */
type Plain = 'text' | 'number' | 'true or false' | 'null';
type Shape = Plain | readonly [Shape] | { readonly or: readonly Shape[] } | { readonly fields: Readonly<Record<string, Shape>>; readonly called?: string };

const T = 'text', N = 'number', B = 'true or false';
const o = (fields: Record<string, Shape>): Shape => ({ fields });
const or = (...shapes: Shape[]): Shape => ({ or: shapes });
const every = (s: Shape): Shape => o({ '*': s });

/** A color: hex anchors are OKLCH by the time this runs (`resolveHexAnchors`). */
const COLOR: Shape = { fields: { 'l*': N, 'c*': N, 'h*': N }, called: 'a hex color, or an object with l, c and h' };
const STATUS = o({ l: N, c: N, 'h*': N, 'chroma*': N });
const FACE = or(T, [T]);
const FAMILIES: Record<string, Shape> = { display: FACE, title: FACE, body: FACE, label: FACE, caption: FACE, eyebrow: FACE };
const STEP = or(T, N, o({ 'palette*': T, 'step*': N }));

/** Three fields take a wrong type here because a check past this one names it better: a surface's `floorStep` lists the steps, a
 *  preset's and a pattern's slots list their choices, and a breakpoint names the one before it. */
const BRAND = o({
  id: T, name: T, root: T,
  modes: [T],
  customModes: [o({ 'name*': T, 'base*': T, brand: T })],
  overrides: every(every(o({ palette: T }))),
  modeAnchors: every(every(N)),
  modePalettes: every(every(T)),
  modeLevers: every(o({
    easings: every(T), families: o({ ...FAMILIES, code: FACE }), italicDefault: [T], weights: every(N), lineHeights: o({}), letterSpacings: o({}),
    shadow: o({ tint: o({}) }), typeSizes: every(every(N)),
  })),
  'primary*': COLOR, primaryPins: [COLOR],
  'neutral*': o({ hue: or(N, T), chroma: or(N, T), anchor: COLOR, auto: B, pins: [COLOR] }),
  brandColors: [o({ 'name*': T, 'oklch*': COLOR, pins: [COLOR], ramp: T })],
  actionPalette: T, linkPalette: T, accentPalette: T,
  roleColors: every(T),
  surfaces: every(o({ base: STEP, floorStep: or(N, T), secondary: STEP, tertiary: STEP, inverseBase: STEP, inverseSecondary: STEP, inverseTertiary: STEP })),
  status: every(STATUS),
  disabledMin: N, strictInteractiveContrast: B, radiusHairline: B,
  interactivePalettes: [o({ name: T, 'palette*': T, anchorStep: N })],
  actionAnchorStep: N, destructiveAnchorStep: N, linkStateRungs: every(N),
  motionPersonality: o({
    easingRoles: every(T), curves: every([N]), presets: o({}), patterns: every(every(o({}))),
    brandOnly: every(o({ kind: T, damping: N, stiffness: N, baseMs: N, msPerPx: N, minMs: N, maxMs: N, coastTauMs: N, rubberBand: N, parallax: N })),
  }),
  typography: o({
    families: o({ ...FAMILIES, code: or(T, [T], 'null'), variable: or(B, every(B)) }),
    typefaceLibrary: [T], weightRoles: o({}),
    sizes: every(every(N)), sizeOverrides: every(every(o({ desktop: N, mobile: N }))),
    responsive: o({ fluid: B, minViewport: N, maxViewport: N }),
    weights: every([T]), faces: every(every(o({ 'family*': T, 'style*': T }))),
    links: [T], underline: every(or(N, T)), italics: [T], italicDefault: [T],
    lineHeights: every(N), letterSpacings: every(N), leadingShift: every(N), trackingShift: every(N), tracking: every(T), leading: every(T),
    scripts: every(o({ 'font*': T, sizes: every(every(N)), lineHeights: every(N), weights: every(N) })),
  }),
  shadow: o({ softness: or(N, T), tint: o({ hue: N, amount: N }) }),
  layout: o({ breakpoints: [or(N, 'null')], columns: N, columnOverrides: every(N), gutterOverrides: every(N), marginOverrides: every(N), containerMax: or(N, T), containerNarrow: or(N, T) }),
  gradients: or(B, [o({ 'name*': T, kind: T, angle: N, center: [N], shape: T, interpolation: T, samples: N, 'stops*': [o({ 'palette*': T, 'step*': N, 'position*': N })] })]),
  radiusScale: or(N, T), baseMd: N, buttonMinWidthMultiplier: N,
  icons: o({ map: o({}), glyphs: o({}) }),
});

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
/** How a value reads in a refusal. */
const shown = (v: unknown): string => v === null ? 'null' : Array.isArray(v) ? 'a list' : typeof v === 'object' ? 'an object' : JSON.stringify(v);
const takes = (s: Shape): string => typeof s === 'string' ? (s === 'number' ? 'a number' : s)
  : 'or' in s ? s.or.map(takes).join(' or ') : 'fields' in s ? s.called ?? 'an object' : 'a list';
/** Whether `v` is the kind of value `s` describes, its contents unread. */
const fits = (v: unknown, s: Shape): boolean => typeof s === 'string'
  ? (s === 'text' ? typeof v === 'string' : s === 'number' ? typeof v === 'number' : s === 'null' ? v === null : typeof v === 'boolean')
  : 'or' in s ? s.or.some((x) => fits(v, x)) : 'fields' in s ? isObject(v) : Array.isArray(v);

/** The first field under `v` whose value is the wrong type, as a refusal, or null. An absent field is fine unless required. */
const wrongType = (v: unknown, s: Shape, at: string): string | null => {
  if (!fits(v, s)) return `${at || 'the brand input'}: ${shown(v)} is invalid — must be ${takes(s)}`;
  if (typeof s === 'string') return null;
  if ('or' in s) { const branch = s.or.find((x) => fits(v, x)); return branch === undefined ? null : wrongType(v, branch, at); }
  if (!('fields' in s)) {
    for (const [i, x] of (v as unknown[]).entries()) { const bad = wrongType(x, s[0], `${at}[${i}]`); if (bad) return bad; }
    return null;
  }
  const value = v as Record<string, unknown>;
  for (const [k, x] of Object.entries(value)) {
    const own = (key: string): Shape | undefined => (Object.prototype.hasOwnProperty.call(s.fields, key) ? s.fields[key] : undefined);
    const sub = own(k) ?? own(`${k}*`) ?? own('*');
    const bad = sub === undefined || x === undefined ? null : wrongType(x, sub, `${at ? `${at}.` : ''}${k}`);
    if (bad) return bad;
  }
  for (const [k, sub] of Object.entries(s.fields)) if (k.length > 1 && k.endsWith('*') && value[k.slice(0, -1)] === undefined) return `${at ? `${at}.` : ''}${k.slice(0, -1)}: missing — must be ${takes(sub)}`;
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
  const bad = wrongType(input, BRAND, '');
  if (bad) throw new Error(bad);
};
