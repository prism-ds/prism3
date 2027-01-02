/**
 * Prism3 engine — A BRAND AS MODES (#4472 phase 2, `docs/47-brands-as-modes.md` §3 step 2).
 *
 * `addBrandAsModes(file, incoming)` is a pure translator: it takes a file's brand (`file`) and a second brand's parsed
 * design.md (`incoming`), and returns the file with the second brand added as custom modes, one per appearance the
 * host has on that a custom mode can hold today (light, dark). It writes only today's per-mode fields:
 *
 *   · `brandColors`  — the second brand's primary, and each of its colors that shares a name with one of the host's or is the
 *                      color of its page or inverse section,
 *                      as new palettes (`brandPaletteName`); its grays where their ramp differs from the host's, and
 *                      each status color its design.md sets that differs, marked with the `ramp` they are built as;
 *   · `modePalettes` — each new mode swaps the host's primary, each same-named host color, and the grays and status
 *                      colors above, for the new palette;
 *   · `modeLevers`   — radius, density, tempo, easing roles, shadow, font families, weight roles, heading sizes and
 *                      the italic default, each only where the second brand's value differs from the host's;
 *   · `surfaces`     — each new mode takes the second brand's surfaces for its appearance;
 *   · `overrides`, `modeAnchors` — each new mode takes the second brand's own for its appearance, with each palette
 *                      the override names swapped as `modePalettes` swaps it (a custom mode reads only its own, #1946);
 *   · `customModes`  — the new modes, named by `brandModeName`, each based on its appearance.
 *
 * Everything else the design.md sets is NOT held, and comes back in `dropped`, by field, with the value the file kept
 * instead (owner Q5 A, docs/47 §2.6: import anyway, keep the file's value, name the field). A field is named when its
 * value differs from the host's; a field equal to the host's loses nothing, so it is not named. The comparison runs over
 * both brands' fields, with an unset field read as its default (`UNSET_AS`), so a brand-wide field the FILE sets and the
 * design.md leaves at the default is named too: the new modes inherit the file's value, and the brand would not have.
 *
 * PURE: no I/O, no `node:*`, neither argument mutated. It does not compile either brand; the caller runs `brandTheme`
 * on the result, which validates it as it validates any brand.
 *
 * THE BRAND LAYER (owner 2026-12-09, docs/47 §2.16). Each new mode carries the brand's slug in `customModes[].brand`, so
 * the brand-layer emission can group them into one `brand` mode, and a re-import of the same brand finds them.
 *
 * HIGH CONTRAST is not written here: the engine generates a brand's high-contrast modes on every resolve
 * (`brandHighContrastModes`).
 */
import type { BrandInput, BrandInputAuthored, ImportedMode, ModeLevers, Role, SurfaceMode } from './theme-types';
import { ALL_MODES, holdsStrength } from './theme-types';
import type { TypeGroup, TypographyInput, WeightRoleName } from './theme-type';
import { TYPE_FAMILY_DEFAULT, TYPE_GROUPS, TYPE_WEIGHTS_DEFAULT, WEIGHT_ROLE_DEFAULT, WEIGHT_ROLE_ORDER, PER_MODE_SIZE_GROUPS, deriveFamilies, followedGroup } from './theme-type';
import { BUILTIN_CURVES, EASING_ROLE_DEFAULTS, buildMotion, fileDurationSteps, snapToStep, type MotionPersonality } from './theme-motion';
import { resolveHexAnchors } from './hex-anchors';
import { resolveVocabulary } from './vocabulary';
import { dangerCopiesPrimary, neutralRamp, statusRamp, STATUS_DEFAULTS } from './theme-color';
import { autoPlaceStep, generateRamp, type Step } from './ramp';
import { SHADOW_TINT_DEFAULT } from './theme-shadow';

// ---------------------------------------------------------------------------------------------------------------
// THE NAMING RULE — the one place a brand's mode and palette names are made (#4472, owner 2026-11-29: "keep the
// naming rule in one place"). Owner decision §2.11: the default brand's modes keep today's names (`light`, `dark`), and
// only an added brand's modes carry its name. A later "every mode carries its brand's name" (`harbor-light`) is the
// one-line change of dropping the `isDefault` branch below. The added brand's form is `<brand>-<appearance>` (§2.13)
// and its palettes' `<brand>-<palette>` (§2.14). The brand layer's mode is the brand's slug (§2.16).
// ---------------------------------------------------------------------------------------------------------------

/** The two appearances a custom mode can be based on today. */
export type BrandAppearance = 'light' | 'dark';
/** Every appearance a brand has in the brand layer: the two it is authored in, and the two the engine generates from
 *  them (`brandHighContrastModes`). */
export type LayerAppearance = BrandAppearance | 'hc-light' | 'hc-dark';
export type BrandRef = { slug: string; isDefault: boolean };

/** A brand id as a mode-name segment: lowercase letters, digits and single hyphens. Named apart from `web-themes.ts`'s
 *  `brandSlug`, the public facade's, which keeps case and only turns spaces into hyphens (`Harbor-Coffee`): a mode
 *  name, a palette name and a brand-layer mode need this stricter form (review of PR #4696). */
export const brandModeSlug = (id: string): string => {
  const slug = id.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (!slug) throw new Error(`brand id ${JSON.stringify(id)} has no letter or digit to name its modes with.`);
  return slug;
};

/** The mode a brand's appearance lives in. */
export const brandModeName = (brand: BrandRef, appearance: LayerAppearance): string =>
  brand.isDefault ? appearance : `${brand.slug}-${appearance}`;

/** The file's own brand as a slug: its id's, or its namespace where the id has no letter or digit to take (`日本`). */
export const fileBrandSlug = (id: string, root: string): string => (/[a-z0-9]/i.test(id) ? brandModeSlug(id) : root);

type BrandedMode = NonNullable<BrandInput['customModes']>[number];
/** The first of `name`, `name-2`, `name-3`… that `taken` doesn't hold. */
const freeName = (name: string, taken: ReadonlySet<string>): string => {
  let free = name;
  for (let n = 2; taken.has(free); n++) free = `${name}-${n}`;
  return free;
};
/**
 * EVERY ADDED MODE IS A BRAND (#5642, owner decision Q1 A, docs/47 §4.6). A custom mode with no record is given its own:
 * the brand is named after the mode, as a slug (`a--b` is the brand `a-b`). A name the file's own brand or a recorded one
 * has is theirs, so the mode's takes the next free number (`harbor-2`). Read on every resolve and never stored, so a
 * saved file needs no edit. The mode keeps its own name, so its tokens and its selector do too.
 */
export const modesAsBrands = (customModes: readonly BrandedMode[], fileBrand: string): (BrandedMode & { brand: string })[] => {
  const taken = new Set([fileBrand, ...customModes.flatMap((c) => c.brand ?? [])]);
  return customModes.map((c) => {
    const brand = c.brand ?? freeName(brandModeSlug(c.name), taken);
    taken.add(brand);
    return { ...c, brand };
  });
};

/** A brand's mode the engine generates (docs/47 §2.17): `from` is the brand's authored mode its palettes and non-color
 *  settings come from, and `surfaces` the one whose page it measures against (none: the appearance's default page, for a
 *  brand with no mode of that appearance). */
export type GeneratedMode = { name: string; base: LayerAppearance; brand: string; from: string; surfaces?: string };
/**
 * THE MODES A BRAND DOESN'T HOLD, GENERATED so it has every appearance the file has on (docs/47 §2.3, §2.17): the light or
 * dark it wasn't given (#5642), then its high contrast. A light or dark one takes a free name where `taken` holds its
 * own, and so does a high-contrast one of a brand in `unrecorded` (a mode `modesAsBrands` gave its record): neither is
 * refused, since the file compiled before they were generated. A recorded brand's high contrast keeps its name (Q-HC2).
 */
export const generatedBrandModes = (customModes: readonly BrandedMode[], fileModes: readonly string[], taken: ReadonlySet<string> = new Set(), unrecorded: ReadonlySet<string> = new Set()): GeneratedMode[] => {
  // Every recorded brand's high-contrast names are reserved before any name is picked, so a mode listed before that brand
  // steps aside from them too.
  const used = new Set([...taken, ...customModes.flatMap((c) => (c.brand && !unrecorded.has(c.brand)
    ? (['hc-light', 'hc-dark'] as const).filter((b) => fileModes.includes(b)).map((b) => brandModeName({ slug: c.brand!, isDefault: false }, b)) : []))]);
  return [...new Set(customModes.flatMap((c) => c.brand ?? []))].flatMap((brand) => {
    const mode = (base: BrandAppearance): string | undefined => customModes.find((c) => c.brand === brand && c.base === base)?.name;
    const make = (base: LayerAppearance, from: string, yields: boolean, surfaces?: string): GeneratedMode[] => {
      if (!fileModes.includes(base)) return [];
      const rule = brandModeName({ slug: brand, isDefault: false }, base), name = yields ? freeName(rule, used) : rule;
      used.add(name);
      return [{ name, base, brand, from, ...(surfaces ? { surfaces } : {}) }];
    };
    const sides = (['light', 'dark'] as const).flatMap((family) => {
      const own = mode(family), from = own ?? mode(family === 'light' ? 'dark' : 'light');
      return from === undefined ? [] : [{ family, own, from }];
    });
    return [
      ...sides.flatMap((s) => (s.own ? [] : make(s.family, s.from, true))),
      ...sides.flatMap((s) => make(`hc-${s.family}`, s.from, unrecorded.has(brand), s.own)),
    ];
  });
};
/**
 * THE HIGH-CONTRAST MODES A RECORDED BRAND GETS, one per high-contrast mode the file has on (`fileModes`, docs/47 §2.3).
 * Generated on every resolve and never stored, so a saved file needs no edit and there is nothing to customize. HC light
 * comes from the brand's light and HC dark from its dark; a brand without one takes the other, so a light-only brand
 * still has an HC dark. Empty for a file with no recorded brand.
 */
export const brandHighContrastModes = (customModes: readonly BrandedMode[], fileModes: readonly string[]): GeneratedMode[] =>
  generatedBrandModes(customModes, fileModes.filter((m) => m.startsWith('hc-')));

/** The palette an added brand's color becomes in the file (`primary`, or one of its `brandColors`). */
export const brandPaletteName = (brand: BrandRef, palette: string): string => `${brand.slug}-${palette}`;

/** A brand's mode in the brand layer, the default brand's included (owner, docs/47 §2.16: named after the brand,
 *  `prism3`, not `default`). Its internal per-appearance modes (`brandModeName`) never reach Figma as mode names. */
export const brandLayerModeName = (brand: BrandRef): string => brand.slug;

// ---------------------------------------------------------------------------------------------------------------
// The fate of every input field. `satisfies Record<keyof …>` makes the table complete: a field added to `BrandInput`
// or `TypographyInput` fails a typecheck of this file until someone says what a brand mode does with it, and at run time
// a field missing from the table is still named in `dropped`, never lost.
//   identity — names the added modes and palettes (`brandModeSlug`), so it is always held.
//   mode     — translated into the new modes by the code below.
//   dropped  — not held per brand: named in `dropped` when it differs from the host's.
// ---------------------------------------------------------------------------------------------------------------
type Fate = 'identity' | 'mode' | 'dropped';
const FIELD_FATE = {
  id: 'identity', name: 'dropped', root: 'dropped', modes: 'dropped', customModes: 'dropped',
  primary: 'mode', primaryPins: 'mode', neutral: 'mode', brandColors: 'mode', actionPalette: 'mode', linkPalette: 'mode', roleColors: 'mode',
  surfaces: 'mode', overrides: 'mode', modeAnchors: 'mode', modeLevers: 'dropped', modePalettes: 'dropped',
  status: 'mode', disabledStrategy: 'dropped', disabledMin: 'dropped', iconContrast: 'dropped',
  outlineInteraction: 'dropped', outlineHoverFill: 'dropped', outlineWash: 'dropped', neutralEmphasis: 'dropped',
  raisedSurface: 'dropped', scrimStrength: 'dropped', rampStrength: 'dropped', secondaryTextGround: 'dropped', interactiveGround: 'dropped', interactiveBorder: 'dropped', exactBrandColor: 'dropped',
  glassRoles: 'dropped', radioDot: 'dropped', strictInteractiveContrast: 'dropped', accentPalette: 'dropped',
  interactivePalettes: 'dropped', actionAnchorStep: 'dropped', destructiveAnchorStep: 'dropped', linkStateRungs: 'dropped',
  motionPersonality: 'mode', typography: 'mode', shadow: 'mode', layout: 'dropped', gradients: 'dropped',
  density: 'mode', radiusScale: 'mode', baseMd: 'dropped', controlShape: 'dropped', fieldStyle: 'dropped',
  searchFieldStyle: 'dropped', tagStyle: 'dropped', dialogTitleSize: 'dropped', bannerStyle: 'dropped', icons: 'dropped',
  currentIndicator: 'dropped', componentSizes: 'dropped', rtlComponents: 'dropped', radiusHairline: 'dropped', buttonIcons: 'dropped', buttonContentSize: 'dropped',
  buttonMinWidthMultiplier: 'dropped', buttonLabelWeight: 'dropped', buttonTextHover: 'dropped', buttonBorderWeight: 'dropped', statusSubtleInks: 'dropped',
} as const satisfies Record<keyof BrandInput, Fate>;

const TYPOGRAPHY_FATE = {
  families: 'mode', weightRoles: 'mode', sizes: 'mode', typefaceLibrary: 'dropped', typeScale: 'dropped',
  displayCeiling: 'dropped', titleFloor: 'dropped', captionFloor: 'dropped', sizeFloor: 'dropped', sizeOverrides: 'dropped',
  weights: 'dropped', faces: 'dropped', links: 'dropped', underline: 'dropped', italics: 'dropped', italicDefault: 'mode',
  responsive: 'dropped', lineHeights: 'dropped', letterSpacings: 'dropped', leadingShift: 'dropped', trackingShift: 'dropped',
  tracking: 'dropped', leading: 'dropped', scripts: 'dropped',
} as const satisfies Record<keyof TypographyInput, Exclude<Fate, 'identity'>>;

const MOTION_FATE = {
  tempo: 'mode', easingRoles: 'mode', curves: 'dropped', presets: 'dropped', phonePresets: 'dropped', patterns: 'dropped',
} as const satisfies Record<keyof MotionPersonality, Exclude<Fate, 'identity'>>;

// What an unset field means, for the fields compared below: the schema's `default` (`theme-schema.json`; `test.ts`
// #4472 holds this table to it). A field with no default reads as unset, so any value the other brand sets differs.
export const UNSET_AS: Partial<Record<keyof BrandInput, unknown>> = {
  root: 'prism', disabledStrategy: 'reduced', disabledMin: 3, iconContrast: 'text', outlineInteraction: 'overlay-neutral',
  neutralEmphasis: 'subtle', raisedSurface: 'white', scrimStrength: 'standard', rampStrength: 'held', secondaryTextGround: 'floor',
  interactiveGround: 'floor', interactiveBorder: 'bold', exactBrandColor: false, radioDot: 50, strictInteractiveContrast: false, baseMd: 4, controlShape: 'rounded',
  fieldStyle: 'outline', searchFieldStyle: 'follow', tagStyle: 'pill', dialogTitleSize: 'large', bannerStyle: 'tinted',
  currentIndicator: 'full', radiusHairline: false, buttonIcons: 'attached', buttonContentSize: 'match',
  buttonMinWidthMultiplier: 2.25, buttonLabelWeight: 'emphasis', buttonTextHover: 'text', buttonBorderWeight: 'hairline', statusSubtleInks: false,
};
export const TYPOGRAPHY_UNSET_AS: Partial<Record<keyof TypographyInput, unknown>> = {
  typeScale: 'default', displayCeiling: '3xl', titleFloor: 18, captionFloor: 11, sizeFloor: 10, underline: { thickness: 'auto', offset: 'auto' },
};
// The motion fields a mode doesn't hold are all maps a brand adds to (its own curves, presets and
// patterns), so an empty map adds nothing and reads as unset: `curves: {}` on one side and no `curves` on the other loses
// nothing and is not named. (`theme-schema.json` states no default for them.)
const MOTION_UNSET_AS: Partial<Record<keyof MotionPersonality, unknown>> = { curves: {}, presets: {}, phonePresets: {}, patterns: {} };
// The fields keyed by the brand's own modes. The file's value belongs to the file's own modes, which a new mode never
// reads (#1946), so the file setting one and the design.md not loses the brand nothing: only the design.md's is compared.
const OWN_MODES_FIELDS = new Set<string>(['modes', 'customModes', 'modeLevers', 'modePalettes']);

/** An added brand's duration moved onto the nearest step the file has (owner Q-BL3 A), in ms. */
export type SnappedDuration = { token: string; from: number; to: number };
/** A field the file can't hold per brand, and what the file kept instead. `unset`: the design.md says nothing of it, so the brand lost
 *  only the engine's default. A report leaves those out (`droppedSet`), or more reads as lost than was. */
export type DroppedField = { field: string; kept: string; unset?: true };
/** The dropped fields a design.md really set: what a report lists. */
export const droppedSet = (dropped: readonly DroppedField[]): DroppedField[] => dropped.filter((d) => !d.unset);
/** One setting of an added brand's modes (#6876). `mode` and `appearance` are the color mode it is set in; a setting in
 *  `modeLevers` is the brand's, one value in all of its modes, and has neither. `value` is the file's, absent where the
 *  file has none: somebody took the setting off. */
export type ModeSetting = { map: (typeof PER_MODE_MAPS)[number]; path: string[]; value?: unknown; mode?: string; appearance?: BrandAppearance };
export type BrandModes = {
  /** The host with the second brand's modes added. Pass it to `brandTheme`. */
  input: BrandInput;
  /** The added modes, in the order they were added. A re-import writes the same names, in the same places. */
  modes: { name: string; appearance: BrandAppearance }[];
  /** On a re-import of the same brand: the brand's modes it updated in place (owner E B, docs/47 §2.15). */
  updated: string[];
  /** On a re-import: the brand's palettes from the earlier import that this one no longer takes. They stay in the file,
   *  unchanged, so nothing bound to one loses its value. */
  stalePalettes: string[];
  /** On a re-import: the palettes in the file this one gives another value, by name. The file keeps no record of who made
   *  a color, so one of these may be a person's own, or the brand's from an earlier version (#5976). */
  recoloredPalettes: string[];
  /** On a re-import: each setting of the brand's modes that stayed as the file has it, where the design.md says something else (#6876). */
  kept: ModeSetting[];
  /** On a re-import: each such setting `keeps` turned down, so the design.md's value is in its place. */
  notKept: ModeSetting[];
  /** On a re-import of a brand with no record (#6876): each setting the design.md gave a mode that had none, with its value. Somebody
   *  may have turned it off, or it may be new in this design.md: nothing says which, so it is taken, and named. */
  brought: ModeSetting[];
  /** The high-contrast modes the engine makes for the brand on every resolve, where the file has them on. Never stored. */
  generated: { name: string; appearance: LayerAppearance }[];
  /** Every field the modes don't hold, by field path, with the value the file kept; `unset` on one the design.md leaves out. */
  dropped: DroppedField[];
  /** Each of the brand's durations, at its tempo, that snaps to the file's nearest step (owner Q-BL3 A). */
  snapped: SnappedDuration[];
  /** The host's modes this adds no custom mode for: high contrast, which the engine generates for the brand
   *  (`brandHighContrastModes`), and wireframe, which stays the file's. */
  notAdded: string[];
  /** What the engine read a word or a hex as, from the design.md (vocabulary and hex anchors). */
  notes: string[];
};

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const KEPT_DEFAULT = "the file's default";
const keptOf = (hostValue: unknown): string => (hostValue === undefined ? KEPT_DEFAULT : "the file's value");
/** Both objects' keys, each once, the first object's first. */
const keysOf = <T extends object>(a: T, b: T): (keyof T)[] => [...new Set([...Object.keys(a), ...Object.keys(b)])] as (keyof T)[];

/** The palette a role draws from, as the engine resolves it (`theme-brand.ts`). */
const actionOf = (b: BrandInput): string => b.roleColors?.action ?? b.actionPalette ?? 'primary';
const STATUS_ROLES = ['success', 'warning', 'danger', 'info'] as const satisfies Role[];
/** The colors a brand's own file builds for a status: the ones it sets, else its red primary's for danger
 *  where it sets Delete's step (`dangerCopiesPrimary`), else the
 *  engine's defaults (`theme-brand.ts`). */
const statusSteps = (b: BrandInput, k: (typeof STATUS_ROLES)[number]): Step[] => {
  const s = b.status?.[k];
  if (k === 'danger' && dangerCopiesPrimary(b))
    return generateRamp({ hue: b.primary.h, chroma: b.primary.c, anchor: { oklch: b.primary, stepNum: autoPlaceStep(b.primary.l) }, hold: holdsStrength(b), ...(b.primaryPins?.length ? { palette: 'primary', pins: b.primaryPins } : {}) });
  const { h, chroma } = s ?? STATUS_DEFAULTS[k];
  return statusRamp(h, chroma);
};
const sameSteps = (a: Step[], b: Step[]): boolean => a.length === b.length && a.every((s, i) => s.hex === b[i]!.hex);
/** The per-mode maps an added brand's mode owns an entry in, keyed by the mode's name. */
const PER_MODE_MAPS = ['modePalettes', 'surfaces', 'modeLevers', 'overrides', 'modeAnchors'] as const;

// WHAT A RE-IMPORT KEEPS (#6876). Each of a brand's modes carries what its design.md last gave it (`customModes[].imported`),
// so a setting that differs from that was changed in the file since, by a person.
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
/** Each setting in one mode's entry of `map`, by path. Only `modeLevers` nests: an override's or a surface's `{ palette, step }` is one setting. */
const settingsIn = (map: string, v: unknown, at: string[] = []): [string[], unknown][] => (isObject(v) && (!at.length || map === 'modeLevers')
  ? Object.entries(v).flatMap(([k, x]) => settingsIn(map, x, [...at, k])) : at.length && v !== undefined ? [[at, v]] : []);
/** The same value, its keys in any order. */
const alike = (a: unknown, b: unknown): boolean => (isObject(a) && isObject(b)
  ? Object.keys({ ...a, ...b }).every((k) => alike(a[k], b[k])) : same(a, b));
const withSetting = (o: Record<string, unknown>, [k, ...rest]: string[], v: unknown): void => {
  if (rest.length) {
    if (!isObject(o[k!]) && v !== undefined) o[k!] = {};
    if (isObject(o[k!])) { withSetting(o[k!] as Record<string, unknown>, rest, v); if (!Object.keys(o[k!] as object).length) delete o[k!]; }
  } else if (v === undefined) delete o[k!]; else o[k!] = v;
};
/**
 * `theirs`, the design.md's entry for a mode, with each setting changed in the file since put back (`kept`). With no record of the last
 * import (a brand made in Studio, or added before the record), nothing says who set a value, so each one the file has is kept.
 */
const mergeEntry = <T extends object>(map: ModeSetting['map'], theirs: T, file: unknown, last: unknown, kept: (path: string[], value: unknown) => boolean): T => {
  const out = copy(theirs), key = JSON.stringify;
  const [t, f, l] = [theirs, file, last].map((x) => new Map(settingsIn(map, x).map(([p, v]) => [key(p), v])));
  for (const k of new Set([...f!.keys(), ...l!.keys(), ...t!.keys()])) {
    const mine = f!.get(k);
    if (alike(mine, t!.get(k)) || alike(mine, l!.get(k))) continue;
    const path = JSON.parse(k) as string[];
    if (kept(path, mine)) withSetting(out as Record<string, unknown>, path, copyOf(mine));
  }
  return out;
};
const copyOf = (v: unknown): unknown => (v === undefined ? undefined : copy(v));

/**
 * Add `incoming` (a parsed design.md) to `file` as an added brand: one custom mode per appearance, each carrying the
 * brand's slug in `brand` (docs/47 §2.16), which the brand layer groups into one mode. Throws when it is the file's own
 * brand, or when a mode or palette name it takes is already in the file and isn't this brand's own (owner E A, §2.15).
 *
 * A RE-IMPORT of the same brand updates it in place (owner E B, §2.15). The brand is recognized by its record: the
 * file's custom modes whose `brand` is this brand's slug, and the palettes their `modePalettes` swap in or their `surfaces`
 * name. A color neither names any more is the brand's only while it is exactly the color the brand brings. The result is
 * exactly a fresh import into the file without them, except that each of the brand's modes and palettes keeps its name
 * and its place. A palette the earlier import took and this one doesn't stays as it was, named in `stalePalettes`.
 * One whose value it changes is named in `recoloredPalettes`.
 *
 * A SETTING CHANGED ON ITS MODES SINCE THE LAST IMPORT STAYS (#6876), named in `kept`, unless `keeps` turns it down
 * (`addBrand` does, for one the engine refuses beside the new design.md).
 */
export const addBrandAsModes = (file: BrandInput, incomingAuthored: BrandInputAuthored, keeps: (s: ModeSetting) => boolean = () => true): BrandModes => {
  const hexed = resolveHexAnchors(incomingAuthored);
  const vocab = resolveVocabulary(hexed.input);
  const incoming = vocab.input as BrandInput;
  const notes = [...hexed.notes, ...vocab.notes];
  const dropped: DroppedField[] = [];
  const drop = (field: string, kept: string, isSet = true): void => { dropped.push({ field, kept, ...(isSet ? {} : { unset: true }) }); };

  const brand: BrandRef = { slug: brandModeSlug(incoming.id), isDefault: false };
  const fileBrand: BrandRef = { slug: brandModeSlug(file.id), isDefault: true };
  if (brand.slug === fileBrand.slug) throw new Error(`'${incoming.id}' is the file's own brand, so it can't be added to it as a second brand.`);

  // A RE-IMPORT (§2.15): this brand's own modes and palettes, by its record. `host` is the file without them, so every
  // line below reads it as a fresh import would; `input` puts each back in its place at the end.
  const own = (file.customModes ?? []).filter((c) => c.brand === brand.slug);
  const ownNames = new Set(own.map((c) => c.name));
  const fileColorNames = new Set((file.brandColors ?? []).map((c) => c.name));
  // The brand's own palettes are the ones an import CREATED: `brandPaletteName(brand, k)` for each palette `k` its modes
  // swap, which the file holds. A palette the designer later pointed a brand mode at (one of the file's own) isn't named
  // that way, so a re-import never counts it stale (review of PR #4696, should-fix 3). Another mode borrowing one of the
  // brand's palettes doesn't make it the file's: it stays the brand's, recolored in place, and the borrower follows (the
  // fix-delta review). When the person can rename a palette at import (docs/47 §2.14, phase 6), the record has to carry
  // that name too.
  // A page or inverse section's palette (#5976) is under no swap, so it is read off the mode's `surfaces`, by the same name rule.
  const named = (sf: SurfaceMode | undefined): string[] => Object.values(sf ?? {}).flatMap((x) => (x && typeof x === 'object' && x.palette.startsWith(brandPaletteName(brand, '')) ? [x.palette] : []));
  const ownPalettes = new Set([...own.flatMap((c) => Object.keys(file.modePalettes?.[c.name] ?? {})).map((k) => brandPaletteName(brand, k)), ...own.flatMap((c) => named(file.surfaces?.[c.name]))]
    .filter((p) => fileColorNames.has(p)));
  const host: BrandInput = copy(file);
  if (own.length) {
    host.customModes = (host.customModes ?? []).filter((c) => !ownNames.has(c.name));
    if (!host.customModes.length) delete host.customModes;
    host.brandColors = (host.brandColors ?? []).filter((c) => !ownPalettes.has(c.name));
    for (const key of PER_MODE_MAPS) {
      const map = host[key] as Record<string, unknown> | undefined;
      if (!map) continue;
      for (const name of ownNames) delete map[name];
      if (!Object.keys(map).length) delete host[key];
    }
  }

  // Appearances: every one the host has on that a custom mode can hold (owner Q2 A, docs/47 §2.3), and on a re-import
  // every one the brand already has a mode for, so none of its modes is left behind with the earlier import's values.
  const hostModes = host.modes ?? ALL_MODES;
  const appearances = (['light', 'dark'] as const).filter((a) => hostModes.includes(brandModeName(fileBrand, a)) || own.some((c) => c.base === a));
  const notAdded = hostModes.filter((m) => !(appearances as readonly string[]).includes(m));
  const taken = new Set<string>([...hostModes, 'wireframe', ...(host.customModes ?? []).map((c) => c.name),
    ...brandHighContrastModes(host.customModes ?? [], hostModes).map((c) => c.name)]);
  // A custom mode with no record is already a brand, named after it (`modesAsBrands`). Adding a brand of that name would
  // take its `brand` mode in Figma and move the custom mode to `<name>-2`, so frames set to it would show the added brand.
  // Read with the file's records, not the host's: on a re-import the brand's own name is taken, so no mode has it.
  const worn = modesAsBrands(file.customModes ?? [], fileBrand.slug).find((c, i) => c.brand === brand.slug && file.customModes![i]!.brand === undefined);
  if (worn) throw new Error(`the file already has a mode named '${worn.name}', which is the brand '${brand.slug}', so ${incoming.id} is not added. Rename or remove that mode, then add ${incoming.id} again.`);
  // On a re-import, each appearance keeps the name the brand's mode has in the file.
  const modes = appearances.map((appearance) => ({ name: own.find((c) => c.base === appearance)?.name ?? brandModeName(brand, appearance), appearance }));
  // Its generated high-contrast modes take names too, and are refused in the same words.
  const generated = brandHighContrastModes(modes.map((m) => ({ name: m.name, base: m.appearance, brand: brand.slug })), hostModes)
    .map((g) => ({ name: g.name, appearance: g.base }));
  for (const m of [...modes, ...generated]) if (taken.has(m.name)) throw new Error(`the file already has a mode named '${m.name}', the name ${incoming.id}'s ${m.appearance} mode takes, so ${incoming.id} is not added. Rename or remove that mode, then add ${incoming.id} again.`);

  // Colors. The second brand's primary, and each of its colors named like one of the host's, become palettes; each
  // new mode swaps the host palette for its counterpart. A color with no counterpart has nothing in the file to stand
  // in for, so it is named and not added.
  const hostColors = host.brandColors ?? [];
  const hostColorNames = new Set(hostColors.map((c) => c.name));
  // #5534: a color's extra pins go with it into its palette in the file, so an added brand's pinned steps stay pinned.
  const added: NonNullable<BrandInput['brandColors']> =
    [{ name: brandPaletteName(brand, 'primary'), oklch: incoming.primary, ...(incoming.primaryPins?.length ? { pins: incoming.primaryPins } : {}) }];
  const swap: Record<string, string> = { primary: brandPaletteName(brand, 'primary') };
  // A color one of its pages or inverse sections is on (#5976) comes in too, though the file has none by that name to swap: the mode's
  // `surfaces` name it. No role draws from it, so it is no part of the swap.
  const underneath = new Set((appearances as readonly string[]).flatMap((a) => Object.values((incoming.surfaces as Record<string, SurfaceMode | undefined> | undefined)?.[a] ?? {}))
    .flatMap((x) => (x && typeof x === 'object' ? [x.palette] : [])));
  const onSurface: Record<string, string> = {};
  for (const c of incoming.brandColors ?? []) {
    if (hostColorNames.has(c.name) || underneath.has(c.name)) {
      added.push({ name: brandPaletteName(brand, c.name), oklch: c.oklch, ...(c.pins?.length ? { pins: c.pins } : {}), ...(c.ramp ? { ramp: c.ramp } : {}) });
      (hostColorNames.has(c.name) ? swap : onSurface)[c.name] = brandPaletteName(brand, c.name);
    } else drop(`brandColors.${c.name}`, "the file's palettes: it has no color by that name to swap");
  }
  // Its grays come in when any shade differs from the file's, and each status color only when its design.md sets it and a
  // shade differs (docs/47 §2.4, §2.14): a palette that adds nothing to look at is 20 variables for nothing. Its grays are
  // taken as they resolve now, so Follow primary becomes the hue it follows.
  const graysI = incoming.neutral && neutralRamp(incoming.neutral, incoming.primary), graysH = host.neutral && neutralRamp(host.neutral, host.primary);
  if (graysI && !(graysH && sameSteps(graysI.steps, graysH.steps))) {
    const { anchor, pins } = incoming.neutral, name = brandPaletteName(brand, 'neutral');
    added.push({ name, oklch: anchor ?? { l: 0.5, c: graysI.chroma, h: graysI.hue }, ...(pins?.length ? { pins } : {}), ramp: anchor ? 'pinned-neutral' : 'neutral' });
    swap.neutral = name;
  } else if (!graysI && host.neutral) drop('neutral', "the file's value", false);
  for (const k of STATUS_ROLES) {
    const s = incoming.status?.[k];
    // A status either brand points at another palette is the role choice named below; its own color then has no role to fill.
    if ([host, incoming].some((b) => (b.roleColors?.[k] ?? k) !== k)) { if (s || host.status?.[k]) drop(`status.${k}`, `the file's choice: ${k} draws from ${host.roleColors?.[k] ?? k}`, !!s); continue; }
    if (sameSteps(statusSteps(incoming, k), statusSteps(host, k))) continue;
    if (s) { swap[k] = brandPaletteName(brand, k); added.push({ name: swap[k]!, oklch: { l: s.l, c: s.chroma, h: s.h }, ramp: k }); }
    else drop(`status.${k}`, keptOf(host.status?.[k]), k === 'danger' && dangerCopiesPrimary(incoming));   // a red brand's own danger is its primary, which it set
  }

  // The roles each brand points at a palette. The mode holds a choice only when the swap already carries it.
  const swapped = (p: string): string => swap[p] ?? p;
  // The palette the second brand means: its own copy where the file holds one, its unheld color's name otherwise (which
  // no mode draws from, so the check below names it), or a palette both brands share (the file's grays or a status).
  const theirs = (p: string): string => swap[p] ?? ((incoming.brandColors ?? []).some((c) => c.name === p) ? brandPaletteName(brand, p) : p);
  const roleChecks: [field: string, hostPalette: string, incomingPalette: string][] = [
    [incoming.roleColors?.action !== undefined ? 'roleColors.action' : 'actionPalette', actionOf(host), actionOf(incoming)],
    ['linkPalette', host.linkPalette ?? actionOf(host), incoming.linkPalette ?? actionOf(incoming)],
    ...STATUS_ROLES.map((r): [string, string, string] => [`roleColors.${r}`, host.roleColors?.[r] ?? r, incoming.roleColors?.[r] ?? r]),
  ];
  // An action or link color always counts as set: with no choice of its own, what the mode doesn't draw from is the brand's own primary.
  // So does a red brand's danger, which is its primary too.
  for (const [field, h, i] of roleChecks) if (swapped(h) !== theirs(i))
    drop(field, `the file's choice: the mode draws from ${swapped(h)}`, !STATUS_ROLES.some((r) => field === `roleColors.${r}` && incoming.roleColors?.[r] === undefined && !(r === 'danger' && dangerCopiesPrimary(incoming))));

  // Non-color levers: each set only where the second brand's value differs from the host's.
  const levers: ModeLevers = {};
  const rI = incoming.radiusScale ?? 1, rH = host.radiusScale ?? 1;
  if (rI !== rH) levers.radius = rI;
  const dI = incoming.density ?? 'comfortable', dH = host.density ?? 'comfortable';
  if (dI !== dH) levers.density = dI;
  const mI = incoming.motionPersonality ?? {}, mH = host.motionPersonality ?? {};
  const tI = mI.tempo ?? 'standard', tH = mH.tempo ?? 'standard';
  if (tI !== tH) levers.tempo = tI;
  // Its durations at that tempo snap to the file's own steps (owner Q-BL3 A, docs/47 §4.3): `brandTheme` does the snap
  // for a brand's mode; the report names each one here, by token, from and to.
  const snapped: SnappedDuration[] = [];
  // A file whose own motion doesn't compile has no steps to name; `brandTheme` refuses it on its own.
  const motionOf = (p: MotionPersonality) => { try { return buildMotion(p); } catch { return undefined; } };
  const fileMotion = tI !== tH ? motionOf(mH) : undefined, at = tI !== tH ? motionOf({ ...mH, tempo: tI }) : undefined;
  if (fileMotion && at) {
    const steps = fileDurationSteps(fileMotion);
    const name = (token: string, ms: number): void => { const to = snapToStep(ms, steps); if (to !== ms) snapped.push({ token, from: ms, to }); };
    for (const [role, ms] of Object.entries(at.duration)) name(`motion.duration.${role}`, ms);
    for (const [role, ms] of Object.entries(at.durationReduced)) name(`motion.duration-reduced.${role}`, ms);
    name('motion.stagger', at.stagger);
  }
  const hostCurves = new Set([...Object.keys(BUILTIN_CURVES), ...Object.keys(mH.curves ?? {})]);
  const easings: Record<string, string> = {};
  for (const { role, curve } of EASING_ROLE_DEFAULTS) {
    const cI = mI.easingRoles?.[role] ?? curve, cH = mH.easingRoles?.[role] ?? curve;
    if (cI === cH) continue;
    if (hostCurves.has(cI)) easings[role] = cI;
    else drop(`motionPersonality.easingRoles.${role}`, `the file's curve, ${cH}: '${cI}' is a curve the file doesn't have`);
  }
  if (Object.keys(easings).length) levers.easings = easings;
  for (const k of keysOf(mI, mH))
    if (MOTION_FATE[k] === 'dropped' && !same(mI[k] ?? MOTION_UNSET_AS[k], mH[k] ?? MOTION_UNSET_AS[k])) drop(`motionPersonality.${k}`, keptOf(mH[k]), mI[k] !== undefined);

  const sI = incoming.shadow ?? {}, sH = host.shadow ?? {};
  const shadow: NonNullable<ModeLevers['shadow']> = {};
  if ((sI.softness ?? 1) !== (sH.softness ?? 1)) shadow.softness = sI.softness ?? 1;
  // The tint each brand's shadow draws with: its own hue, else its grays'. The mode states it, since a mode that states
  // none takes the file's. A gray brand's shadow has no hue, which a mode can't say, so that one stays the file's.
  const tintOf = (s: typeof sI, grays: typeof graysI) => ({ hue: s.tint?.hue ?? grays?.tintHue ?? null, amount: s.tint?.amount ?? SHADOW_TINT_DEFAULT });
  const tintI = tintOf(sI, graysI), tintH = tintOf(sH, graysH);
  if (!same(tintI, tintH) && (tintI.amount || tintH.amount)) {
    if (tintI.hue !== null) shadow.tint = { hue: tintI.hue, amount: tintI.amount };
    else if (tintI.amount === 0 || tintH.hue === null) shadow.tint = { amount: tintI.amount };
    else drop('shadow.tint', "the file's tint: the brand's grays have no hue for its shadow to follow");
  }
  if (Object.keys(shadow).length) levers.shadow = shadow;

  const yI: TypographyInput = incoming.typography ?? {}, yH: TypographyInput = host.typography ?? {};
  const families: NonNullable<ModeLevers['families']> = {};
  // #5997: what a category with no font of its own draws in, `body` before `caption` and `label` before `eyebrow`, as
  // `TYPE_GROUPS` runs. The mode's is read with the fonts already written for it, since the mode's captions follow its own body.
  const drawsIn = (fam: TypographyInput['families'], g: TypeGroup, pins: TypographyInput['faces']): string | string[] =>
    fam?.[g] ?? fam?.[followedGroup(fam, g, pins) ?? g] ?? TYPE_FAMILY_DEFAULT[g].face;
  for (const g of TYPE_GROUPS as readonly TypeGroup[]) {
    const fH = yH.families?.[g], fI = yI.families?.[g];
    if (fH === null) { if (fI !== undefined && fI !== null) drop(`typography.families.${g}`, 'the file ships no face for this category'); continue; }
    if (fI === null) { drop(`typography.families.${g}`, "the file's face: a mode can't turn a category off"); continue; }
    const want = drawsIn(yI.families, g, yI.faces);
    if (!same(want, drawsIn({ ...yH.families, ...families }, g, yH.faces))) families[g] = copy(want);
  }
  if (Object.keys(families).length) levers.families = families;
  // A mode keeps the file's variable-font flags (`ModeLevers.families` has no `variable`).
  if (!same(yI.families?.variable ?? false, yH.families?.variable ?? false)) drop('typography.families.variable', keptOf(yH.families?.variable), yI.families?.variable !== undefined);
  // Weight roles (#5518). A mode holds a number per ROLE, not which roles each category ships (`weights` is dropped: the
  // file's roles stand). So a category whose roles differ between the two brands is carried by PLACE: where it ships as
  // many roles in both, the file's role at each place takes the second brand's number for its role at that place. Aurora's
  // `display: [strong]` (700) onto Prism3's `display: [max]` gives `max: 700`, so its headings draw at its own 700 rather
  // than at Aurora's `max`, 900, a weight its face lacks. A role no category places, or whose categories ask for two
  // different numbers, keeps the second brand's number for the role itself, and a conflict is named in `dropped`.
  const numI = (r: WeightRoleName): number => yI.weightRoles?.[r] ?? WEIGHT_ROLE_DEFAULT[r];
  // Lightest to heaviest is `WEIGHT_ROLE_ORDER`, not the authored order: the engine reads a category's list in any order (a brand
  // may write `[strong, default]`), so each list is sorted before the two are zipped by place.
  const rolesOf = (y: TypographyInput, g: TypeGroup): readonly WeightRoleName[] => {
    const list = y.weights?.[g] ?? TYPE_WEIGHTS_DEFAULT[g];
    return WEIGHT_ROLE_ORDER.filter((r) => list.includes(r));
  };
  const placed = new Map<WeightRoleName, Map<number, TypeGroup[]>>();
  for (const g of TYPE_GROUPS as readonly TypeGroup[]) {
    if (yH.families?.[g] === null || (g === 'code' && !yH.families?.code)) continue;   // a category the file doesn't ship
    const rH = rolesOf(yH, g), rI = rolesOf(yI, g);
    if (rH.length !== rI.length) continue;
    rH.forEach((r, i) => {
      const at = placed.get(r) ?? new Map<number, TypeGroup[]>();
      const n = numI(rI[i]!);
      at.set(n, [...(at.get(n) ?? []), g]);
      placed.set(r, at);
    });
  }
  const weights: Partial<Record<WeightRoleName, number>> = {};
  for (const role of Object.keys(WEIGHT_ROLE_DEFAULT) as WeightRoleName[]) {
    const at = placed.get(role);
    if (at && at.size > 1)
      drop(`typography.weights.${role}`, `the second brand's ${role}, ${numI(role)}: its categories on the file's '${role}' ask for ${[...at].map(([n, gs]) => `${n} (${gs.join(', ')})`).join(' and ')}`, !!(yI.weights || yI.weightRoles));
    const wI = at?.size === 1 ? [...at.keys()][0]! : numI(role), wH = yH.weightRoles?.[role] ?? WEIGHT_ROLE_DEFAULT[role];
    if (wI !== wH) weights[role] = wI;
  }
  if (Object.keys(weights).length) levers.weights = weights;
  const typeSizes: NonNullable<ModeLevers['typeSizes']> = {};
  for (const group of keysOf(yI.sizes ?? {}, yH.sizes ?? {}) as string[]) {
    const rungs = (yI.sizes as Record<string, Record<string, number> | undefined> | undefined)?.[group];
    if (!(PER_MODE_SIZE_GROUPS as string[]).includes(group)) {
      if (!same(rungs, (yH.sizes as Record<string, unknown> | undefined)?.[group])) drop(`typography.sizes.${group}`, keptOf((yH.sizes as Record<string, unknown> | undefined)?.[group]), rungs !== undefined);
      continue;
    }
    const hostRungs = (yH.sizes as Record<string, Record<string, number>> | undefined)?.[group] ?? {};
    const diff = Object.entries(rungs ?? {}).filter(([rung, px]) => hostRungs[rung] !== px);
    if (diff.length) typeSizes[group as keyof typeof typeSizes] = Object.fromEntries(diff);
  }
  for (const [group, rungs] of Object.entries(yH.sizes ?? {}))
    for (const rung of Object.keys(rungs ?? {}))
      if ((PER_MODE_SIZE_GROUPS as string[]).includes(group) && (yI.sizes as Record<string, Record<string, number>> | undefined)?.[group]?.[rung] === undefined)
        drop(`typography.sizes.${group}.${rung}`, "the file's size: the mode can only set a size, not return one to the default", false);
  if (Object.keys(typeSizes).length) levers.typeSizes = typeSizes;
  // The italic default (#5348, owner A): the second brand's list becomes its modes' `modeLevers.<mode>.italicDefault`,
  // which REPLACES the file's list there (#5204), so `[]` sets upright a category the file sets italic. A mode keeps the
  // file's `italics` and `faces`, and the engine refuses a mode's italic category that either names (or one the file
  // ships no face for): each such category stays upright in the mode, and is named. The two new reasons are approved by the owner, 2027-01-01 (#5348).
  const italicOf = (y: TypographyInput): TypeGroup[] => TYPE_GROUPS.filter((g) => Array.isArray(y.italicDefault) && y.italicDefault.includes(g));
  const italicH = italicOf(yH);
  if (!same(italicOf(yI), italicH)) {
    // The engine's own test of "the file binds a face for it" (`theme-brand.ts`), so an omitted `code` (bound only
    // when named, #4806) is held as a `null` one is (review of #5513).
    const boundH = new Set(deriveFamilies(yH.families).map((b) => b.group));
    const italicHeld = italicOf(yI).filter((g) => {
      const why = !boundH.has(g) ? 'the file ships no face for this category'
        : (yH.italics ?? []).includes(g) ? "upright: the file gives this text type both upright and italic styles (typography.italics)"
        : Object.values(yH.faces?.[g] ?? {}).some(Boolean) ? "upright: the file sets this text type's font styles by hand (typography.faces)" : '';
      if (why) drop(`typography.italicDefault.${g}`, why);
      return !why;
    });
    if (!same(italicHeld, italicH)) levers.italicDefault = italicHeld;
  }
  // #5537: a category's roles are a set, read in `WEIGHT_ROLE_ORDER` whatever order the file writes them in, so two lists
  // that differ only in order lose nothing and are not named.
  const ordered = (k: keyof TypographyInput, v: unknown): unknown => (k !== 'weights' || !v ? v
    : TYPE_GROUPS.map((g) => { const l = (v as NonNullable<TypographyInput['weights']>)[g]; return l && WEIGHT_ROLE_ORDER.filter((r) => l.includes(r)); }));
  for (const k of keysOf(yI, yH))
    if (TYPOGRAPHY_FATE[k] === 'dropped' && !same(ordered(k, yI[k] ?? TYPOGRAPHY_UNSET_AS[k]), ordered(k, yH[k] ?? TYPOGRAPHY_UNSET_AS[k]))) drop(`typography.${k}`, keptOf(yH[k]), yI[k] !== undefined);

  // Surfaces: each mode takes the second brand's surfaces for its appearance (`{}` is the defaults). A band that names a
  // palette (#898, #5976) names the brand's own copy of it, which came in above. One on a palette neither brand has is named, and the
  // mode keeps the default there: written, it would refuse the whole file (#5819).
  const surfacesI = (incoming.surfaces ?? {}) as Record<string, SurfaceMode | undefined>;
  for (const key of Object.keys(surfacesI))
    if (!(appearances as readonly string[]).includes(key)) drop(`surfaces.${key}`, `nothing: ${incoming.id} gets no ${key} mode in the file`);
  const ownSurfaces = (appearance: string): SurfaceMode => Object.fromEntries(Object.entries(copy(surfacesI[appearance] ?? {})).flatMap(([k, x]): Array<[string, typeof x]> => {
    if (!x || typeof x !== 'object' || !('palette' in x)) return [[k, x]];
    if (onSurface[x.palette] === undefined && swap[x.palette] === undefined && !heldPalettes.has(x.palette)) { drop(`surfaces.${appearance}.${k}`, `the engine's default: the file has no ${x.palette} palette for the surface to point at`); return []; }
    return [[k, { ...x, palette: onSurface[x.palette] ?? swapped(x.palette) }]];
  }));

  // Overrides and anchors: each new mode takes the second brand's own for its appearance. An override's palette is
  // swapped as the mode swaps it; one naming a color the file doesn't hold has nothing to point at, so it is named.
  // An anchor's key is an interactive column (primary, destructive, an interactive palette); the mode holds the
  // primary and destructive columns, and one of the file's own interactive palettes.
  const heldPalettes = new Set<string>(['primary', 'neutral', ...STATUS_ROLES, ...hostColorNames]);
  // The file's interactive columns as the engine names them (`theme-brand.ts`): an entry's `name`, else its palette; a
  // bare `accentPalette` is the one column `accent`.
  const hostColumns = new Set<string>(['primary', 'destructive', ...(Array.isArray(host.interactivePalettes)
    ? host.interactivePalettes.map((e) => (typeof e === 'string' ? e : e.name ?? e.palette))
    : host.interactivePalettes === undefined && host.accentPalette !== undefined ? ['accent'] : [])]);
  const overridesOut: Record<string, Record<string, { palette: string; step: string | number }>> = {};
  const overridesI = (incoming.overrides ?? {}) as Record<string, Record<string, { palette: string; step: string | number }> | undefined>;
  for (const key of Object.keys(overridesI)) {
    const m = modes.find((x) => x.appearance === key);
    if (!m) { drop(`overrides.${key}`, `nothing: ${incoming.id} gets no ${key} mode in the file`); continue; }
    for (const [role, ref] of Object.entries(overridesI[key] ?? {})) {
      const own = swap[ref.palette] ?? onSurface[ref.palette], p = own ?? ref.palette;
      if (own === undefined && !heldPalettes.has(p)) { drop(`overrides.${key}.${role}`, `the engine's step: the file has no ${ref.palette} palette for the override to point at`); continue; }
      // A color of a button set the file doesn't have would be written and never read (#6376).
      const column = /^(?:inverse\.)?interactive\.([^.]+)\./.exec(role)?.[1];
      if (column !== undefined && column !== 'neutral' && !hostColumns.has(column)) { drop(`overrides.${key}.${role}`, `nothing: the file has no ${column} interactive column`); continue; }
      (overridesOut[m.name] ??= {})[role] = { ...ref, palette: p };
    }
  }
  const anchorsOut: Record<string, Record<string, number>> = {};
  const anchorsI = (incoming.modeAnchors ?? {}) as Record<string, Record<string, number> | undefined>;
  for (const key of Object.keys(anchorsI)) {
    const m = modes.find((x) => x.appearance === key);
    if (!m) { drop(`modeAnchors.${key}`, `nothing: ${incoming.id} gets no ${key} mode in the file`); continue; }
    for (const [column, step] of Object.entries(anchorsI[key] ?? {})) {
      if (!hostColumns.has(column)) { drop(`modeAnchors.${key}.${column}`, `the engine's anchor: the file has no ${column} interactive column`); continue; }
      (anchorsOut[m.name] ??= {})[column] = step;
    }
  }

  // Every other field either brand sets, an unset one read as its default.
  for (const k of keysOf(incoming, host)) {
    if (!Object.prototype.hasOwnProperty.call(FIELD_FATE, k)) { if (incoming[k] !== undefined) drop(k, 'nothing: a brand mode does not hold this field'); continue; }
    if (FIELD_FATE[k] !== 'dropped' || (OWN_MODES_FIELDS.has(k) && incoming[k] === undefined)) continue;
    if (!same(incoming[k] ?? UNSET_AS[k], host[k] ?? UNSET_AS[k])) drop(k, keptOf(host[k]), incoming[k] !== undefined);
  }

  // What the design.md gives each mode, then what was changed in the file since, put back (#6876). The non-color settings are
  // the brand's, so they are read once, from its first mode, and go to every mode.
  const given = modes.map((m): ImportedMode => ({
    modePalettes: { ...swap }, surfaces: ownSurfaces(m.appearance),
    ...(Object.keys(levers).length ? { modeLevers: levers } : {}),
    ...(overridesOut[m.name] ? { overrides: overridesOut[m.name] } : {}), ...(anchorsOut[m.name] ? { modeAnchors: anchorsOut[m.name] } : {}),
  }));
  const kept: ModeSetting[] = [], notKept: ModeSetting[] = [], brought: ModeSetting[] = [];
  const merged = (map: ModeSetting['map'], theirs: object | undefined, c: BrandedMode, where: Pick<ModeSetting, 'mode' | 'appearance'>): object => {
    const mine = (file[map] as Record<string, unknown> | undefined)?.[c.name], has = new Set(settingsIn(map, mine).map(([p]) => p.join('\n')));
    if (!c.imported) for (const [path, value] of settingsIn(map, theirs)) if (!has.has(path.join('\n'))) brought.push({ map, path, value, ...where });
    return mergeEntry(map, theirs ?? {}, mine, c.imported?.[map], (path, value) => {
      const s: ModeSetting = { map, path, ...(value === undefined ? {} : { value }), ...where }, keep = keeps(s);
      (keep ? kept : notKept).push(s);
      return keep;
    });
  };
  const entries = modes.map((m, i): ImportedMode => {
    const c = own.find((x) => x.name === m.name);
    return c ? Object.fromEntries(PER_MODE_MAPS.filter((k) => k !== 'modeLevers').map((k) => [k, merged(k, given[i]![k], c, { mode: m.name, appearance: m.appearance })])) : given[i]!;
  });
  const leversNow = own.length ? merged('modeLevers', levers, own[0]!, {}) as ModeLevers : levers;
  // A color no mode is left on is not brought in again: a changed page or swap was its only use.
  if (own.length) {
    const on = new Set(entries.flatMap((e) => [...Object.values(e.modePalettes ?? {}), ...[...Object.values(e.surfaces ?? {}), ...Object.values(e.overrides ?? {})].flatMap((x) => (isObject(x) ? [x.palette as string] : []))]));
    for (let i = added.length; i--;) if (!on.has(added[i]!.name)) added.splice(i, 1);
  }
  // A name the file already has is refused, but for a color an earlier import left with nothing naming it: its page was changed, or a
  // version without it was added since. The file keeps no record of who made it, so it counts as the brand's only when the brand is
  // already here and the color is exactly the one it brings, which writes no new value. Any other may be a person's own.
  for (const a of added) if (hostColorNames.has(a.name)) if (own.length && same(a, hostColors.find((c) => c.name === a.name))) ownPalettes.add(a.name); else throw new Error(`the file already has a color named '${a.name}', the name one of ${incoming.id}'s colors takes, so ${incoming.id} is not added. Rename or remove that color, then add ${incoming.id} again.`);

  // Each of the brand's modes and palettes goes back where the file had it (a re-import); a new one goes last.
  const input: BrandInput = copy(host);
  const typed = (incoming.name ?? incoming.id).trim();
  const newModes = modes.map((m, i) => ({ name: m.name, base: m.appearance, brand: brand.slug, imported: copy({ name: typed, ...given[i]! }) }));
  const fileModes = file.customModes ?? [];
  input.customModes = [
    ...fileModes.map((c) => (ownNames.has(c.name) ? newModes.find((m) => m.name === c.name) ?? copy(c) : copy(c))),
    ...newModes.filter((m) => !fileModes.some((c) => c.name === m.name)),
  ];
  const stalePalettes = [...ownPalettes].filter((p) => !added.some((a) => a.name === p));
  const valueOf = ({ oklch: { l, c, h }, pins, ramp }: (typeof added)[number]): unknown => [l, c, h, pins, ramp];
  const recoloredPalettes = (file.brandColors ?? []).filter((c) => ownPalettes.has(c.name) && added.some((a) => a.name === c.name && !same(valueOf(a), valueOf(c)))).map((c) => c.name);
  input.brandColors = [
    ...(file.brandColors ?? []).map((c) => (ownPalettes.has(c.name) ? copy(added.find((a) => a.name === c.name) ?? c) : copy(c))),
    ...added.filter((a) => !ownPalettes.has(a.name)).map(copy),
  ];
  input.modePalettes = { ...(input.modePalettes ?? {}) };
  input.surfaces = { ...(input.surfaces ?? {}) };
  for (const [i, m] of modes.entries()) {
    const e = { ...entries[i]!, modeLevers: leversNow };
    input.modePalettes[m.name] = copy(e.modePalettes ?? {});
    input.surfaces[m.name] = copy(e.surfaces ?? {});
    for (const k of ['modeLevers', 'overrides', 'modeAnchors'] as const)
      if (Object.keys(e[k] ?? {}).length) input[k] = { ...(input[k] ?? {}), [m.name]: copy(e[k]) } as never;
  }
  return { input, modes, generated, updated: modes.map((m) => m.name).filter((n) => ownNames.has(n)), stalePalettes, recoloredPalettes, kept, notKept, brought, dropped, snapped, notAdded, notes };
};

/**
 * `addBrandAsModes`, with what it kept asked of the engine: `takes` says whether it builds a file. A setting kept on a brand added again
 * can be one the engine refuses beside the new design.md, such as a heading size under the next one down. Then each is tried in turn, and
 * one that doesn't fit takes the design.md's value and is named in `notKept`. A file refused with none of them kept comes back as it
 * was, for the caller to refuse in the engine's words.
 */
export const addBrand = (file: BrandInput, incoming: BrandInputAuthored, takes: (input: BrandInput) => boolean): BrandModes => {
  const all = addBrandAsModes(file, incoming);
  if (!all.kept.length || takes(all.input)) return all;
  const id = (s: ModeSetting): string => JSON.stringify([s.map, s.mode, s.path]), held = new Set<string>();
  const now = (): BrandModes => addBrandAsModes(file, incoming, (s) => held.has(id(s)));
  if (!takes(now().input)) return all;
  for (const s of all.kept) { held.add(id(s)); if (!takes(now().input)) held.delete(id(s)); }
  return now();
};
