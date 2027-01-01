/**
 * Prism3 engine — THE WEB THEMES: the shadcn/ui theme and the Tailwind v4 `@theme` block, projected from a brand's
 * emitted handoff (#2997). PURE — no `node:*`, no I/O — so every surface runs this one projector: regen (`emit-shadcn.ts`,
 * `emit-tailwind.ts`, which only read and write files), the MCP's `export_theme`, the CLI, and Studio's and the plugin's
 * Export (the lane after #2997 that brought the export to a brand of the user's own; the byte-identical rule of #2351).
 *
 * THE HANDOFF is the consumer set a build reads: the base tree plus each mode's overlay, with no `$extensions`, as
 * `<brand>.base.tokens.json` and `<brand>.<mode>.overlay.tokens.json` carry it. On disk `emit-shadcn.ts` reads it; in
 * memory `webThemeHandoff` builds it from a brand's tree with the same `buildOverlaySet` the token export writes those
 * files with, so a brand of the user's own projects through exactly the path a committed brand does.
 *
 * Literal values, not `var(--pds3-…)` aliases: shadcn switches modes with `.dark`, `@prism3/tokens` with
 * `[data-theme="dark"]`, so an alias would not flip.
 *
 * A SECOND BRAND (#4472, docs/47 §3 step 8). In a file with an added brand both themes also answer `data-brand="<brand>"`,
 * on any element at any depth, beside shadcn's own `.dark`. The names and the `@scope` reason are the token CSS's
 * (`packages/tokens/sd.ship.mjs`): an element takes its nearest brand. The mode stays shadcn's: dark from `.dark` down, and
 * no way back to light inside it, because a component's `dark:` classes have none either. Only what differs between the
 * brands and modes is set (`brandRules`). `@theme inline` writes a radius, font or easing into each utility as a literal, so where one
 * differs between brands its row reads a variable instead, `--<key>-value`, as each shadow's does. With one brand none
 * of this is written, and the files are the bytes they were.
 *
 * ON A PHONE (Q-MH7 A, #1756). A preset the brand points elsewhere on phones sets its `:root` variable again under the
 * token CSS's phone query. Reduced motion comes after it, and where a phone step's reduced twin is a different length, or
 * a phone's own curve has to come back after a spring, a last rule, under both queries, sets that. A brand with no such preset gets none of it.
 *
 * COLOR FORMAT (Q2997.14 A). `oklch()`, converted from the emitted color (a DTCG 2025.10 object, #4123) with `color.ts`, as shadcn's stock themes are.
 * The precision is the smallest that keeps every corpus value on its own 8-bit hex; gate 2 (`lint-shadcn-roundtrip`,
 * #2997 PR 2) proves that through Chromium's own parser, which shares no code with this file. A value with alpha
 * keeps it in the `oklch(L C H / NN%)` form shadcn uses for its dark `border`.
 */
import { contrast, hexToRgb, rgbToOklch } from './color';
import { genericClassOf } from './font-class';
import { cssFontName } from './font-name';
import { ENGINE_VERSION } from './version';
import {
  SHADCN_COLOR_VARS, SHADCN_EXACT_COLOR_VARS, SHADCN_DIMENSION_VARS, SHADCN_FONT_FALLBACK, SHADCN_MAP_VERSION, SHADCN_THEME_VARS,
} from './projections/shadcn';
import {
  motionDurationVar, shadowModeVar, TAILWIND_DIMENSIONS, TAILWIND_FONTS, TAILWIND_MAP_VERSION, TAILWIND_MOTION,
  TAILWIND_MOTION_DURATION_VARS, TAILWIND_PHONE_MEDIA, TAILWIND_PHONE_REDUCED_MEDIA, TAILWIND_REDUCED_MOTION_MEDIA, TAILWIND_SHADOWS, TAILWIND_TEXT_COLORS,
} from './projections/tailwind';
import { reducedEasingRole } from './theme-motion';
import { buildCssOnly, buildMobileMedia, buildOverlaySet, buildWebBase, treeBrands, type CodeBrand } from './emit-dtcg-overlay';

type Tree = Record<string, unknown>;
type Token = { $type?: string; $value?: unknown };

/** shadcn's two modes, and the emitted overlay that supplies each (light is the base itself). */
export const SHADCN_MODES = { light: null, dark: 'dark' } as const;
export type ShadcnMode = keyof typeof SHADCN_MODES;

/** `cssOnly` is the brand's CSS-only source (`<brand>.css-only.json`, `buildCssOnly`): the leaves whose `$type` DTCG
 *  has no form for, which the base and overlays leave out. A spring-eased preset's `linearEasing` curve lives there
 *  (#4628); it never varies by mode (`buildCssOnly` refuses one that does). `webBase` is the brand's web base
 *  (`<brand>.web.base.tokens.json`, `buildWebBase`): the base with each typeface's full fallback list, the one the token
 *  CSS is built from, so a font row falls back exactly as that CSS does (#5998). `light` is an added brand's light, which
 *  the base doesn't hold; `phone` is the brand's phone overlay (`<brand>.mobile.media.tokens.json`), read here for motion alone; `brands` is each brand of a file with an added one, the file's own first, as a handoff of its own. */
export type Handoff = { brand: string; root: string; base: Tree; light?: Tree; overlays: Partial<Record<string, Tree>>; cssOnly: Tree; webBase: Tree; phone: Tree; brands: Array<{ name: string; handoff: Handoff }> };

/**
 * THE BRAND'S NAME IN ITS THEME FILES (#4609 review): the one rule every surface names a brand by, in the file names,
 * the CSS header and the registry item's `name` and `title`. Studio's slug, word for word: the id trimmed, each run of
 * whitespace one `-`, and `brand` for an empty one. So `"  Acme Brand "` is `Acme-Brand` in Studio, in the plugin, in
 * `export_theme` and from the CLI alike, and a registry item's name is a slug. A committed brand's id already is one,
 * so its files do not move. `handoffOf` applies it, so no surface can build a handoff under another name.
 */
export const brandSlug = (id: unknown): string => String(id || 'brand').trim().replace(/\s+/g, '-') || 'brand';

/**
 * A handoff from the consumer set's files as objects: the base file (`{ <root>: … }`) and each mode's overlay file, as
 * `buildOverlaySet` returns them and as `<brand>.base.tokens.json` and its overlays hold them. The base must have one
 * root; more or fewer throws, naming the brand. A brand with Dark off has no dark overlay, and its themes carry light
 * alone (#5978). A reader of files on disk checks for a missing overlay itself (`emit-shadcn.ts` `readHandoff`).
 */
export const handoffOf = (
  brand: string, base: unknown, overlays: ReadonlyArray<{ mode: string; tree: unknown }>, cssOnly: unknown, webBase: unknown, brands: readonly CodeBrand[] = [], phone: unknown = {},
): Handoff => {
  const baseFile = (base ?? {}) as Tree;
  const roots = Object.keys(baseFile);
  if (roots.length !== 1) throw new Error(`${brand}.base.tokens.json: expected one root, found ${roots.length}`);
  const root = roots[0]!;
  const byMode = new Map(overlays.map((o) => [o.mode, o.tree as Tree]));
  const out: Partial<Record<string, Tree>> = {};
  for (const m of Object.values(SHADCN_MODES)) {
    if (!m) continue;
    const t = byMode.get(m);
    if (t) out[m] = (t[root] ?? {}) as Tree;
  }
  const css = (cssOnly ?? {}) as Tree;
  const cssRoots = Object.keys(css);
  if (cssRoots.some((r) => r !== root)) throw new Error(`${brand}.css-only.json: expected the root ${root}, found ${cssRoots.join(', ')}`);
  const web = (webBase ?? {}) as Tree;
  if (!web[root]) throw new Error(`${brand}: no ${brand}.web.base.tokens.json with the root ${root} in the handoff`);
  const own: Handoff = { brand: brandSlug(brand), root, base: baseFile[root] as Tree, overlays: out, cssOnly: (css[root] ?? {}) as Tree, webBase: web[root] as Tree, phone: ((phone as Tree)[root] ?? {}) as Tree, brands: [] };
  const treeOf = (mode: string): Tree => {
    const t = byMode.get(mode);
    if (!t) throw new Error(`${brand}: no ${brand}.${mode}.overlay.tokens.json in the handoff`);
    return (t[root] ?? {}) as Tree;
  };
  // A brand always has a light, and a dark wherever the file has one (docs/47 §2.3). With Dark off the file's themes carry
  // light alone (#5978), and so does each brand, a mode started from dark included. A brand's typefaces are the base's, so
  // its fonts take their fallback lists from the web base too (#5998).
  return { ...own, brands: brands.map((b, i) => ({ name: b.name, handoff: i === 0 ? own : { ...own, light: treeOf(b.modes.light!), overlays: b.modes.dark && SHADCN_MODES.dark in out ? { dark: treeOf(b.modes.dark) } : {} } })) };
};

/** Whether the brand has a Dark mode, so its themes carry a dark half (#5978). */
const hasDark = (h: Handoff): boolean => h.overlays[SHADCN_MODES.dark] !== undefined;

/** What a light-only brand's theme says where a person reads it, in the CSS header and the registry item's `docs`, and
 *  what the CLI and the MCP say beside it (#5978); null for a brand with Dark. DRAFT copy. */
export const LIGHT_ONLY_THEME = 'Light only: this brand has no Dark mode, so the theme sets no dark colors, and a project keeps any it already has. Turn on Dark in the brand to add them.';
export const lightOnlyNote = (h: Handoff): string | null => (hasDark(h) ? null : LIGHT_ONLY_THEME);

/** A brand's handoff, built in memory from its token tree (`buildTree(theme).tree`) with the consumer set's own
 *  `buildOverlaySet` and `buildCssOnly`, no metadata: the same files the token export downloads and regen commits. */
export const webThemeHandoff = (tree: unknown, brand: string): Handoff => {
  const set = buildOverlaySet(tree);
  return handoffOf(brand, set.base, set.overlays, buildCssOnly(tree), buildWebBase(tree), treeBrands(tree), buildMobileMedia(tree).base);
};

const at = (tree: Tree | undefined, path: string): Token | undefined => {
  let node: unknown = tree;
  for (const k of path.split('.')) {
    if (!node || typeof node !== 'object') return undefined;
    node = (node as Tree)[k];
  }
  return node && typeof node === 'object' && '$value' in (node as Tree) ? (node as Token) : undefined;
};

/** A role's resolved `$value` in one mode: the overlay's token first, then the base's, following brace aliases the same
 *  way at every hop. `phone` reads the phone overlay ahead of both. Throws naming the role when it does not resolve. */
export const resolveRole = (h: Handoff, role: string, mode: ShadcnMode, phone = false): { type: string; value: unknown } => {
  const overlay = SHADCN_MODES[mode] ? h.overlays[SHADCN_MODES[mode]!] : h.light;
  let path = role;
  for (let hop = 0; hop < 16; hop++) {
    const tok = (phone ? at(h.phone, path) : undefined) ?? at(overlay, path) ?? at(h.base, path) ?? at(h.cssOnly, path);
    if (!tok) throw new Error(`${h.brand} ${mode}: ${path} is not in the handoff${path === role ? '' : ` (aliased from ${role})`}`);
    const v = tok.$value;
    const alias = typeof v === 'string' ? /^\{([^}]+)\}$/.exec(v) : null;
    if (!alias) return { type: tok.$type ?? '', value: v };
    if (!alias[1]!.startsWith(`${h.root}.`)) throw new Error(`${h.brand} ${mode}: ${path} aliases outside ${h.root}: ${v}`);
    path = alias[1]!.slice(h.root.length + 1);
  }
  throw new Error(`${h.brand} ${mode}: ${role} — alias chain deeper than 16`);
};

const trim = (v: number, places: number): string => {
  const s = v.toFixed(places).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
  return s === '-0' ? '0' : s;
};

/** An emitted color as its 8-bit channels and an alpha in [0, 1]. Two spellings reach it: the handoff's DTCG 2025.10
 *  Color-module object (#4123) — `{ colorSpace: "srgb", components: [r, g, b] (0–1), alpha?, hex? }`, read from its
 *  `components`, as stock Style Dictionary reads it — and a string, `#rrggbb`, `#rrggbbaa`, or `rgb()`/`rgba()` for a
 *  brand whose `colorFormat` is rgb (the canonical tree's spelling). Throws on anything else, a color space other than
 *  srgb included, so a new emitted format fails here by name. Its own reading of the spec: it shares no code with the
 *  engine's `conformColor`. */
export const parseEmittedColor = (value: unknown): { r: number; g: number; b: number; alpha: number } => {
  if (value && typeof value === 'object') {
    const o = value as { colorSpace?: unknown; components?: unknown; alpha?: unknown };
    const cs = Array.isArray(o.components) ? o.components : [];
    if (o.colorSpace !== 'srgb') throw new Error(`not an srgb color object (colorSpace ${JSON.stringify(o.colorSpace)}): ${JSON.stringify(value)}`);
    if (cs.length !== 3 || !cs.every((c) => typeof c === 'number' && c >= 0 && c <= 1)) throw new Error(`not a color object's three 0–1 components: ${JSON.stringify(value)}`);
    const alpha = o.alpha === undefined ? 1 : o.alpha;
    if (typeof alpha !== 'number' || alpha < 0 || alpha > 1) throw new Error(`not a color object's 0–1 alpha: ${JSON.stringify(value)}`);
    const [r, g, b] = (cs as number[]).map((c) => Math.round(c * 255));
    return { r: r!, g: g!, b: b!, alpha };
  }
  if (typeof value !== 'string') throw new Error(`not an emitted color: ${JSON.stringify(value)}`);
  const v = value.trim();
  const hx = /^#([0-9a-fA-F]{6})([0-9a-fA-F]{2})?$/.exec(v);
  if (hx) return { ...hexToRgb(hx[1]!), alpha: hx[2] ? parseInt(hx[2], 16) / 255 : 1 };
  const fn = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*([0-9.]+)\s*)?\)$/.exec(v);
  if (fn) return { r: Number(fn[1]), g: Number(fn[2]), b: Number(fn[3]), alpha: fn[4] === undefined ? 1 : Number(fn[4]) };
  throw new Error(`not an emitted color: ${value}`);
};

/** An emitted dimension as a CSS length: the handoff's DTCG 2025.10 `{ value, unit }` (#4123), or the canonical
 *  tree's string (`"16px"`, `"0.5rem"`), passed through. Throws on anything else. */
export const dimensionCss = (value: unknown): string => {
  if (typeof value === 'string') return value;
  const o = (value && typeof value === 'object' ? value : {}) as { value?: unknown; unit?: unknown };
  if (typeof o.value !== 'number' || !Number.isFinite(o.value) || (o.unit !== 'px' && o.unit !== 'rem')) {
    throw new Error(`not an emitted dimension: ${JSON.stringify(value)}`);
  }
  return `${o.value}${o.unit}`;
};

/** An emitted color as CSS `oklch()`. L as a fraction, four places; C four places; H two places, and 0 for a color
 *  with no hue (CSS Color 4's convention, which shadcn's grays use). Alpha below 1 is written as a percentage. */
export const toOklchCss = (value: unknown): string => {
  const { r, g, b, alpha } = parseEmittedColor(value);
  const { l, c, h: hue } = rgbToOklch({ r, g, b });
  const cs = trim(c, 4);
  const hs = hue === null || cs === '0' ? '0' : trim(hue, 2);
  const body = `${trim(l, 4)} ${cs} ${hs}`;
  return alpha >= 1 ? `oklch(${body})` : `oklch(${body} / ${trim(alpha * 100, 2)}%)`;
};

const colorValue = (h: Handoff, role: string, mode: ShadcnMode): string => {
  const { type, value } = resolveRole(h, role, mode);
  if (type !== 'color') throw new Error(`${h.brand} ${mode}: ${role} is not a color (${type})`);
  return toOklchCss(value);
};

export const dimensionValue = (h: Handoff, role: string): string => {
  const { type, value } = resolveRole(h, role, 'light');
  if (type !== 'dimension') throw new Error(`${h.brand}: ${role} is not a dimension (${type})`);
  return dimensionCss(value);
};

/** A font row: the brand's face, then the web base's own fallback list, as the token CSS writes it (#5998). A face the web
 *  base gives no list for takes the row's generic family. */
export const fontValue = (h: Handoff, key: string, role: string): string => {
  const { type, value } = resolveRole({ ...h, base: h.webBase }, role, 'light');
  const families = (Array.isArray(value) ? value : [value]).map(String);
  if (type !== 'fontFamily' || !families.length) throw new Error(`${h.brand}: ${role} is not a font family (${type})`);
  // The web base already writes a name CSS can't read bare as a quoted string (`webFontName`): quoted again, it loads nothing.
  const quoted = (f: string): boolean => /^".*"$/.test(f);
  const stock = families.length === 1 ? SHADCN_FONT_FALLBACK[key] : undefined;
  const fallback = stock === 'sans-serif' ? genericClassOf(families[0]!) ?? stock : stock;
  return [...families.map((f) => (quoted(f) ? f : cssFontName(f))), ...(fallback ? [fallback] : [])].join(', ');
};

/** An emitted duration as a CSS time: the string the handoff writes (`"160ms"`, `"0.2s"`), passed through, or a DTCG
 *  2025.10 `{ value, unit }` in `ms` or `s`. Throws on anything else, so a new emitted form fails here by name. */
export const durationCss = (value: unknown): string => {
  if (typeof value === 'string' && /^\d+(\.\d+)?(ms|s)$/.test(value)) return value;
  const o = (value && typeof value === 'object' ? value : {}) as { value?: unknown; unit?: unknown };
  if (typeof o.value !== 'number' || !Number.isFinite(o.value) || o.value < 0 || (o.unit !== 'ms' && o.unit !== 's')) {
    throw new Error(`not an emitted duration: ${JSON.stringify(value)}`);
  }
  return `${o.value}${o.unit}`;
};

/** An emitted DTCG `cubicBezier` (`[x1, y1, x2, y2]`, each x in [0, 1]) as a CSS `cubic-bezier()`. Throws on anything
 *  else. */
export const cubicBezierCss = (value: unknown): string => {
  const ok = Array.isArray(value) && value.length === 4 && value.every((n) => typeof n === 'number' && Number.isFinite(n))
    && [value[0], value[2]].every((x) => x >= 0 && x <= 1);
  if (!ok) throw new Error(`not an emitted cubicBezier: ${JSON.stringify(value)}`);
  return `cubic-bezier(${(value as number[]).join(', ')})`;
};

/** A motion role's value as CSS, read from light (motion does not vary by mode): a duration, a `cubicBezier`, or a
 *  spring's `linearEasing`, which the CSS-only source already holds as a CSS `linear()` string. */
export const motionValue = (h: Handoff, role: string, phone = false): string => {
  const { type, value } = resolveRole(h, role, 'light', phone);
  if (type === 'duration') return durationCss(value);
  if (type === 'cubicBezier') return cubicBezierCss(value);
  if (type === 'linearEasing' && typeof value === 'string' && /^linear\([^()]*\)$/.test(value.trim())) return value.trim();
  throw new Error(`${h.brand}: ${role} is not a duration, a cubicBezier or a linearEasing (${type} ${JSON.stringify(value)})`);
};

/** #4752: a motion `@theme` row's value. A duration row reads its `:root` variable (`var(--motion-duration-<preset>)`),
 *  which the reduced-motion rule retargets; an easing row is the literal curve. */
export const motionThemeValue = (h: Handoff, key: string, role: string): string =>
  motionDurationVar(key) in TAILWIND_MOTION_DURATION_VARS ? `var(--${motionDurationVar(key)})`
    : key.startsWith('ease-') && easeVarKeys(h).includes(key) ? `var(--${motionEaseVar(key)})` : motionValue(h, role);

/** Q-MH6 A (#1756): an easing row that plays a spring in any brand reads a `:root` variable too, so the reduced-motion
 *  rule can put a curve in its place. A row on a curve stays a literal. */
const motionEaseVar = (key: string): string => `motion-${key}`;
const springKeys = (h: Handoff): string[] => Object.entries(TAILWIND_MOTION)
  .filter(([k, role]) => k.startsWith('ease-') && [h, ...h.brands.map((b) => b.handoff)].some((of) => resolveRole(of, role, 'light').type === 'linearEasing'))
  .map(([k]) => k);
/** The motion rows that play differently on a phone, and the easing rows a phone or a spring gives a `:root` variable. */
const phoneKeys = (h: Handoff): string[] => Object.entries(TAILWIND_MOTION).filter(([, role]) => at(h.phone, role)).map(([k]) => k);
const easeVarKeys = (h: Handoff): string[] => { const on = new Set([...springKeys(h), ...phoneKeys(h)]); return Object.keys(TAILWIND_MOTION).filter((k) => k.startsWith('ease-') && on.has(k)); };
/** At reduced motion only a spring's row moves: a curve, a phone's own included, plays on over the short fade
 *  (`phoneReducedVars` puts a phone's back where the spring's row moved). */
export const motionEaseVars = (h: Handoff, of: Handoff, reduced: boolean): Array<[string, string]> => (reduced ? springKeys(h) : easeVarKeys(h)).map((k): [string, string] => {
  const preset = k.slice('ease-'.length), exit = preset.endsWith('-exit');
  const role = `motion.easing-role.${reducedEasingRole(preset.replace(/-exit$/, ''), exit)}`;
  return [motionEaseVar(k), motionValue(of, reduced ? role : TAILWIND_MOTION[k]!)];
});

/** #4752: the duration variables the motion rows read, at each preset's full duration, or at its reduced one for the
 *  `@media (prefers-reduced-motion: reduce)` rule. Both web themes write these same rows. */
export const motionDurationVars = (h: Handoff, reduced: boolean): Array<[string, string]> =>
  Object.entries(TAILWIND_MOTION_DURATION_VARS).map(([k, [full, low]]): [string, string] => [k, motionValue(h, reduced ? low : full)]);

type Rows = Array<[string, string]>;
/** The `:root` variables the motion rows read: every duration, and a spring row's easing. */
const motionVars = (h: Handoff, of: Handoff, reduced: boolean): Rows => [...motionDurationVars(of, reduced), ...motionEaseVars(h, of, reduced)];
/** What those variables are on a phone, for the presets that play differently there, and under reduced motion for a phone
 *  step whose reduced twin isn't the one the preset has elsewhere, or a phone curve a spring's default replaced. */
const phoneVars = (h: Handoff, of: Handoff): Rows => phoneKeys(h).map((k) => [motionVarOf(k), motionValue(of, TAILWIND_MOTION[k]!, true)]);
const motionVarOf = (key: string): string => (key.startsWith('ease-') ? motionEaseVar(key) : motionDurationVar(key));
const phoneReducedVars = (h: Handoff, of: Handoff): Rows => {
  const all = [h, ...h.brands.map((b) => b.handoff)], phone = new Set(phoneKeys(h));
  const low = Object.entries(TAILWIND_MOTION_DURATION_VARS).filter(([, [, role]]) => at(h.phone, role) && all.some((x) => motionValue(x, role, true) !== motionValue(x, role)));
  // A preset on a spring that a phone gives a curve: reduced motion set its default curve, and here the phone's goes back.
  const own = (x: Handoff, k: string): string => motionValue(x, TAILWIND_MOTION[k]!, true);
  const eased = springKeys(h).filter((k) => phone.has(k) && all.some((x) => own(x, k) !== motionEaseVars(h, x, true).find(([v]) => v === motionEaseVar(k))![1]));
  return [...low.map(([k, [, role]]): [string, string] => [k, motionValue(of, role, true)]), ...eased.map((k): [string, string] => [motionEaseVar(k), own(of, k)])];
};
/** The keys whose value isn't the same in every list. */
const differing = (lists: readonly Rows[]): Set<string> =>
  new Set(lists[0]!.map(([k]) => k).filter((k) => new Set(lists.map((l) => l.find(([x]) => x === k)?.[1])).size > 1));

/** The `@theme` rows that hold a literal and can't in this file: a radius, font or easing its brands don't share. */
const brandThemeKeys = (h: Handoff): string[] => {
  const literal = Object.entries(SHADCN_THEME_VARS).filter((e) => present(h, e) && !e[0].startsWith('transition-duration-'));
  return h.brands.length ? [...differing(h.brands.map((b) => literal.map(([k, role]): [string, string] => [k, literalThemeValue(b.handoff, k, role)])))] : [];
};
/** The `:root` variables those rows read, at one brand's values. */
const brandThemeVars = (h: Handoff, of: Handoff): Rows => brandThemeKeys(h).map((k) => [shadowModeVar(k), literalThemeValue(of, k, SHADCN_THEME_VARS[k]!)]);
/** An `@theme` row's value: its literal, or the variable that carries each brand's. */
const themeValue = (h: Handoff, key: string, role: string): string =>
  (brandThemeKeys(h).includes(key) ? `var(--${shadowModeVar(key)})` : literalThemeValue(h, key, role));

/** A rule tree in the registry item's shape: a selector or an at-rule, holding declarations or more of the same. */
type CssTree = { [k: string]: string | CssTree };
const decls = (rows: Rows): CssTree => Object.fromEntries(rows.map(([k, v]) => [`--${k}`, v]));

/**
 * THE `data-brand` RULES (#4472), as the registry item's `css` holds them, empty with one brand. For each brand: what it
 * sets in both modes, its light where no `.dark` is above it, and its dark, on a brand inside `.dark` and on a `.dark` inside the brand.
 * `modeRows` and `flatRows` are what the file sets per mode and once; only a name whose value differs somewhere is written.
 * A page rule ties or loses: `:scope` weighs what `:root` does, and a rule in a scope wins a tie.
 */
const brandRules = (h: Handoff, modeRows: (h: Handoff, mode: ShadcnMode) => Rows, flatRows: (h: Handoff) => Rows, motion: boolean): CssTree => {
  if (!h.brands.length) return {};
  const modes: ShadcnMode[] = hasDark(h) ? ['light', 'dark'] : ['light'];
  const perMode = differing(h.brands.flatMap((b) => modes.map((m) => modeRows(b.handoff, m))));
  const flat = differing(h.brands.map((b) => flatRows(b.handoff)));
  const short = (of: Handoff): Rows => motionVars(h, of, true);
  // A brand rule beats a page rule of the same weight, so what one sets on a phone, its reduced rule has to set back.
  const there = motion ? differing(h.brands.map((b) => phoneVars(h, b.handoff))) : new Set<string>();
  if (motion) for (const [k] of phoneVars(h, h)) if (flat.has(k)) there.add(k);
  const slow = motion ? new Set([...there, ...differing(h.brands.map((b) => short(b.handoff))), ...[...Object.keys(TAILWIND_MOTION_DURATION_VARS), ...springKeys(h).map(motionEaseVar)].filter((k) => flat.has(k))]) : new Set<string>();
  const only = (rows: Rows, keys: ReadonlySet<string>): Rows => rows.filter(([k]) => keys.has(k));
  const scope = (name: string): string => `@scope ([data-brand="${name}"])`;
  const block = (sel: string, rows: Rows): CssTree => (rows.length ? { [sel]: decls(rows) } : {});
  const phoneSlow = motion ? new Set([...slow, ...differing(h.brands.map((b) => phoneReducedVars(h, b.handoff)))]) : slow;
  /** One rule per brand under a media query, where any of `rows` is in `keys`. */
  const under = (media: string, rows: (of: Handoff) => Rows, keys: ReadonlySet<string>): CssTree => (only(rows(h), keys).length
    ? { [media]: Object.fromEntries(h.brands.map(({ name, handoff: of }) => [scope(name), block(':scope', only(rows(of), keys))])) } : {});
  return {
    ...Object.fromEntries(h.brands.map(({ name, handoff: of }) => [scope(name), {
      ...block(':scope', only(flatRows(of), flat)),
      ...block(':scope:not(.dark, .dark *)', only(modeRows(of, 'light'), perMode)),
      ...(modes.includes('dark') ? block(':scope:is(.dark, .dark *), .dark', only(modeRows(of, 'dark'), perMode)) : {}),
    }])),
    ...under(TAILWIND_PHONE_MEDIA, (of) => phoneVars(h, of), there),
    ...under(TAILWIND_REDUCED_MOTION_MEDIA, short, slow),
    ...under(TAILWIND_PHONE_REDUCED_MEDIA, (of) => phoneReducedVars(h, of), phoneSlow),
  };
};
/** A rule tree as CSS text, two spaces a level. */
const cssText = (tree: CssTree, pad = ''): string => Object.entries(tree).map(([k, v]) =>
  (typeof v === 'string' ? `${pad}${k}: ${v};` : `${pad}${k} {\n${cssText(v, `${pad}  `)}\n${pad}}`)).join('\n');
/** One media query's rule on the page, with any brand rules under the same query after it. None where it sets nothing. */
const mediaRule = (media: string, rows: Rows, brands?: string | CssTree): CssTree =>
  (rows.length || brands ? { [media]: { ...(rows.length ? { ':root': decls(rows) } : {}), ...(brands as CssTree | undefined) } } : {});
/** Whether the brand's filled button keeps the brand color as entered (#5976): its primary set carries an edge. */
const exactPrimary = (h: Handoff): boolean => at(h.base, `${SHADCN_EXACT_COLOR_VARS['primary-fill-edge']}`) !== undefined;
/** The color rows of a brand's theme. With the brand color kept as entered, `primary` stays the dark step: shadcn also draws
 *  it as link text, a checked box and a progress bar, where a bright color can't be read. The button takes the exact color
 *  through its own variables and one rule (`SHADCN_EXACT_BUTTON_CSS`). */
export const shadcnColorVars = (h: Handoff): Readonly<Record<string, string>> =>
  exactPrimary(h) ? { ...SHADCN_COLOR_VARS, ...SHADCN_EXACT_COLOR_VARS } : SHADCN_COLOR_VARS;

/** The color rows, which every file sets per mode, and `radius`, which shadcn sets once. */
const colorRows = (h: Handoff, mode: ShadcnMode): Rows => Object.entries(shadcnColorVars(h)).map(([k, role]): [string, string] => [k, colorValue(h, role, mode)]);
const radiusRows = (h: Handoff): Rows => Object.entries(SHADCN_DIMENSION_VARS).map(([k, role]): [string, string] => [k, dimensionValue(h, role)]);

/** One mode's shadcn variables, in map order: every color row, and `radius` in light only, as shadcn writes it. */
export const shadcnModeVars = (h: Handoff, mode: ShadcnMode): Array<[string, string]> => [
  ...colorRows(h, mode),
  ...(mode === 'light' ? radiusRows(h) : []),
];

/** #4806 (owner decision 2026-12-02): code styles ship only for a brand that names a code face, so a brand without
 *  one has no `core.font.family.code`. Its `font-mono` row is OMITTED, never filled, so the consumer's own default
 *  monospace applies. Only this row may be absent: every other row's missing role still throws by name. */
export const OPTIONAL_FONT_ROWS: ReadonlySet<string> = new Set(['font-mono']);
const present = (h: Handoff, [k, role]: [string, string]): boolean =>
  !OPTIONAL_FONT_ROWS.has(k) || at(h.base, role) !== undefined;

export const shadcnThemeVars = (h: Handoff): Array<[string, string]> =>
  Object.entries(SHADCN_THEME_VARS).filter((e) => present(h, e)).map(([k, role]): [string, string] =>
    [k, themeValue(h, k, role)]);

/** An `@theme` row's own value: a font, a motion row, or a length. */
const literalThemeValue = (h: Handoff, k: string, role: string): string =>
  (k.startsWith('font-') ? fontValue(h, k, role) : k in TAILWIND_MOTION ? motionThemeValue(h, k, role) : dimensionValue(h, role));

/** #5876: the readable text colors' per-mode variables, and the `@theme` rows that read them. Both web themes write these. */
const textColorVars = (h: Handoff, mode: ShadcnMode): Array<[string, string]> =>
  Object.entries(TAILWIND_TEXT_COLORS).map(([k, role]) => [shadowModeVar(k), colorValue(h, role, mode)]);
/** A light-only theme leaves a project its own dark colors (`LIGHT_ONLY_THEME`), so under `.dark` its readable text colors
 *  step aside: the classes read the project's `--primary` and `--destructive` there, as stock shadcn does. */
const LIGHT_ONLY_DARK: ReadonlyArray<[string, string]> =
  Object.keys(TAILWIND_TEXT_COLORS).map((k) => [shadowModeVar(k), `var(--${k.replace('text-color-', '')})`]);
const TEXT_COLOR_ROWS: ReadonlyArray<[string, string]> = Object.keys(TAILWIND_TEXT_COLORS).map((k) => [k, `var(--${shadowModeVar(k)})`]);

const stamp = (brand: string): string =>
  `${brand} — a shadcn/ui theme generated by the Prism3 engine ${ENGINE_VERSION}, shadcn map ${SHADCN_MAP_VERSION}.`;

/** The `data-brand` rules as one more part of a file, or none. */
const brandCss = (tree: CssTree): string[] => (Object.keys(tree).length ? [`${cssText(tree)}\n`] : []);

/** The plain CSS file: `:root` and `.dark`, the way shadcn's own `globals.css` carries a theme. */
export const shadcnCss = (h: Handoff): string => {
  const block = (sel: string, vars: Array<[string, string]>): string =>
    `${sel} {\n${vars.map(([k, v]) => `  --${k}: ${v};`).join('\n')}\n}\n`;
  return [
    `/* ${stamp(h.brand)} Do not edit: regenerate. */\n`,
    ...(hasDark(h) ? [] : [`/* ${LIGHT_ONLY_THEME} */\n`]),
    block(':root', shadcnModeVars(h, 'light')),
    ...(hasDark(h) ? [block('.dark', shadcnModeVars(h, 'dark'))] : []),
    ...brandCss(brandRules(h, colorRows, radiusRows, false)),
  ].join('\n');
};

/** The stock selectors that fade the box-shadow focus ring, as stock Tailwind 4.3 compiles each form shadcn/ui uses. Each
 *  mirrors the stock rule's own selector, so the override applies exactly where stock fades the ring (#4386, owner
 *  decision 2026-11-24 A on #4575: every shadcn focus ring at full strength).
 *
 *  `ring-ring/50`, in every style: `focus-visible:` (Button, Input, Select, Checkbox, Switch, Badge, Tabs, Textarea and
 *  more), the Slider thumb's unconditional class, the Calendar's `has-focus:` and its focused day, the Input OTP's active
 *  slot, `focus-within:` (Combobox, Attachment), the Input Group's control and Bubble's `[button,a]:`.
 *  The forms the nova styles added (#5989): a Field drawn as a choice card, the Input Group's longer condition, Code
 *  Block, Questionnaire and Trace.
 *  `ring-destructive/20` on focus (#5988): the destructive Button and Badge, in every style, which carry a `dark:` `/40`
 *  beside it that this form outranks too. `cn` drops the base `ring-ring/50` for them, so no form above reaches them. */
export const SHADCN_RING_FORMS: readonly string[] = [
  '.focus-visible\\:ring-ring\\/50:focus-visible',
  '.ring-ring\\/50',
  '.has-focus\\:ring-ring\\/50:has(:focus)',
  '.group-data-\\[focused\\=true\\]\\/day\\:ring-ring\\/50:is(:where(.group\\/day)[data-focused="true"] *)',
  '.data-\\[active\\=true\\]\\:ring-ring\\/50[data-active="true"]',
  '.focus-within\\:ring-ring\\/50:focus-within',
  '.has-\\[\\[data-slot\\=input-group-control\\]\\:focus-visible\\]\\:ring-ring\\/50:has(:is([data-slot=input-group-control]:focus-visible))',
  '.\\[button\\,a\\]\\:focus-visible\\:ring-ring\\/50:is(button, a):focus-visible',
  '.has-\\[\\>\\[data-slot\\=field\\]\\]\\:has-\\[\\:focus-visible\\]\\:ring-ring\\/50:has(> [data-slot=field]):has(:focus-visible)',
  '.has-\\[\\[data-slot\\=input-group-control\\]\\:focus-visible\\]\\:\\[\\&\\:not\\(\\:has\\(\\[popover\\]_\\[data-slot\\=input-group-control\\]\\:focus-visible\\)\\)\\]\\:ring-ring\\/50:has([data-slot=input-group-control]:focus-visible):not(:has([popover] [data-slot=input-group-control]:focus-visible))',
  '.has-\\[\\>\\[data-slot\\=code-block-content\\]\\:focus-visible\\]\\:ring-ring\\/50:has(> [data-slot=code-block-content]:focus-visible)',
  '.has-\\[\\>input\\:focus-visible\\]\\:ring-ring\\/50:has(> input:focus-visible)',
  '.\\*\\:has-\\[\\>\\[data-slot\\=trace-line\\]\\]\\:focus-visible\\:ring-ring\\/50 > :has(> [data-slot=trace-line]):focus-visible',
  '.focus-visible\\:ring-destructive\\/20:focus-visible',
];
/** An invalid field, flagged on the element itself (`aria-invalid:ring-destructive/20`) or on a field inside it
 *  (`has-aria-invalid:`, the Combobox). The ring rule leaves it to `SHADCN_INVALID_RING_SELECTOR`. */
const NOT_INVALID = ':not([aria-invalid="true"], :has([aria-invalid="true"]))';
/** The one selector the ring rule carries: every form, minus an invalid field. */
export const SHADCN_RING_SELECTOR = `:is(${SHADCN_RING_FORMS.join(', ')})${NOT_INVALID}`;
/** #6164 (owner decision 2026-12-27 A): an invalid field you are in. Stock shadcn paints its ring in `destructive` at 20%
 *  (40% in dark), and in nova the field wears that ring at rest too, so focus changes nothing. Each form is a stock class
 *  that fades the invalid ring, with the state its component focuses in: the field itself, the Input OTP's active slot, the
 *  Combobox, and the Input Group in both styles. The older Switch, a Field drawn as a card and a Questionnaire choice have no
 *  invalid ring of their own, so theirs is named by its `ring-ring/50` form. */
export const SHADCN_INVALID_RING_FORMS: readonly string[] = [
  '.aria-invalid\\:ring-destructive\\/20[aria-invalid="true"]:focus-visible',
  '.focus-visible\\:ring-ring\\/50[aria-invalid="true"]:focus-visible',
  '.data-\\[active\\=true\\]\\:aria-invalid\\:ring-destructive\\/20[data-active="true"][aria-invalid="true"]',
  '.has-aria-invalid\\:ring-destructive\\/20:has([aria-invalid="true"]):focus-within',
  '.has-\\[\\[data-slot\\]\\[aria-invalid\\=true\\]\\]\\:ring-destructive\\/20:has([data-slot][aria-invalid=true]):has([data-slot=input-group-control]:focus-visible)',
  '.has-\\[\\[data-slot\\]\\[aria-invalid\\=true\\]\\]\\:\\[\\&\\:not\\(\\:has\\(\\[popover\\]_\\[data-slot\\]\\[aria-invalid\\=true\\]\\)\\)\\]\\:ring-destructive\\/20:has([data-slot][aria-invalid=true]):has([data-slot=input-group-control]:focus-visible):not(:has([popover] [data-slot][aria-invalid=true]))',
  '.has-\\[\\>\\[data-slot\\=field\\]\\]\\:has-\\[\\:focus-visible\\]\\:ring-ring\\/50:has([aria-invalid="true"]:focus-visible)',
  '.has-\\[\\>input\\:focus-visible\\]\\:ring-ring\\/50:has(> input[aria-invalid="true"]:focus-visible)',
];
export const SHADCN_INVALID_RING_SELECTOR = `:is(${SHADCN_INVALID_RING_FORMS.join(', ')})`;

/** #5988: the destructive Button of every style since nova: `destructive` text on a 10% tint of itself (20% in dark),
 *  about 4.0:1 in light and 3.2:1 in dark, and less on hover. The three classes together name that Button alone: the
 *  older `new-york-v4` Button is already solid, nova's destructive Badge has no `hover:bg-destructive/20`, and a Button whose
 *  own `className` replaces the fill or the text loses the class, so the rule leaves it alone. */
export const SHADCN_TINTED_DESTRUCTIVE = '.bg-destructive\\/10.text-destructive.hover\\:bg-destructive\\/20';

/** #5876: `new-york-v4` puts `text-primary` on its radio, where it is no text: it strokes the edge of the dot, whose inside is
 *  `fill-primary`. The readable link color would ring the dot in a second color, so the radio keeps the fill. */
export const SHADCN_RADIO = '.text-primary[role="radio"]';

/** #6071 (owner decision 2026-12-27 A): the solid Buttons, whose stock hover fades the fill and the label's contrast with it:
 *  the default Button in nova (`/80`) and `new-york-v4` (`/90`), and the older destructive one. Each needs its fill class
 *  too, so a Button whose own `className` replaces the fill is left alone. */
export const SHADCN_SOLID_BUTTONS = {
  primary: ':is(.bg-primary.hover\\:bg-primary\\/80, .bg-primary.hover\\:bg-primary\\/90)',
  destructive: '.bg-destructive.hover\\:bg-destructive\\/90',
} as const;
type Solid = keyof typeof SHADCN_SOLID_BUTTONS;
const SOLID = Object.keys(SHADCN_SOLID_BUTTONS) as Solid[];

/** A solid Button's hover fill in one mode: the role's own, or the rest fill where the label would drop under 4.5:1 on it,
 *  since a brand can set its own hover color, which nothing holds to the label. A brand with an exact button color wears its
 *  `selected` step as `primary` (`SHADCN_EXACT_COLOR_VARS`), so that one's hover goes with it. */
const hoverFill = (h: Handoff, color: Solid, mode: ShadcnMode): string => {
  const [hover, rest, label] = (color === 'primary' && exactPrimary(h) ? ['selected-fill.hover', 'fill.selected', 'on-selected-fill'] : ['fill.hover', 'fill.rest', 'on-fill'])
    .map((r) => `color.interactive.${color}.${r}`) as [string, string, string];
  const [fill, ink] = [hover, label].map((r) => parseEmittedColor(resolveRole(h, r, mode).value));
  return colorValue(h, contrast(fill!, ink!) >= 4.5 ? hover : rest, mode);
};

/** #4472: those fills as variables, in a file with an added brand, where one value can't serve every brand. The names follow
 *  the other `-value` ones (#4309). With one brand there are none, and the rules hold the values. */
const hoverVar = (color: Solid): string => shadowModeVar(`${color}-hover`);
const hoverRows = (h: Handoff, of: Handoff, mode: ShadcnMode): Rows => (h.brands.length ? SOLID.map((c) => [hoverVar(c), hoverFill(of, c, mode)]) : []);

/** Q2997.17 B: stock shadcn's scaffold fades the focus outline to 50% (`outline-ring/50`), below 3:1 on the page. The
 *  registry item restores the full-strength outline the theme's own `ring` was measured at.
 *
 *  #4386 (owner decision 2026-11-24, A for the ring): shadcn's components focus with a box-shadow ring instead, faded
 *  through one of the forms in `SHADCN_RING_FORMS`, which the outline rule never reaches. The second rule sets that
 *  ring's color back to the full `--ring`; the third does the same for the destructive Button's faded focus border.
 *
 *  `SHADCN_RADIO` keeps the older style's radio dot in one color (#5876).
 *
 *  #6164: an invalid field's focus ring is its red at full strength: `destructive` in light. In dark that is only 2.3 to
 *  2.5:1 from the 40% ring the field already wears at rest, so there it is the lighter red the theme gives error text.
 *
 *  #5988: nova's destructive Button is drawn as Prism3's own destructive button is, a solid fill under its `on-fill` ink.
 *  #6071: it and every solid Button hover in the role's own hover fill (`hoverFill`), written as a value per mode, because
 *  shadcn has no variable for it and a new one would be a public name.
 *
 *  All are `!important` because the stock classes live in the later `utilities` layer, and an important declaration in an
 *  earlier layer outranks them. They are tied to shadcn's class names, so a renamed class orphans them;
 *  `lint-shadcn-contrast` draws every form from the classes pinned per style in `schema/shadcn-classes.json`, with these
 *  rules applied, and fails by name when one stops reaching its component. The plain `<brand>.css` carries none of them. */
export const shadcnBaseCss = (h: Handoff): Record<string, unknown> => {
  const hover = (color: Solid, mode: ShadcnMode): Record<string, string> =>
    ({ 'background-color': `${h.brands.length ? `var(--${hoverVar(color)})` : hoverFill(h, color, mode)} !important`,
      // The older destructive Button's label is stock's white, and a red brand's dark fill takes a dark one.
      ...(color === 'destructive' ? { color: 'var(--destructive-foreground) !important' } : {}) });
  // A light-only theme leaves the Buttons to the project under `.dark`, as it leaves the colors.
  const light = (sel: string): string => (hasDark(h) ? sel : `${sel}:not(:where(.dark, .dark *))`);
  const solid: Array<[Solid, string]> = [
    // An exact button color hovers by its own rule (`SHADCN_EXACT_BUTTON_CSS`), which needs the Button's `data-slot`. A link
    // drawn with `buttonVariants()` has none.
    ['primary', exactPrimary(h) ? `${SHADCN_SOLID_BUTTONS.primary}:not([data-slot="button"])` : SHADCN_SOLID_BUTTONS.primary],
    ['destructive', `:is(${SHADCN_TINTED_DESTRUCTIVE}, ${SHADCN_SOLID_BUTTONS.destructive})`],
  ];
  return {
    '@layer base': {
      '*': { '@apply outline-ring': {} },
      [SHADCN_RING_SELECTOR]: { '--tw-ring-color': 'var(--ring) !important' },
      [SHADCN_INVALID_RING_SELECTOR]: { '--tw-ring-color': 'var(--destructive) !important' },
      ...(hasDark(h) ? { [`.dark ${SHADCN_INVALID_RING_SELECTOR}`]: { '--tw-ring-color': `var(--${shadowModeVar('text-color-destructive')}) !important` } } : {}),
      [`.focus-visible\\:border-destructive\\/40:focus-visible${NOT_INVALID}`]: { 'border-color': 'var(--ring) !important' },
      [SHADCN_RADIO]: { 'color': 'var(--primary) !important' },
      ...(exactPrimary(h) ? SHADCN_EXACT_BUTTON_CSS : {}),
      [light(SHADCN_TINTED_DESTRUCTIVE)]: { 'background-color': 'var(--destructive) !important', 'color': 'var(--destructive-foreground) !important' },
      '@media (hover: hover)': Object.fromEntries(solid.flatMap(([color, sel]) => [
        [`${light(sel)}:hover`, hover(color, 'light')],
        ...(hasDark(h) ? [[`.dark ${sel}:hover`, hover(color, 'dark')]] : []),
      ])),
    },
  };
};

/** The exact brand color on shadcn's default Button (#5976), added only for a brand whose filled button carries an edge. Like
 *  the ring rule it is tied to stock names, the Button's `data-slot` and its default variant's `bg-primary`, and is
 *  `!important` for the same reason. */
export const SHADCN_EXACT_BUTTON = '[data-slot="button"].bg-primary';
export const SHADCN_EXACT_BUTTON_CSS = {
  [SHADCN_EXACT_BUTTON]: {
    'background-color': 'var(--primary-fill) !important', color: 'var(--primary-fill-foreground) !important', border: '1px solid var(--primary-fill-edge) !important',
  },
  [`${SHADCN_EXACT_BUTTON}:hover`]: { 'background-color': 'var(--primary-fill-hover) !important' },
} as const;

/** The registry item's `docs` line (owner decision 2026-11-24 A on #4575, wording approved; the font sentence is #4636,
 *  approved by the owner 2026-11-28; "sans and mono fonts" → "fonts" is a DRAFT for the owner, #4806, since a brand
 *  without a code face names no mono font; "Three stock classes" → "Some stock classes" and "the one-class edit" → "the class
 *  edit" are DRAFT too, #5989, since the number depends on the shadcn style): a pointer to the full consumer note, the `### The shadcn/ui theme` section of `apps/studio/README.md`. */
export const SHADCN_DOCS = 'Focus rings draw at full strength. The theme names the brand\'s fonts but doesn\'t load them. Some stock classes still draw text under 4.5:1; the class edit for each is in the Prism3 README: https://github.com/prism-ds/prism3/blob/main/apps/studio/README.md#the-shadcnui-theme';

/** The `registry:theme` item `npx shadcn add <url>` installs. #4752: `cssVars.light` also carries the motion duration
 *  variables (shadcn writes it to `:root`), and `css` the reduced-motion rule, which shadcn 4.23.0 writes into the
 *  consumer's stylesheet as an unlayered `@media` block after `:root`, so it wins there. */
export const shadcnRegistryItem = (h: Handoff): Record<string, unknown> => {
  const { [TAILWIND_PHONE_MEDIA]: there, [TAILWIND_REDUCED_MOTION_MEDIA]: slow, [TAILWIND_PHONE_REDUCED_MEDIA]: both, ...brands } = brandRules(h, (of, mode) => [...colorRows(of, mode), ...textColorVars(of, mode), ...hoverRows(h, of, mode)], (of) => [...radiusRows(of), ...motionVars(h, of, false), ...brandThemeVars(h, of)], true);
  return {
  $schema: 'https://ui.shadcn.com/schema/registry-item.json',
  name: h.brand,
  type: 'registry:theme',
  title: h.brand,
  // DRAFT copy (#2997): the owner settles the wording.
  description: `Generated by the Prism3 engine ${ENGINE_VERSION}, shadcn map ${SHADCN_MAP_VERSION}.`,
  cssVars: {
    theme: Object.fromEntries([...shadcnThemeVars(h), ...TEXT_COLOR_ROWS]),
    light: Object.fromEntries([...shadcnModeVars(h, 'light'), ...textColorVars(h, 'light'), ...hoverRows(h, h, 'light'), ...motionVars(h, h, false), ...brandThemeVars(h, h)]),
    dark: Object.fromEntries(hasDark(h) ? [...shadcnModeVars(h, 'dark'), ...textColorVars(h, 'dark'), ...hoverRows(h, h, 'dark')] : LIGHT_ONLY_DARK),
  },
  css: {
    ...shadcnBaseCss(h),
    ...brands,
    ...mediaRule(TAILWIND_PHONE_MEDIA, phoneVars(h, h), there),
    ...mediaRule(TAILWIND_REDUCED_MOTION_MEDIA, motionVars(h, h, true), slow),
    ...mediaRule(TAILWIND_PHONE_REDUCED_MEDIA, phoneReducedVars(h, h), both),
  },
  docs: hasDark(h) ? SHADCN_DOCS : `${SHADCN_DOCS} ${LIGHT_ONLY_THEME}`,
  };
};

/** A shadow layer as the handoff writes it: color and lengths in DTCG 2025.10 object forms (#4123), or a color alias. */
type Layer = { color: unknown; offsetX: unknown; offsetY: unknown; blur: unknown; spread: unknown; inset?: boolean };

/** A DTCG shadow (one layer or several) as a CSS `box-shadow` value, its colors in `oklch()`. */
export const shadowCss = (h: Handoff, role: string, mode: ShadcnMode): string => {
  const { type, value } = resolveRole(h, role, mode);
  const layers = (Array.isArray(value) ? value : [value]) as Layer[];
  if (type !== 'shadow' || !layers.length) throw new Error(`${h.brand} ${mode}: ${role} is not a shadow (${type})`);
  return layers.map((l) => {
    const color = typeof l.color === 'string' && /^\{/.test(l.color) ? resolveRole(h, l.color.slice(h.root.length + 2, -1), mode).value : l.color;
    const len = [l.offsetX, l.offsetY, l.blur, l.spread].map(dimensionCss).join(' ');
    return `${l.inset ? 'inset ' : ''}${len} ${toOklchCss(color)}`;
  }).join(', ');
};

const shadowRows = (h: Handoff, mode: ShadcnMode): Rows => Object.entries(TAILWIND_SHADOWS).map(([k, role]): [string, string] => [shadowModeVar(k), shadowCss(h, role, mode)]);

/** #5991: the theme's colors switch on the `.dark` class, and Tailwind's own `dark:` classes follow the system setting
 *  until the variant is overridden. This is the override Tailwind's dark mode page gives for a `.dark` class. It covers
 *  the element that wears the class too, where the theme's dark colors already apply. shadcn's own scaffold carries
 *  `(&:is(.dark *))`; Tailwind keeps the later of two definitions, and either one follows the class. */
export const TAILWIND_DARK_VARIANT = '@custom-variant dark (&:where(.dark, .dark *));';

export const tailwindThemeCss = (h: Handoff): string => {
  const block = (sel: string, vars: Array<[string, string]>): string =>
    `${sel} {\n${vars.map(([k, v]) => `  --${k}: ${v};`).join('\n')}\n}\n`;
  const shadows = (mode: ShadcnMode): Array<[string, string]> =>
    shadowRows(h, mode);
  const theme: Array<[string, string]> = [
    ...Object.keys(shadcnColorVars(h)).map((k): [string, string] => [`color-${k}`, `var(--${k})`]),
    ...TEXT_COLOR_ROWS,
    ...Object.entries(TAILWIND_DIMENSIONS).map(([k, role]): [string, string] => [k, k in SHADCN_THEME_VARS ? themeValue(h, k, role) : dimensionValue(h, role)]),
    ...Object.entries(TAILWIND_FONTS).filter((e) => present(h, e)).map(([k, role]): [string, string] => [k, themeValue(h, k, role)]),
    ...Object.keys(TAILWIND_SHADOWS).map((k): [string, string] => [k, `var(--${shadowModeVar(k)})`]),
    ...Object.entries(TAILWIND_MOTION).map(([k, role]): [string, string] => [k, themeValue(h, k, role)]),
  ];
  // In this order: a phone, then reduced motion, which wins over it, then both at once.
  const media = brandCss({
    ...mediaRule(TAILWIND_PHONE_MEDIA, phoneVars(h, h)),
    ...mediaRule(TAILWIND_REDUCED_MOTION_MEDIA, motionVars(h, h, true)),
    ...mediaRule(TAILWIND_PHONE_REDUCED_MEDIA, phoneReducedVars(h, h)),
  });
  return [
    `/* ${h.brand} — a Tailwind v4 theme generated by the Prism3 engine ${ENGINE_VERSION}, tailwind map ${TAILWIND_MAP_VERSION}. Do not edit: regenerate. */\n`,
    ...(hasDark(h) ? [] : [`/* ${LIGHT_ONLY_THEME} */\n`]),
    `${TAILWIND_DARK_VARIANT}\n`,
    block(':root', [...shadcnModeVars(h, 'light'), ...textColorVars(h, 'light'), ...shadows('light'), ...motionVars(h, h, false), ...brandThemeVars(h, h)]),
    block('.dark', hasDark(h) ? [...shadcnModeVars(h, 'dark'), ...textColorVars(h, 'dark'), ...shadows('dark')] : [...LIGHT_ONLY_DARK]),
    ...media,
    block('@theme inline', theme),
    ...brandCss(brandRules(h, (of, mode) => [...colorRows(of, mode), ...textColorVars(of, mode), ...shadowRows(of, mode)],
      (of) => [...radiusRows(of), ...motionVars(h, of, false), ...brandThemeVars(h, of)], true)),
  ].join('\n');
};


/** One web-theme file: `path` is where regen, the CLI and the MCP write it (`shadcn/<brand>.css`), `name` is what a
 *  browser download is called (no directories there), and `text` is its bytes. */
export type WebThemeFile = { path: string; name: string; text: string };

/** The shadcn/ui theme: the plain `:root`/`.dark` CSS, and the registry item (which alone carries the component
 *  rules and the `docs` pointer, `shadcnBaseCss`). The one serialization every surface writes. */
export const shadcnFiles = (h: Handoff): WebThemeFile[] => [
  { path: `shadcn/${h.brand}.css`, name: `${h.brand}.shadcn.css`, text: shadcnCss(h) },
  { path: `shadcn/${h.brand}.registry-item.json`, name: `${h.brand}.shadcn.registry-item.json`, text: `${JSON.stringify(shadcnRegistryItem(h), null, 2)}\n` },
];

/** The Tailwind v4 theme: one self-contained file a project imports after `tailwindcss`. */
export const tailwindFiles = (h: Handoff): WebThemeFile[] => [
  { path: `tailwind/${h.brand}.theme.css`, name: `${h.brand}.tailwind.theme.css`, text: tailwindThemeCss(h) },
];
