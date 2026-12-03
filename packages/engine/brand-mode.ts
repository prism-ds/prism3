/**
 * Prism3 engine — A BRAND AS MODES (#4472 phase 2, `docs/47-brands-as-modes.md` §3 step 2).
 *
 * `addBrandAsModes(host, incoming)` is a pure translator: it takes a file's brand (`host`) and a second brand's parsed
 * design.md (`incoming`), and returns the host with the second brand added as custom modes, one per appearance the
 * host has on that a custom mode can hold today (light, dark). It writes only today's per-mode fields:
 *
 *   · `brandColors`  — the second brand's primary, and each of its colors that shares a name with one of the host's,
 *                      as new palettes (`brandPaletteName`);
 *   · `modePalettes` — each new mode swaps the host's primary, and each same-named host color, for the new palette;
 *   · `modeLevers`   — radius, density, tempo, easing roles, shadow, font families, weight roles and heading sizes,
 *                      each only where the second brand's value differs from the host's;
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
 * WHAT IT DOES NOT DO YET (later phases of docs/47 §3). The neutral and status palettes stay the host's (phase 3), the
 * high-contrast modes carry no second brand (phase 3: a high-contrast mode is generate-only today), and there is no
 * brand axis: each new mode is a flat custom mode (phase 4).
 */
import type { BrandInput, BrandInputAuthored, ModeLevers, Role, SurfaceMode } from './theme-types';
import { ALL_MODES } from './theme-types';
import type { TypeGroup, TypographyInput, WeightRoleName } from './theme-type';
import { TYPE_FAMILY_DEFAULT, TYPE_GROUPS, WEIGHT_ROLE_DEFAULT, PER_MODE_SIZE_GROUPS } from './theme-type';
import { BUILTIN_CURVES, EASING_ROLE_DEFAULTS, type MotionPersonality } from './theme-motion';
import { resolveHexAnchors } from './hex-anchors';
import { resolveVocabulary } from './vocabulary';

// ---------------------------------------------------------------------------------------------------------------
// THE NAMING RULE — the one place a brand's mode and palette names are made (#4472, owner 2026-11-29: "keep the
// naming rule in one place"). Owner decision §4 A: the default brand's modes keep today's names (`light`, `dark`), and
// only an added brand's modes carry its name. A later "every mode carries its brand's name" (`harbor-light`) is the
// one-line change of dropping the `isDefault` branch below. The added brand's form, `<brand>-<appearance>`, is HELD
// for the owner (docs/47 §4 C); so are its palette names (§4 D). Both are written here and nowhere else.
// ---------------------------------------------------------------------------------------------------------------

/** The two appearances a custom mode can be based on today. */
export type BrandAppearance = 'light' | 'dark';
export type BrandRef = { slug: string; isDefault: boolean };

/** A brand id as a mode-name segment: lowercase letters, digits and single hyphens. */
export const brandSlug = (id: string): string => {
  const slug = id.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (!slug) throw new Error(`brand id ${JSON.stringify(id)} has no letter or digit to name its modes with.`);
  return slug;
};

/** The mode a brand's appearance lives in. */
export const brandModeName = (brand: BrandRef, appearance: BrandAppearance): string =>
  brand.isDefault ? appearance : `${brand.slug}-${appearance}`;

/** The palette an added brand's color becomes in the file (`primary`, or one of its `brandColors`). */
export const brandPaletteName = (brand: BrandRef, palette: string): string => `${brand.slug}-${palette}`;

// ---------------------------------------------------------------------------------------------------------------
// The fate of every input field. `satisfies Record<keyof …>` makes the table complete: a field added to `BrandInput`
// or `TypographyInput` fails a typecheck of this file until someone says what a brand mode does with it, and at run time
// a field missing from the table is still named in `dropped`, never lost.
//   identity — names the added modes and palettes (`brandSlug`), so it is always held.
//   mode     — translated into the new modes by the code below.
//   dropped  — not held per brand: named in `dropped` when it differs from the host's.
// ---------------------------------------------------------------------------------------------------------------
type Fate = 'identity' | 'mode' | 'dropped';
const FIELD_FATE = {
  id: 'identity', name: 'dropped', root: 'dropped', modes: 'dropped', customModes: 'dropped',
  primary: 'mode', neutral: 'dropped', brandColors: 'mode', actionPalette: 'mode', linkPalette: 'mode', roleColors: 'mode',
  surfaces: 'mode', overrides: 'mode', modeAnchors: 'mode', modeLevers: 'dropped', modePalettes: 'dropped',
  status: 'dropped', disabledStrategy: 'dropped', disabledMin: 'dropped', iconContrast: 'dropped',
  outlineInteraction: 'dropped', outlineHoverFill: 'dropped', outlineWash: 'dropped', neutralEmphasis: 'dropped',
  raisedSurface: 'dropped', scrimStrength: 'dropped', secondaryTextGround: 'dropped', interactiveGround: 'dropped',
  glassRoles: 'dropped', radioDot: 'dropped', strictInteractiveContrast: 'dropped', accentPalette: 'dropped',
  interactivePalettes: 'dropped', actionAnchorStep: 'dropped', destructiveAnchorStep: 'dropped', linkStateRungs: 'dropped',
  motionPersonality: 'mode', typography: 'mode', shadow: 'mode', layout: 'dropped', gradients: 'dropped',
  density: 'mode', radiusScale: 'mode', baseMd: 'dropped', controlShape: 'dropped', fieldStyle: 'dropped',
  searchFieldStyle: 'dropped', tagStyle: 'dropped', dialogTitleSize: 'dropped', bannerStyle: 'dropped', icons: 'dropped',
  currentIndicator: 'dropped', radiusHairline: 'dropped', buttonIcons: 'dropped', buttonContentSize: 'dropped',
  buttonMinWidthMultiplier: 'dropped', buttonLabelWeight: 'dropped', buttonTextHover: 'dropped', buttonBorderWeight: 'dropped',
} as const satisfies Record<keyof BrandInput, Fate>;

const TYPOGRAPHY_FATE = {
  families: 'mode', weightRoles: 'mode', sizes: 'mode', typefaceLibrary: 'dropped', typeScale: 'dropped',
  displayCeiling: 'dropped', titleFloor: 'dropped', captionFloor: 'dropped', sizeFloor: 'dropped', sizeOverrides: 'dropped',
  weights: 'dropped', faces: 'dropped', links: 'dropped', underline: 'dropped', italics: 'dropped', italicDefault: 'dropped',
  responsive: 'dropped', lineHeights: 'dropped', letterSpacings: 'dropped', leadingShift: 'dropped', trackingShift: 'dropped',
  tracking: 'dropped', leading: 'dropped',
} as const satisfies Record<keyof TypographyInput, Exclude<Fate, 'identity'>>;

const MOTION_FATE = {
  tempo: 'mode', easingRoles: 'mode', curves: 'dropped', presets: 'dropped', patterns: 'dropped', brandOnly: 'dropped',
} as const satisfies Record<keyof MotionPersonality, Exclude<Fate, 'identity'>>;

// What an unset field means, for the fields compared below: the schema's `default` (`theme-schema.json`; `test.ts`
// #4472 holds this table to it). A field with no default reads as unset, so any value the other brand sets differs.
export const UNSET_AS: Partial<Record<keyof BrandInput, unknown>> = {
  root: 'prism', disabledStrategy: 'reduced', disabledMin: 3, iconContrast: 'text', outlineInteraction: 'overlay-neutral',
  neutralEmphasis: 'subtle', raisedSurface: 'card', scrimStrength: 'standard', secondaryTextGround: 'floor',
  interactiveGround: 'floor', radioDot: 50, strictInteractiveContrast: false, baseMd: 4, controlShape: 'rounded',
  fieldStyle: 'outline', searchFieldStyle: 'follow', tagStyle: 'pill', dialogTitleSize: 'large', bannerStyle: 'tinted',
  currentIndicator: 'partial', radiusHairline: false, buttonIcons: 'attached', buttonContentSize: 'match',
  buttonMinWidthMultiplier: 2.25, buttonLabelWeight: 'emphasis', buttonTextHover: 'text', buttonBorderWeight: 'hairline',
};
export const TYPOGRAPHY_UNSET_AS: Partial<Record<keyof TypographyInput, unknown>> = {
  typeScale: 'default', displayCeiling: '3xl', titleFloor: 18, captionFloor: 11, sizeFloor: 10, underline: { thickness: 'auto', offset: 'auto' },
};
// The motion fields a mode doesn't hold are all maps a brand adds to (its own curves, presets, patterns, brand-only
// moves), so an empty map adds nothing and reads as unset: `curves: {}` on one side and no `curves` on the other loses
// nothing and is not named. (`theme-schema.json` states no default for them.)
const MOTION_UNSET_AS: Partial<Record<keyof MotionPersonality, unknown>> = { curves: {}, presets: {}, patterns: {}, brandOnly: {} };
// The fields keyed by the brand's own modes. The file's value belongs to the file's own modes, which a new mode never
// reads (#1946), so the file setting one and the design.md not loses the brand nothing: only the design.md's is compared.
const OWN_MODES_FIELDS = new Set<string>(['modes', 'customModes', 'modeLevers', 'modePalettes']);

/** A design.md field the file can't hold per brand, and what the file kept instead. */
export type DroppedField = { field: string; kept: string };
export type BrandModes = {
  /** The host with the second brand's modes added. Pass it to `brandTheme`. */
  input: BrandInput;
  /** The added modes, in the order they were added. */
  modes: { name: string; appearance: BrandAppearance }[];
  /** Every design.md field the modes don't hold, by field path, with the value the file kept. */
  dropped: DroppedField[];
  /** The host's appearances that carry no second brand yet (the high-contrast modes, docs/47 §3 step 3). */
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
const STATUS_ROLES: Role[] = ['success', 'warning', 'danger', 'info'];

/**
 * Add `incoming` (a parsed design.md) to `host` as custom modes. Throws when a mode or palette name the second brand
 * takes is already in the file, or when it is the file's own brand. Refusing a taken name, a re-import of the same
 * brand included, is held for the owner (docs/47 §4 E: refuse, update in place, or add under another name).
 */
export const addBrandAsModes = (host: BrandInput, incomingAuthored: BrandInputAuthored): BrandModes => {
  const hexed = resolveHexAnchors(incomingAuthored);
  const vocab = resolveVocabulary(hexed.input);
  const incoming = vocab.input as BrandInput;
  const notes = [...hexed.notes, ...vocab.notes];
  const dropped: DroppedField[] = [];
  const drop = (field: string, kept: string): void => { dropped.push({ field, kept }); };

  const brand: BrandRef = { slug: brandSlug(incoming.id), isDefault: false };
  const fileBrand: BrandRef = { slug: brandSlug(host.id), isDefault: true };
  if (brand.slug === fileBrand.slug) throw new Error(`'${incoming.id}' is the file's own brand, so it can't be added to it as a second brand.`);

  // Appearances: every one the host has on that a custom mode can hold (owner Q2 A, docs/47 §2.3).
  const hostModes = host.modes ?? ALL_MODES;
  const appearances = (['light', 'dark'] as const).filter((a) => hostModes.includes(brandModeName(fileBrand, a)));
  const notAdded = hostModes.filter((m) => !(appearances as readonly string[]).includes(m));
  const taken = new Set<string>([...hostModes, 'wireframe', ...(host.customModes ?? []).map((c) => c.name)]);
  const modes = appearances.map((appearance) => ({ name: brandModeName(brand, appearance), appearance }));
  for (const m of modes) if (taken.has(m.name)) throw new Error(`the file already has a mode named '${m.name}', the name ${incoming.id}'s ${m.appearance} mode takes, so ${incoming.id} is not added. Rename or remove that mode, then add ${incoming.id} again.`);

  // Colors. The second brand's primary, and each of its colors named like one of the host's, become palettes; each
  // new mode swaps the host palette for its counterpart. A color with no counterpart has nothing in the file to stand
  // in for, so it is named and not added.
  const hostColors = host.brandColors ?? [];
  const hostColorNames = new Set(hostColors.map((c) => c.name));
  const added: { name: string; oklch: BrandInput['primary'] }[] = [{ name: brandPaletteName(brand, 'primary'), oklch: incoming.primary }];
  const swap: Record<string, string> = { primary: brandPaletteName(brand, 'primary') };
  for (const c of incoming.brandColors ?? []) {
    if (hostColorNames.has(c.name)) {
      added.push({ name: brandPaletteName(brand, c.name), oklch: c.oklch });
      swap[c.name] = brandPaletteName(brand, c.name);
    } else drop(`brandColors.${c.name}`, "the file's palettes: it has no color by that name to swap");
  }
  for (const a of added) if (hostColorNames.has(a.name)) throw new Error(`the file already has a color named '${a.name}', the name one of ${incoming.id}'s colors takes, so ${incoming.id} is not added. Rename or remove that color, then add ${incoming.id} again.`);

  // The roles each brand points at a palette. The mode holds a choice only when the swap already carries it.
  const swapped = (p: string): string => swap[p] ?? p;
  // The palette the second brand means: its own copy where the file holds one, its unheld color's name otherwise (which
  // no mode draws from, so the check below names it), or a palette both brands share (neutral, a status).
  const theirs = (p: string): string => swap[p] ?? ((incoming.brandColors ?? []).some((c) => c.name === p) ? brandPaletteName(brand, p) : p);
  const roleChecks: [field: string, hostPalette: string, incomingPalette: string][] = [
    [incoming.roleColors?.action !== undefined ? 'roleColors.action' : 'actionPalette', actionOf(host), actionOf(incoming)],
    ['linkPalette', host.linkPalette ?? actionOf(host), incoming.linkPalette ?? actionOf(incoming)],
    ...STATUS_ROLES.map((r): [string, string, string] => [`roleColors.${r}`, host.roleColors?.[r] ?? r, incoming.roleColors?.[r] ?? r]),
  ];
  for (const [field, h, i] of roleChecks) if (swapped(h) !== theirs(i)) drop(field, `the file's choice: the mode draws from ${swapped(h)}`);

  // Non-color levers: each set only where the second brand's value differs from the host's.
  const levers: ModeLevers = {};
  const rI = incoming.radiusScale ?? 1, rH = host.radiusScale ?? 1;
  if (rI !== rH) levers.radius = rI;
  const dI = incoming.density ?? 'comfortable', dH = host.density ?? 'comfortable';
  if (dI !== dH) levers.density = dI;
  const mI = incoming.motionPersonality ?? {}, mH = host.motionPersonality ?? {};
  const tI = mI.tempo ?? 'standard', tH = mH.tempo ?? 'standard';
  if (tI !== tH) levers.tempo = tI;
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
    if (MOTION_FATE[k] === 'dropped' && !same(mI[k] ?? MOTION_UNSET_AS[k], mH[k] ?? MOTION_UNSET_AS[k])) drop(`motionPersonality.${k}`, keptOf(mH[k]));

  const sI = incoming.shadow ?? {}, sH = host.shadow ?? {};
  const shadow: NonNullable<ModeLevers['shadow']> = {};
  if ((sI.softness ?? 1) !== (sH.softness ?? 1)) shadow.softness = sI.softness ?? 1;
  if (sI.tint !== undefined && !same(sI.tint, sH.tint)) shadow.tint = copy(sI.tint);
  else if (sI.tint === undefined && sH.tint !== undefined) drop('shadow.tint', "the file's tint: the brand's own follows its neutral, which the mode doesn't take yet");
  if (Object.keys(shadow).length) levers.shadow = shadow;

  const yI: TypographyInput = incoming.typography ?? {}, yH: TypographyInput = host.typography ?? {};
  const families: NonNullable<ModeLevers['families']> = {};
  for (const g of TYPE_GROUPS as readonly TypeGroup[]) {
    const fH = yH.families?.[g], fI = yI.families?.[g];
    if (fH === null) { if (fI !== undefined && fI !== null) drop(`typography.families.${g}`, 'the file ships no face for this category'); continue; }
    if (fI === null) { drop(`typography.families.${g}`, "the file's face: a mode can't turn a category off"); continue; }
    const want = fI ?? TYPE_FAMILY_DEFAULT[g].face;
    if (!same(want, fH ?? TYPE_FAMILY_DEFAULT[g].face)) families[g] = copy(want);
  }
  if (Object.keys(families).length) levers.families = families;
  // A mode keeps the file's variable-font flags (`ModeLevers.families` has no `variable`).
  if (!same(yI.families?.variable ?? false, yH.families?.variable ?? false)) drop('typography.families.variable', keptOf(yH.families?.variable));
  const weights: Partial<Record<WeightRoleName, number>> = {};
  for (const role of Object.keys(WEIGHT_ROLE_DEFAULT) as WeightRoleName[]) {
    const wI = yI.weightRoles?.[role] ?? WEIGHT_ROLE_DEFAULT[role], wH = yH.weightRoles?.[role] ?? WEIGHT_ROLE_DEFAULT[role];
    if (wI !== wH) weights[role] = wI;
  }
  if (Object.keys(weights).length) levers.weights = weights;
  const typeSizes: NonNullable<ModeLevers['typeSizes']> = {};
  for (const group of keysOf(yI.sizes ?? {}, yH.sizes ?? {}) as string[]) {
    const rungs = (yI.sizes as Record<string, Record<string, number> | undefined> | undefined)?.[group];
    if (!(PER_MODE_SIZE_GROUPS as string[]).includes(group)) {
      if (!same(rungs, (yH.sizes as Record<string, unknown> | undefined)?.[group])) drop(`typography.sizes.${group}`, keptOf((yH.sizes as Record<string, unknown> | undefined)?.[group]));
      continue;
    }
    const hostRungs = (yH.sizes as Record<string, Record<string, number>> | undefined)?.[group] ?? {};
    const diff = Object.entries(rungs ?? {}).filter(([rung, px]) => hostRungs[rung] !== px);
    if (diff.length) typeSizes[group as keyof typeof typeSizes] = Object.fromEntries(diff);
  }
  for (const [group, rungs] of Object.entries(yH.sizes ?? {}))
    for (const rung of Object.keys(rungs ?? {}))
      if ((PER_MODE_SIZE_GROUPS as string[]).includes(group) && (yI.sizes as Record<string, Record<string, number>> | undefined)?.[group]?.[rung] === undefined)
        drop(`typography.sizes.${group}.${rung}`, "the file's size: the mode can only set a size, not return one to the default");
  if (Object.keys(typeSizes).length) levers.typeSizes = typeSizes;
  for (const k of keysOf(yI, yH))
    if (TYPOGRAPHY_FATE[k] === 'dropped' && !same(yI[k] ?? TYPOGRAPHY_UNSET_AS[k], yH[k] ?? TYPOGRAPHY_UNSET_AS[k])) drop(`typography.${k}`, keptOf(yH[k]));

  // Surfaces: each mode takes the second brand's surfaces for its appearance (`{}` is the defaults).
  const surfacesI = (incoming.surfaces ?? {}) as Record<string, SurfaceMode | undefined>;
  for (const key of Object.keys(surfacesI))
    if (!(appearances as readonly string[]).includes(key)) drop(`surfaces.${key}`, `nothing: ${incoming.id} gets no ${key} mode in the file`);

  // Overrides and anchors: each new mode takes the second brand's own for its appearance. An override's palette is
  // swapped as the mode swaps it; one naming a color the file doesn't hold has nothing to point at, so it is named.
  // An anchor's key is an interactive column (primary, destructive, an interactive palette); the mode holds the
  // primary and destructive columns, and one of the file's own interactive palettes.
  const heldPalettes = new Set<string>(['primary', 'neutral', ...STATUS_ROLES, ...hostColorNames]);
  const overridesOut: Record<string, Record<string, { palette: string; step: string | number }>> = {};
  const overridesI = (incoming.overrides ?? {}) as Record<string, Record<string, { palette: string; step: string | number }> | undefined>;
  for (const key of Object.keys(overridesI)) {
    const m = modes.find((x) => x.appearance === key);
    if (!m) { drop(`overrides.${key}`, `nothing: ${incoming.id} gets no ${key} mode in the file`); continue; }
    for (const [role, ref] of Object.entries(overridesI[key] ?? {})) {
      const p = swap[ref.palette] ?? ref.palette;
      if (swap[ref.palette] === undefined && !heldPalettes.has(p)) { drop(`overrides.${key}.${role}`, `the engine's step: the file has no ${ref.palette} palette for the override to point at`); continue; }
      (overridesOut[m.name] ??= {})[role] = { ...ref, palette: p };
    }
  }
  const hostColumns = new Set<string>(['primary', 'destructive', ...(Array.isArray(host.interactivePalettes) ? host.interactivePalettes : [])]);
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
    if (!same(incoming[k] ?? UNSET_AS[k], host[k] ?? UNSET_AS[k])) drop(k, keptOf(host[k]));
  }

  const input: BrandInput = copy(host);
  input.customModes = [...(input.customModes ?? []), ...modes.map((m) => ({ name: m.name, base: m.appearance }))];
  input.brandColors = [...hostColors.map(copy), ...added.map(copy)];
  input.modePalettes = { ...(input.modePalettes ?? {}) };
  input.surfaces = { ...(input.surfaces ?? {}) };
  if (Object.keys(levers).length) input.modeLevers = { ...(input.modeLevers ?? {}) };
  if (Object.keys(overridesOut).length) input.overrides = { ...(input.overrides ?? {}), ...copy(overridesOut) } as BrandInput['overrides'];
  if (Object.keys(anchorsOut).length) input.modeAnchors = { ...(input.modeAnchors ?? {}), ...copy(anchorsOut) } as BrandInput['modeAnchors'];
  for (const m of modes) {
    input.modePalettes[m.name] = { ...swap };
    input.surfaces[m.name] = copy(surfacesI[m.appearance] ?? {});
    if (input.modeLevers && Object.keys(levers).length) input.modeLevers[m.name] = copy(levers);
  }
  return { input, modes, dropped, notAdded, notes };
};
