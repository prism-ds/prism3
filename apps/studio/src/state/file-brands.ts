/**
 * THE BRANDS IN THIS FILE, as Brand › Modes lists them (#4472, owner decision Q-AM1 A, 2026-12-23): one row per brand, with
 * its name and Remove, and an add that starts from a copy of the main brand's Light. No DOM, so a Node test imports it.
 *
 * WHAT A BRAND IS HERE. The main brand is the file's own. Every other is a brand `customModes[].brand` records, or a mode
 * the older Add custom mode made, which the engine reads as a brand named after it (`modesAsBrands`, docs/47 §4.6). Both get
 * one row, both rename and both go whole. Names are the engine's: nothing here spells `<brand>-<appearance>`.
 *
 * WHAT A COPY TAKES (docs/47 §2.17, §4.12). Its own copy of the main brand's primary and brand colors, so recoloring one
 * never recolors the other, and every per-mode setting Light holds, read from `MODE_REFS` so a field added there is copied
 * too. Its Dark is what the engine would generate, stored so it can be edited. It doesn't take Dark's own settings. Grays,
 * status colors, type, corners, density, shadow and motion stay the file's until the new brand sets its own.
 *
 * EVERY WRITE IS ATOMIC (`commitAtomic`, #3697 M1): taken whole, or refused with the brand left as it was.
 */
import { brandHighContrastModes, brandModeName, brandModeSlug, brandPaletteName, fileBrandSlug, modesAsBrands, type BrandInput } from '@prism3/engine';
import { brandState, earlierModeNames, modeAdded, modeForgotten, modeRenamed, keptNow, moveColors, type ModesWere } from './store';
import { brandLabel, customModeLabel, inSentence, modeLabel, sameName } from './mode-label';
import { commitAtomic, copyMode, MODE_REFS, modeRemovalEffects, PALETTE_REFS, paletteRemovalEffects, removeMode, removePalette, renameMode, renamePalette } from './name-refs';

/** Every line here is DRAFT for the owner (Q-AM1: the wording is a draft). "Main brand" is the brand menu's own term. */
export const BRANDS_COPY = {
  label: 'Brands in this file',
  main: 'Main brand',
  nameOf: (name: string): string => `Name of ${name}`,
  /** The name Figma and the token files use, which can't hold capitals or spaces. */
  slug: (slug: string): string => `${slug} in Figma and code`,
  remove: 'Remove',
  add: 'Add a brand',
  addHint: (main: string): string => `Starts as a copy of ${main}’s Light, with its own colors. Its Dark is generated, and you can edit it.`,
  noName: 'Use at least one letter or number, A to Z or 0 to 9.',
  letterFirst: 'Start the name with a letter, A to Z.',
  taken: (typed: string, kept: string): string => `“${typed}” is already used in this file, so this brand is still ${kept}.`,
  refused: (kept: string): string => `That name can’t be used, so this brand is still ${kept}.`,
  removeTitle: (name: string): string => `Remove ${name}?`,
  modes: (names: readonly string[], settings: number): string =>
    `${names.join(' and ')}${settings ? `, with ${settings} setting${settings === 1 ? '' : 's'}` : ''}`,
  colors: (names: readonly string[]): string => `${names.length === 1 ? 'Color' : 'Colors'}: ${names.join(', ')}`,
  colorsStay: (names: readonly string[]): string => `${names.join(', ')} stay${names.length === 1 ? 's' : ''}, because something else uses ${names.length === 1 ? 'it' : 'them'}.`,
  back: (name: string): string => `Undo remove brings ${name} back until your next edit.`,
  undo: 'Undo remove',
  undoHint: (name: string): string => `Bring ${name} back`,
} as const;
/** The lines that name the Figma file, apart so the web page doesn't carry them. DRAFT, as above. */
export const BRANDS_IN_FIGMA = {
  inFile: (name: string): string => `Nothing changes in the Figma file until Update file, which says what happens to frames set to ${name}.`,
  /** The Theme row in Update file. `rest`: whether another added brand stays, so the file keeps its `brand` modes. */
  adds: (names: readonly string[]): string => `Adds ${names.join(', ')}.`,
  drops: (name: string, main: string, rest: boolean): string => (rest
    ? `Stops writing ${name}. Frames set to it keep its colors and fonts, but can take ${main}’s weights, corners, control heights and motion. Move them to another brand, then remove its mode in Clean up.`
    : `Stops writing ${name}. Frames set to it change to ${main}.`),
} as const;

type Mode = NonNullable<BrandInput['customModes']>[number];
const fileSlug = (b: BrandInput): string => fileBrandSlug(b.id, b.root ?? 'prism');
/** Each stored mode with the brand it belongs to, and whether the brand recorded it (an older custom mode does not). */
const owned = (b: BrandInput): (Mode & { brand: string; recorded: boolean })[] => {
  const customs = b.customModes ?? [];
  return modesAsBrands(customs, fileSlug(b)).map((c, i) => ({ ...c, recorded: customs[i]!.brand !== undefined }));
};
const ref = (slug: string) => ({ slug, isDefault: false });

/** An added brand's name on screen (`brandLabel`, Q-AM2 A, Q-AM3 A). */
export const brandNameOf = (slug: string, b: BrandInput = brandState): string => brandLabel(slug, owned(b), b.name?.trim() || b.id);
/** What to keep for a name typed as `typed` for the brand `slug`: nothing when the slug already reads as it. */
export const typedName = (typed: string, slug: string): string | undefined => (typed === customModeLabel(slug) ? undefined : typed);
/** Keep `name` on each of `slug`'s modes, or nothing. */
const setBrandName = (b: BrandInput, slug: string, name: string | undefined): void => {
  const whose = owned(b);
  b.customModes = b.customModes!.map((c, i) => {
    if (whose[i]!.brand !== slug) return c;
    const { brandName: _, ...rest } = c;
    return name === undefined ? rest : { ...rest, brandName: name };
  });
};
/** The added brands' slugs, in the file's order. */
export const addedBrands = (b: BrandInput = brandState): string[] => [...new Set(owned(b).map((c) => c.brand))];
/** The colors a brand brought: the engine's name for each palette its modes swap, and, as `addBrandAsModes` reads them, each
 *  of its own that a page or an inverse section of its modes is on, which is under no swap (#5976); where the file holds it.
 *  Of two brands whose names both start the color's, it is the longer one's. An older custom mode has no record that it brought
 *  any, so it has none: a color that fits its name is the main brand's. LIMIT: a recorded brand whose page was moved onto a main
 *  brand color that starts with its name counts that color as its own, as `addBrandAsModes` does. The file reads the same either way. */
const colorsOf = (b: BrandInput, slug: string): string[] => {
  const held = new Set((b.brandColors ?? []).map((c) => c.name)), recorded = owned(b).filter((c) => c.recorded), mine = recorded.filter((c) => c.brand === slug);
  const starts = (p: string, s: string): boolean => p.startsWith(brandPaletteName(ref(s), ''));
  const pages = mine.flatMap((c) => Object.values(b.surfaces?.[c.name] ?? {})).flatMap((x) => (x && typeof x === 'object' ? [x.palette] : []))
    .filter((p) => starts(p, slug) && !recorded.some((c) => c.brand.length > slug.length && starts(p, c.brand)));
  return [...new Set([...mine.flatMap((c) => Object.keys(b.modePalettes?.[c.name] ?? {})).map((k) => brandPaletteName(ref(slug), k)), ...pages])].filter((p) => held.has(p));
};
/** The main brand's own colors, primary first: what a copy takes. */
const mainColors = (b: BrandInput): string[] => {
  const theirs = new Set(addedBrands(b).flatMap((s) => colorsOf(b, s)));
  return ['primary', ...(b.brandColors ?? []).map((c) => c.name).filter((n) => !theirs.has(n))];
};

/** Q-AM3 A: whether the main brand may not take `typed`, because an added brand shows that name. `was` is the main brand's
 *  name before this edit, which the added brands' names are read against: the field saves as it is typed. Its own name,
 *  typed again, is never refused, so a file that already holds two alike stays editable. */
export const mainNameTaken = (typed: string, was: string | undefined): boolean => {
  const before = { ...brandState, name: was }, kept = was?.trim() || before.id;
  return !!typed.trim() && !sameName(typed, kept) && addedBrands().some((s) => sameName(brandNameOf(s, before), typed));
};
/** Whether `slug` is free for a brand whose colors stand in for `palettes`. `own`: the brand being renamed, whose names
 *  don't count. It is refused for another brand's name, the main brand's shown one included, for a mode's (every
 *  high-contrast one a brand could generate too, Q-HC2), and where one of its modes or colors would land on a held name. */
const isFree = (b: BrandInput, slug: string, shownMain: string, palettes: readonly string[], own?: string): boolean => {
  const others = owned(b).filter((c) => c.brand !== own);
  const mine = own === undefined ? [] : colorsOf(b, own);
  const main = /[a-z0-9]/i.test(shownMain) ? brandModeSlug(shownMain) : fileSlug(b);
  const all = ['light', 'dark', 'hc-light', 'hc-dark', 'wireframe'] as const;
  const taken = new Set<string>([...all, fileSlug(b), main, ...others.flatMap((c) => [c.name, c.brand]),
    ...brandHighContrastModes(others, all).map((g) => g.name)]);
  const colors = new Set((b.brandColors ?? []).map((c) => c.name).filter((n) => !mine.includes(n)));
  return !taken.has(slug) && !(['light', 'dark', 'hc-light', 'hc-dark'] as const).some((a) => taken.has(brandModeName(ref(slug), a)))
    && !palettes.some((p) => colors.has(brandPaletteName(ref(slug), p)));
};

/** The dark the engine generates for a brand, stored so it can be edited: the brand's colors and non-color settings on
 *  Dark's default page (`generatedBrandModes`). It goes after the brand's light. */
const storeDark = (b: BrandInput, slug: string, light: string): void => {
  const dark = brandModeName(ref(slug), 'dark');
  if (b.customModes!.some((c) => c.name === dark)) return;
  for (const field of ['modePalettes', 'modeLevers'] as const) {
    const map = b[field] as Record<string, unknown> | undefined;
    if (map?.[light]) map[dark] = structuredClone(map[light]);
  }
  b.surfaces = { ...(b.surfaces ?? {}), [dark]: {} };
  const at = b.customModes!.findIndex((c) => c.name === light), { brandName } = b.customModes![at]!;
  b.customModes!.splice(at + 1, 0, { name: dark, base: 'dark', brand: slug, ...(brandName === undefined ? {} : { brandName }) });
};
/** As Dark turns on: each recorded brand with only a light gets its dark, so it is one to edit, as Brand B's is. */
export const storeDarks = (b: BrandInput): void => {
  const recorded = (b.customModes ?? []).filter((c) => c.brand !== undefined);
  for (const c of recorded) if (c.base === 'light' && !recorded.some((x) => x.brand === c.brand && x.base === 'dark')) storeDark(b, c.brand!, c.name);
};

/** Add a brand, `brand-<n>` at the first free number, as a copy of the main brand's Light (see the header). Returns its
 *  slug, or null when the engine refuses the result. */
export const addBrandCopy = (shownMain: string): string | null => {
  const colors = mainColors(brandState);
  let n = addedBrands().length + 2;
  // A number whose words another brand shows as its name is skipped too, so that brand keeps it (Q-AM3 A).
  const shown = addedBrands().map((s) => brandNameOf(s));
  while (!isFree(brandState, `brand-${n}`, shownMain, colors) || shown.some((x) => sameName(x, customModeLabel(`brand-${n}`)))) n++;
  const slug = `brand-${n}`, light = brandModeName(ref(slug), 'light');
  const refused = commitAtomic((b) => {
    const swap = Object.fromEntries(colors.map((c) => [c, brandPaletteName(ref(slug), c)]));
    const copies = colors.map((c) => (c === 'primary'
      ? { oklch: b.primary, ...(b.primaryPins?.length ? { pins: b.primaryPins } : {}) } : b.brandColors!.find((x) => x.name === c)!));
    b.brandColors = [...(b.brandColors ?? []), ...copies.map((c, i) => ({ ...structuredClone(c), name: swap[colors[i]!]! }))];
    copyMode(b, 'light', light);
    // Light's picks that name one of the copied colors now name the copy. The palette table says where a pick can be; it
    // runs over this mode's entries alone, so Light's own stay as they are.
    const mine: Record<string, Record<string, unknown>> = {};
    const all = b as unknown as Record<string, Record<string, unknown> | undefined>;
    for (const field of MODE_REFS.map((r) => r.field.split('.')[0]!)) if (all[field] && light in all[field]!) mine[field] = { [light]: all[field]![light] };
    for (const [from, to] of Object.entries(swap)) for (const r of PALETTE_REFS) r.rename(mine as unknown as BrandInput, from, to);
    b.modePalettes = { ...(b.modePalettes ?? {}), [light]: swap };
    b.surfaces = { ...(b.surfaces ?? {}), [light]: b.surfaces?.[light] ?? {} };
    b.customModes = [...(b.customModes ?? []), { name: light, base: 'light', brand: slug }];
    if (!b.modes || b.modes.includes('dark')) storeDark(b, slug, light);
  });
  if (refused !== null) return null;
  modeAdded(slug);   // #5828: the file has no mode for it, whatever had this name before
  return slug;
};

/** Take `slug` out of `b`: its modes with their settings, then each color it brought that nothing else names. */
const takeOut = (b: BrandInput, slug: string): { gone: string[]; stay: string[] } => {
  const names = owned(b).filter((c) => c.brand === slug).map((c) => c.name), colors = colorsOf(b, slug);
  for (const n of names) removeMode(b, n);
  b.customModes = (b.customModes ?? []).filter((c) => !names.includes(c.name));
  if (!b.customModes.length) delete b.customModes;
  // A gradient kept aside while the switch is off uses its colors too (#6058): it comes back when the switch does.
  const aside = keptNow() ?? [], used = (p: string): boolean => aside.some((g) => g.stops.some((s) => s.palette === p));
  const stay = colors.filter((p) => paletteRemovalEffects(b, p).length || used(p)), gone = colors.filter((p) => !stay.includes(p));
  if (gone.length) b.brandColors = b.brandColors!.filter((c) => !gone.includes(c.name));
  if (!b.brandColors?.length) delete b.brandColors;
  for (const p of gone) removePalette(b, p);
  return { gone, stay };
};
/** What removing `slug` takes, one line each, for the question. A setting both appearances hold counts once. */
export const brandRemovalLines = (slug: string): string[] => {
  const modes = owned(brandState).filter((c) => c.brand === slug);
  // The swaps are the brand's colors, which have a line of their own.
  const settings = new Set(modes.flatMap((c) => modeRemovalEffects(brandState, c.name)).filter((l) => !l.startsWith('Palette swap: ')));
  const { gone, stay } = takeOut(structuredClone(brandState), slug);
  return [BRANDS_COPY.modes(modes.map((c) => modeLabel(c.base)), settings.size),
    ...(gone.length ? [BRANDS_COPY.colors(gone)] : []), ...(stay.length ? [BRANDS_COPY.colorsStay(stay)] : [])];
};
/** Remove a brand whole. Null when it is gone, else the engine's refusal, with the brand left as it was. */
export const removeBrand = (slug: string): string | null => {
  let gone: string[] = [];
  const refused = commitAtomic((b) => { ({ gone } = takeOut(b, slug)); });
  if (refused === null) { modeForgotten(slug); moveColors(new Map(gone.map((p) => [p, null]))); }
  return refused;
};

/** Rename a brand to what the person typed, everywhere its name is: its modes, its record and its colors. `slug` is the
 *  name it has after, `line` what to say when the name was refused (nothing is then written). */
export const renameBrand = (slug: string, typed: string, shownMain: string): { slug: string; line: string | null } => {
  const t = typed.trim(), was = brandNameOf(slug), kept = inSentence(was), stays = (line: string | null) => ({ slug, line });
  if (t === was) return stays(null);
  if (!/[a-z0-9]/i.test(t)) return stays(BRANDS_COPY.noName);
  const next = brandModeSlug(t);
  // Q-AM3 A: a name another brand shows, the main brand included, is refused.
  if ([shownMain, ...addedBrands().filter((s) => s !== slug).map((s) => brandNameOf(s))].some((x) => sameName(x, t))) return stays(BRANDS_COPY.taken(inSentence(t), kept));
  // Q-AM2 A: the same name in Figma and code, typed another way: only the name kept to show changes.
  if (next === slug) return stays(commitAtomic((b) => setBrandName(b, slug, typedName(t, slug))) === null ? null : BRANDS_COPY.refused(kept));
  const colors = colorsOf(brandState, slug);
  if (!isFree(brandState, next, shownMain, colors.map((p) => p.slice(slug.length + 1)), slug)) return stays(BRANDS_COPY.taken(inSentence(t), kept));
  const renamedColor = (p: string): string => brandPaletteName(ref(next), p.slice(slug.length + 1));
  const why = commitAtomic((b) => {
    const to = new Map(owned(b).filter((c) => c.brand === slug).map((c) => [c.name, c.recorded ? brandModeName(ref(next), c.base as 'light' | 'dark') : next]));
    for (const [from, now] of to) renameMode(b, from, now);
    b.customModes = b.customModes!.map((c) => (to.has(c.name) ? { ...c, name: to.get(c.name)!, ...(c.brand !== undefined ? { brand: next } : {}) } : c));
    // Each through a name no color can have, since one's new name can be another's old one: with `blue` and `light-blue`,
    // renaming `brand-2` to `brand-2-light` makes `brand-2-blue` into `brand-2-light-blue`.
    const move = (p: string, to: string): void => { b.brandColors!.find((c) => c.name === p)!.name = to; renamePalette(b, p, to); };
    colors.forEach((p, i) => move(p, `~${i}`));
    colors.forEach((p, i) => move(`~${i}`, renamedColor(p)));
    setBrandName(b, next, typedName(t, next));
  });
  if (why === null) {
    modeRenamed(slug, next);   // #5828: so Update file renames the Figma mode, not adds one
    moveColors(new Map(colors.map((p) => [p, renamedColor(p)])));   // #6058: as `renameBrandColor` does
  }
  // A color's name starts with a letter, so a brand with colors of its own can't be named from a digit.
  return why === null ? { slug: next, line: null } : stays(/^\d/.test(next) ? BRANDS_COPY.letterFirst : BRANDS_COPY.refused(kept));
};

/** The name the file has for each brand of `now`, where it has one: found as the plugin finds its mode (`resolveModes`, #5828).
 *  `held` is the brands the file's own copy has. */
const heldAs = (held: readonly string[], now: readonly string[], were: ModesWere): Map<string, string> => {
  const has = new Map(now.filter((s) => !(s in were) && held.includes(s)).map((s) => [s, s]));
  for (const s of now) { const from = were[s]?.find((n) => held.includes(n) && ![...has.values()].includes(n)); if (from !== undefined) has.set(s, from); }
  return has;
};
/** Whether the file holds `slug`'s brand, under this name or the one it had. */
export const fileHasBrand = (held: readonly string[], slug: string): boolean => heldAs(held, addedBrands(), earlierModeNames() ?? {}).has(slug);

/** What Update file's Theme step does to the file's brands: `held` is the added brands the file's own copy has, or null
 *  when it isn't known. A renamed brand is neither added nor gone, since its mode is renamed in place (#5828). */
export const brandChangeLines = (held: readonly string[] | null, main: string, now: readonly string[] = addedBrands(), were: ModesWere = earlierModeNames() ?? {},
  saved: BrandInput | null = null): string[] => {
  if (!held) return [];
  const has = heldAs(held, now, were), kept = new Set(has.values());
  const added = now.filter((s) => !has.has(s)), gone = held.filter((s) => !kept.has(s));
  // A brand that is gone is named as the file's saved copy holds it (`saved`): the working brand no longer has it.
  return [...(added.length ? [BRANDS_IN_FIGMA.adds(added.map((s) => inSentence(brandNameOf(s))))] : []),
    ...gone.map((s) => BRANDS_IN_FIGMA.drops(inSentence(brandNameOf(s, saved ?? brandState)), main, now.length > 0))];
};
