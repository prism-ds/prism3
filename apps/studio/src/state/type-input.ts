/**
 * The Type writes (UI redesign S6.1): every edit the legacy Typography page makes to the working brand, and
 * the readers its controls are built from, in one module with no DOM.
 *
 * WHY HERE AND NOT IN `main.ts`. These were closures inside the legacy Typography page (`renderTypeSizes`,
 * `renderTypefaceLibrary`, `renderTypefaceBindings`, `renderWeightTable`, `renderLeadingTracking`,
 * `renderRepoints`, `renderCategorySetup`, `renderFacePins`, and Layout's `renderResponsiveControls`). The new
 * Type page (S6.2, S6.3) must not import `main.ts` (plan §3.10), so the writes moved out first, UNCHANGED IN
 * WHAT THEY WRITE (the S2 rule: behavior-neutral, byte for byte on the persisted brand input), and the legacy
 * page calls them in place. Each function names the legacy closure it came from. What changed is only who
 * repaints: the legacy closures called `applyFull()` or `apply()`; these call nothing, and the caller repaints
 * through the same tier it always used (`apply()` for the nudges, the links, the cut pins and responsive,
 * `applyFull()` for the rest; changing that is #831's fix, not this module's).
 *
 * THE MODE A WRITE TARGETS IS AN ARGUMENT, as in `fills-input.ts` and `interactive-input.ts`. `'light'` writes
 * the brand-wide value; any other mode writes `modeLevers[mode]` through the store's pruning helper.
 *
 * THE EMPTIED LISTS (#2006). An emptied `italics`, `italicDefault`, a category's `weights` and a zero nudge
 * are UNSET, so a tick then untick leaves the brand byte-identical. `links` is the exception, because the
 * engine reads an absent `links` as its default (`TYPE_LINK_DEFAULT`, body and caption), not as none: a list
 * equal to the default, as a set, is UNSET, which leaves the emitted tokens unchanged. Since #4040 (owner option 1)
 * body and caption can't be cleared, so the list is never emptied here. An item is a type name or, since #112,
 * `<type>.<size>` for one size.
 *
 * TWO BYTE-LEVEL TRAPS, KEPT ON PURPOSE (the S6 scoping report; changing either is a behavior change):
 *   · `responsive.fluid` is always written, `true` included, even where the default is already true;
 *   · the italic, link and weight toggles take the set they toggle from the CALLER, which read it from the
 *     theme its controls were drawn from. The link toggle repaints through `apply()`, so a second link click
 *     before a full repaint reads the set as it was drawn, not as the first click left it. That is the legacy
 *     page's behavior (#831), and the equivalence driver holds it byte for byte.
 */
import { brandTheme, fileBrandSlug, modesAsBrands, typefaceSlug, followedGroup, derivedRungFor, shiftRung, REQUIRED_WEIGHT_ROLES, PER_MODE_SIZE_GROUPS, LINE_HEIGHT_KEYS, LETTER_SPACING_KEYS, TRACKING_SHIFT_KEYS, DISPLAY_VARIANTS, TYPE_LINK_DEFAULT, TYPE_LINK_ALWAYS, TYPE_LINK_REQUIRED, UNDERLINE_ON_DEFAULT, UNDERLINE_BOUNDS, type BrandInput, type Theme, type TypographyInput, type PerModeSizeGroup, type FacePin } from '@prism3/engine';
import { brandState, theme, getPath, setPath, getModeLever, setModeLever } from './store';
import { leverInUse } from './lever-in-use';
import { must } from '../must';

/** The seven text categories, in the order every Type table lists them. `as const` keeps the literal union
 *  so these stay assignable to the engine's `TypeGroup`. (Moved from `main.ts`.) Declared as a bare `const`
 *  and exported below, because `packages/engine/lint-ramp-steps.ts` reads this array literal from this file
 *  by the `const NAME = [` shape and holds it to the engine's group list. */
const TYPE_GROUP_ORDER = ['display', 'title', 'body', 'label', 'caption', 'eyebrow', 'code'] as const;
/** The categories "Apply to all" sets: every one but `code`, whose default is a different kind of face. */
const BULK_CATS = TYPE_GROUP_ORDER.filter((g) => g !== 'code');
export { TYPE_GROUP_ORDER, BULK_CATS };

type Typography = Theme['typography'];
type Row = { variant: string; px: number };
export type ShiftField = 'leadingShift' | 'trackingShift';
export type RungField = 'lineHeights' | 'letterSpacings';

// ── faces (legacy `renderTypefaceLibrary`, `renderTypefaceBindings`) ────────────────────────────────

/** The AUTHORED library (#287): `typography.typefaceLibrary`, or empty. */
export const libraryFaces = (): string[] => (getPath(brandState, 'typography.typefaceLibrary') as string[] | undefined) ?? [];
/** Whether the authored library holds a face with this name's slug. */
export const inLibrary = (name: string): boolean => libraryFaces().some((n) => typefaceSlug(n) === typefaceSlug(name));
/** Stage a face in the library. Returns the refusal the field shows, or `null` when it wrote. Validation
 *  mirrors the engine's (non-empty, no duplicate slug), against the DERIVED list in `typefaces` (the theme the
 *  field was drawn from), so a name a category already binds is refused rather than silently absorbed. */
export const addLibraryFace = (raw: string, typefaces: Typography['typefaces'] = theme.typography.typefaces): string | null => {
  const name = raw.trim();
  if (!name) return 'Give the font family a name.';
  const slug = typefaceSlug(name);
  const clash = typefaces.find((t) => t.slug === slug);
  if (clash) {
    return inLibrary(clash.name)
      ? `${clash.name} is already in the library.`
      : `${clash.name} is already here — a category binds it, so it is in the library list already.`;
  }
  setPath(brandState, 'typography.typefaceLibrary', [...libraryFaces(), name]);
  return null;
};
/** Remove an unbound face from the authored library, by slug. */
export const removeLibraryFace = (slug: string): void => {
  const next = libraryFaces().filter((n) => typefaceSlug(n) !== slug);
  setPath(brandState, 'typography.typefaceLibrary', next.length ? next : undefined);
};
/** A category's face. In Light: a face name writes `typography.families.<cat>`, `null` means "no code
 *  styles" (only `code` offers it) and removes the key, since an omitted code face ships no code styles (#4806), and
 *  an empty string writes nothing. `undefined` in Light removes the key too, which is Auto for a category that follows
 *  another's font (`followedFamily`). In another mode: a face writes `modeLevers[mode].families.<cat>`, and `''` or
 *  `undefined` (Auto) clears it, pruned. */
export const setFamily = (mode: string, cat: string, face: string | null | undefined): void => {
  if (mode === 'light') {
    if (face === undefined) { setPath(brandState, `typography.families.${cat}`, undefined); return; }
    if (face === null) {
      setPath(brandState, `typography.families.${cat}`, undefined);
      // Turning code styles off is brand-wide (owner decision 2026-12-04, #4852), so None also clears every mode's
      // override of the category: the engine refuses a mode that names a category the brand binds no face for.
      for (const m of Object.keys(brandState.modeLevers ?? {})) setModeLever(m, `families.${cat}`, undefined);
      return;
    }
    if (!face) return;
    setPath(brandState, `typography.families.${cat}`, face);
    return;
  }
  setModeLever(mode, `families.${cat}`, face || undefined);
};
/** #5997: the text type a category's Auto takes its font from, and that font in `mode`: caption follows body and eyebrow follows
 *  label. Null where Auto is something else: a category that follows nothing, one with a style pinned in the default font,
 *  or, in a mode other than Light, one the brand names, whose Auto is the Light font. */
export const followedFamily = (mode: string, cat: string): { group: string; face: string } | null => {
  const own = getPath(brandState, `typography.families.${cat}`);
  if (mode !== 'light' && own !== undefined) return null;
  // Asked of a brand that names both, so the answer is what the category follows and not whether it does now.
  const group = followedGroup({ body: '-', label: '-' }, cat as Parameters<typeof followedGroup>[1], getPath(brandState, 'typography.faces') as Parameters<typeof followedGroup>[2]);
  const ty = theme.typography;
  const face = (ty.familiesByMode?.[mode] ?? ty.families).find((f) => f.group === group)?.stack[0];
  return group && face ? { group, face } : null;
};
/** The one built-in code face (owner decision 2026-12-03, #4852): the engine's default code face before #4806. The
 *  Code family select offers it for any brand, so picking it turns code styles on in one step, without adding a face
 *  to the library first. It is a Google font, so the web preview can load it and Figma serves it. */
export const CODE_BUILTIN_FACE = 'JetBrains Mono';
/** The faces a category's Light select offers, in order: the brand's typefaces (the library and every bound face), the
 *  category's bound face when that list lacks it, and, for `code` only, the built-in code face when neither names it
 *  (matched by slug). The code row's None is the page's, not a face. */
export const familyChoices = (cat: string, faces: readonly string[], bound: string): string[] => {
  const out = [...faces];
  if (bound && !out.includes(bound)) out.push(bound);
  if (cat === 'code' && !out.some((n) => typefaceSlug(n) === typefaceSlug(CODE_BUILTIN_FACE))) out.push(CODE_BUILTIN_FACE);
  return out;
};
/** The faces a category's select offers in a mode other than Light, after its Auto: the brand's typefaces but the
 *  Light face itself (choosing it would be Auto), the mode's own override when that list lacks it, and, for `code`,
 *  the built-in code face as in Light (owner decision 2026-12-04, #4852: any mode may override the code face). A brand
 *  with no code face has nothing to override, so the page offers no list there: code is turned on in Light. */
export const modeFamilyChoices = (cat: string, faces: readonly string[], base: string, override?: string): string[] =>
  familyChoices(cat, [...faces, base].filter(Boolean), override && override !== base ? override : '').filter((n) => n !== base);
/** "Apply to all": one face for every category but `code`, brand-wide. An empty choice writes nothing. */
export const setAllFamilies = (face: string): void => {
  if (!face) return;
  for (const g of BULK_CATS) setPath(brandState, `typography.families.${g}`, face);
};

// ── weights (legacy `renderWeightTable`, `renderCategorySetup`) ──────────────────────────────────────

/** A weight role's number. Light writes `typography.weightRoles.<role>`; another mode
 *  `modeLevers[mode].weights.<role>`. `undefined` clears it. */
export const setWeightRole = (mode: string, role: string, v: number | undefined): void => {
  if (mode === 'light') setPath(brandState, `typography.weightRoles.${role}`, v);
  else setModeLever(mode, `weights.${role}`, v);
};
/** The roles a category ships. An empty list UNSETS the key. */
export const setCategoryWeights = (g: string, roles: string[]): void => {
  setPath(brandState, `typography.weights.${g}`, roles.length ? roles : undefined);
};
/** Tick or untick one role for a category: `shipped` is the set the control was drawn from, `roleOrder` the
 *  role ramp's order, which the written list keeps. */
export const toggleCategoryWeight = (g: string, role: string, roleOrder: readonly string[], shipped: ReadonlySet<string>): void => {
  setCategoryWeights(g, roleOrder.filter((x) => (x === role ? !shipped.has(role) : shipped.has(x))));
};
/** Why unticking `role` on category `g` is refused, or `undefined` when it is allowed (#1639, #1681): a
 *  category's required role, or its last shipped one. The engine refuses both. */
export const categoryWeightLock = (g: string, role: string, shipped: ReadonlySet<string>): string | undefined => {
  const required = (REQUIRED_WEIGHT_ROLES as Record<string, { role: string; why: string } | undefined>)[g];
  if (shipped.has(role) && required?.role === role) return `${g.charAt(0).toUpperCase()}${g.slice(1)} always ships ${role} — ${required.why}.`;
  if (shipped.has(role) && shipped.size === 1) return 'Every text type ships at least one weight. Tick another before clearing this one.';
  return undefined;
};

// ── italics and links (legacy `renderCategorySetup`) ────────────────────────────────────────────────

/** The categories in `current` with `g` set to `on`, in category order. */
const toggled = (g: string, on: boolean, current: ReadonlySet<string>): string[] =>
  TYPE_GROUP_ORDER.filter((x) => (x === g ? on : current.has(x)));
/** Italic default (#1296). An emptied list UNSETS `typography.italicDefault`. */
export const setItalicDefault = (g: string, on: boolean, current: ReadonlySet<string>): void => {
  const next = toggled(g, on, current);
  setPath(brandState, 'typography.italicDefault', next.length ? next : undefined);
};
/** The -italic variants. An emptied list UNSETS `typography.italics` (#2006; the engine reads absent as none). */
export const setItalic = (g: string, on: boolean, current: ReadonlySet<string>): void => {
  const next = toggled(g, on, current);
  setPath(brandState, 'typography.italics', next.length ? next : undefined);
};
/** Why a category's Link cell cannot be cleared, or undefined when it can. Labels are always underlined, because a text
 *  button underlines its label (#2324; DRAFT words). Body and caption always cover every size (#4040, owner option 1,
 *  2026-12-06): the cell says the engine's own refusal sentence (approved 2026-12-06), so the lock and the refusal
 *  can't disagree about the reason. */
export const linkLock = (g: string): string | undefined =>
  (TYPE_LINK_ALWAYS as readonly string[]).includes(g) ? 'Always on for labels: a text button’s label is underlined.'
    : (TYPE_LINK_REQUIRED as readonly string[]).includes(g) ? 'Body and caption link styles always cover every size, because inline links use them.'
      : undefined;
/** Whether `list` holds exactly the engine's default link categories, in any order. */
const isLinkDefault = (list: readonly string[]): boolean =>
  list.length === TYPE_LINK_DEFAULT.length && TYPE_LINK_DEFAULT.every((x) => list.includes(x));
/** The type a `typography.links` item names: `title` for both `title` and `title.xs` (#112). */
const linkGroupOf = (item: string): string => { const dot = item.indexOf('.'); return dot < 0 ? item : item.slice(0, dot); };
/** The stored `typography.links` items, or the engine's default when unset: what the link controls are drawn from. */
export const linkEntries = (): string[] => [...((getPath(brandState, 'typography.links') as string[] | undefined) ?? TYPE_LINK_DEFAULT)];
/** Writes `items` in category order (a type's sizes keep the order given), unset when they equal the default (#2006).
 *  A category the engine always underlines (#2324: labels) is never written: it is not the brand's to set, and
 *  writing it would make a list that is otherwise the default read as a change. */
const writeLinks = (items: readonly string[]): void => {
  const rank = (x: string): number => (TYPE_GROUP_ORDER as readonly string[]).indexOf(linkGroupOf(x));
  const next = items.filter((x) => !(TYPE_LINK_ALWAYS as readonly string[]).includes(linkGroupOf(x)))
    .map((x, i) => [x, i] as const).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([x]) => x);
  setPath(brandState, 'typography.links', isLinkDefault(next) ? undefined : next);
};
/** A type's Link cell. On adds the type at every size; off removes it, its sizes included. `current` is the item list
 *  the control was drawn from (`linkEntries()` at draw time, #831: a second click before a repaint reads the list as
 *  drawn). Body and caption can't be turned off (#4040), so their cells are locked. */
export const setLink = (g: string, on: boolean, current: readonly string[]): void => {
  const rest = current.filter((x) => linkGroupOf(x) !== g);
  writeLinks(on ? [...rest, g] : rest);
};
/** The sizes a type's link styles cover, from the item list (#112): `'all'` for a bare type name, else the sizes listed. */
export const linkSizesOf = (g: string, current: readonly string[]): 'all' | string[] =>
  current.includes(g) ? 'all' : current.filter((x) => linkGroupOf(x) === g && x !== g).map((x) => x.slice(g.length + 1));
/** #112 (owner decision 2026-12-06): the "All sizes" / "Some sizes" switch and its size chips. `'all'` writes the bare
 *  type name back; a list writes one `<type>.<size>` item per size, in the order given. An empty list removes the
 *  type, as unticking its cell does: a type with no link sizes has no link styles. */
export const setLinkSizes = (g: string, sizes: 'all' | readonly string[], current: readonly string[]): void => {
  const rest = current.filter((x) => linkGroupOf(x) !== g);
  writeLinks(sizes === 'all' ? [...rest, g] : [...rest, ...sizes.map((v) => `${g}.${v}`)]);
};

/** #2942 (owner Q800 A) — the "Custom underline" switch. On writes the starting values, 5% thickness and 25% offset,
 *  as shares of the font size; off UNSETS `typography.underline`, which is auto for both (#2006: an unset key is the
 *  engine's default, so an auto brand's file carries nothing). */
export const setCustomUnderline = (on: boolean): void => {
  setPath(brandState, 'typography.underline', on
    ? { thickness: UNDERLINE_ON_DEFAULT.thickness / 100, offset: UNDERLINE_ON_DEFAULT.offset / 100 }
    : undefined);
};
/** One underline field, in whole percents of the font size (Q801 A). A value past a bound is corrected to the nearest
 *  bound HERE, before it is stored (the review of #3075, item 4): the saved brand, and a design.md exported from it,
 *  carry the corrected share (40 typed saves 0.2), never an out-of-range one. The engine's `resolveUnderline` clamps
 *  to the same bounds, so a hand-written brand is corrected on read as well. */
export const setUnderlinePct = (field: 'thickness' | 'offset', pct: number): void => {
  const { min, max } = UNDERLINE_BOUNDS[field];
  setPath(brandState, `typography.underline.${field}`, Math.max(min, Math.min(max, Math.round(pct))) / 100);
};

/** A text type's italic style, as the three chips name it (owner decision Q6): `'upright'` (no italic styles),
 *  `'both'` (each weight also ships an -italic variant) or `'only'` (italic is the only cut, #1296). Composed of
 *  the two legacy writes and nothing else, in the order the legacy page needed them (the two boxes were
 *  exclusive, so moving between `both` and `only` cleared one before setting the other). `italicG` and
 *  `italicDefG` are the sets the control was drawn from. An emptied `italics` or `italicDefault` is unset
 *  (#2006), and a chip that is already on writes nothing. */
export type ItalicStyle = 'upright' | 'both' | 'only';
export const italicStyleOf = (g: string, italicG: ReadonlySet<string>, italicDefG: ReadonlySet<string>): ItalicStyle =>
  italicDefG.has(g) ? 'only' : italicG.has(g) ? 'both' : 'upright';
export const setItalicStyle = (g: string, to: ItalicStyle, italicG: ReadonlySet<string>, italicDefG: ReadonlySet<string>): void => {
  const from = italicStyleOf(g, italicG, italicDefG);
  if (from === to) return;
  if (from === 'both') setItalic(g, false, italicG);
  if (from === 'only') setItalicDefault(g, false, italicDefG);
  if (to === 'both') setItalic(g, true, italicG);
  if (to === 'only') setItalicDefault(g, true, italicDefG);
};
/** The stored mode whose settings `mode` shows: itself, or for a mode the engine generated for an added brand (#6587,
 *  which the input doesn't hold), a stored mode of that brand. Null where the settings are the main brand's. */
const storedModeOf = (mode: string): string | null => {
  const customs = brandState.customModes ?? [];
  if (customs.some((m) => m.name === mode)) return mode;
  const brand = theme.customModes?.find((m) => m.name === mode && m.generated)?.brand;
  if (brand === undefined) return null;
  return modesAsBrands(customs, fileBrandSlug(brandState.id, brandState.root ?? 'prism')).find((m) => m.brand === brand)?.name ?? null;
};
/** #5761 (owner, 2026-12-24: A): an added brand's own italic-only text types, in `mode`, one of its modes: its list, else the
 *  main brand's, which it follows until it has one. Null in any other mode, where the setting is the main brand's.
 *  Every custom mode the input holds is a brand's, with a `brand` record or without one (an older custom mode has none, and the
 *  engine treats it as a brand of its own, #5642). */
export const addedBrandItalics = (mode: string): ReadonlySet<string> | null => {
  const stored = storedModeOf(mode);
  return stored === null ? null : new Set((getModeLever(stored, 'italicDefault') ?? brandState.typography?.italicDefault ?? []) as string[]);
};
/** Set `g` italic only, or upright, in every mode of the added brand `mode` belongs to. Once chosen, the list is the brand's
 *  own, even where it matches the main brand's: dropped, a later edit to the main brand would change this one. A chip
 *  that is already on writes nothing. */
export const setAddedBrandItalic = (mode: string, g: string, only: boolean): void => {
  const now = addedBrandItalics(mode) ?? new Set<string>();
  if (now.has(g) !== only) setModeLever(mode, 'italicDefault', toggled(g, only, now));
};
/** Reset `g` to the main brand's choice (#5484). Once that leaves the brand's list the same as the main brand's, the
 *  list is dropped, so the brand follows the main one again, as it did before its first choice. */
export const resetAddedBrandItalic = (mode: string, g: string): void => {
  const main = (brandState.typography?.italicDefault ?? []) as string[];
  setAddedBrandItalic(mode, g, main.includes(g));
  const now = addedBrandItalics(mode);
  if (now && now.size === main.length && main.every((x) => now.has(x))) setModeLever(mode, 'italicDefault', undefined);
};

// ── line height and letter spacing (legacy `renderLeadingTracking`, `renderRepoints`, the nudges) ────

/** Bind a rung to a ladder step, brand-wide: `typography.lineHeights.<rung>` or `.letterSpacings.<rung>`. */
export const setRungBinding = (field: RungField, rung: string, v: number): void => {
  setPath(brandState, `typography.${field}.${rung}`, v);
};
/** A mode's swap of one rung for another (`modeLevers[mode].<field>.<rung>`); `''` or `undefined` is Auto. */
export const setRepoint = (mode: string, field: RungField, rung: string, to: string | undefined): void => {
  setModeLever(mode, `${field}.${rung}`, to || undefined);
};
/** A category's leading or tracking nudge. Zero UNSETS the key. */
export const setShift = (g: string, field: ShiftField, n: number): void => {
  setPath(brandState, `typography.${field}.${g}`, n === 0 ? undefined : n);
};
// A tracking nudge steps along the six roles it always has (#2322): `TRACKING_SHIFT_KEYS`, the engine's own.
const keysOf = (field: ShiftField): readonly string[] => (field === 'leadingShift' ? LINE_HEIGHT_KEYS : TRACKING_SHIFT_KEYS);
/** The nudges that MOVE at least one of the category's styles (#377), engine-bounded to ±5. */
export const nudgeSteps = (group: string, field: ShiftField, ty: Typography = theme.typography): number[] => {
  const keys = keysOf(field);
  const idx = ty.composites.filter((c) => c.group === group)
    .map((c) => keys.indexOf(derivedRungFor(field, c.group as any, c.sizePx)))
    .filter((i) => i >= 0);
  if (!idx.length) return [0];
  const lo = Math.max(-5, -Math.max(...idx));
  const hi = Math.min(5, (keys.length - 1) - Math.min(...idx));
  const out: number[] = [];
  for (let v = lo; v <= hi; v++) out.push(v);
  return out;
};
/** The rung (or rungs, ramp order) a nudge lands the category on, through the engine's own `shiftRung`. */
export const resolvedRungs = (group: string, field: ShiftField, shift: number, ty: Typography = theme.typography): string => {
  const keys = keysOf(field);
  const idx = [...new Set(ty.composites.filter((c) => c.group === group)
    .map((c) => keys.indexOf(shiftRung(keys, derivedRungFor(field, c.group as any, c.sizePx), shift)))
    .filter((i) => i >= 0))].sort((a, b) => a - b);
  return idx.map((i) => keys[i]).join('–');
};

// ── cut pins (legacy `renderFacePins`' `setPin`) ─────────────────────────────────────────────────────

/** Pin a verbatim cut to one (category, weight-role) slot, with the family fixed to `family`, the category's
 *  bound face as the control showed it. A blank style (or no family) deletes the slot, pruning the category
 *  and then `typography.faces` itself, so a cleared pin leaves no `{ role: undefined }` behind. */
export const setFacePin = (cat: string, role: string, style: string, family: string | undefined): void => {
  const faces: Record<string, Record<string, FacePin>> = structuredClone(getPath(brandState, 'typography.faces') ?? {});
  const trimmed = style.trim();
  if (trimmed && family) {
    (faces[cat] ??= {})[role] = { family, style: trimmed };
  } else if (faces[cat]) {
    delete faces[cat][role];
    if (!Object.keys(faces[cat]).length) delete faces[cat];
  }
  setPath(brandState, 'typography.faces', Object.keys(faces).length ? faces : undefined);
};

// ── scale and limits (legacy `renderTypeSizes`, Layout's `renderResponsiveControls`) ──────────────────

/** The heading shape: `'default'` UNSETS `typography.typeScale`, unless a personality word would then fill it: it is
 *  written there, or choosing Default would leave the word's shape in place (#6062). */
export const setTypeScale = (key: string): void => {
  setPath(brandState, 'typography.typeScale', key === 'default' ? undefined : key);
  if (key === 'default' && leverInUse('typography.typeScale').word) setPath(brandState, 'typography.typeScale', key);
};
/** Why the engine would refuse a switch to shape `key`, or null when it builds (#2194). `pinned`: a pinned size
 *  collides at the new shape (#353), told apart by the same switch building once every pin is released, so
 *  Release pinned sizes fixes it. `titleFloor`: the 16px title floor under Compact, the engine's own rule (no
 *  release can fix it). `other`: anything else, with the engine's message. Runs trial builds: keep it out of
 *  per-keystroke paths. */
export type ScaleRefusal = { kind: 'pinned' } | { kind: 'titleFloor' } | { kind: 'other'; reason: string };
export const shapeBlocked = (key: string, cur: string): ScaleRefusal | null => {
  if (key === cur) return null;
  const refusal = (b: BrandInput): string | null => {
    try { brandTheme({ ...b, typography: { ...(b.typography as any), typeScale: key } } as any); return null; }
    catch (e) { return (e as Error).message; }
  };
  const why = refusal(brandState);
  if (why === null) return null;
  if (key === 'compact' && brandState.typography?.titleFloor === 16) return { kind: 'titleFloor' };
  return refusal(releasedBrand()) === null ? { kind: 'pinned' } : { kind: 'other', reason: why };
};
/** The brand as Release pinned sizes would leave it, with `brandState` untouched: the REAL `releasePinnedSizes()`
 *  runs on clones swapped into the two keys it writes, and the originals go back in `finally`, the same objects,
 *  so a "clash" is exactly what the button fixes and the two cannot drift (#2225 review). Synchronous: nothing
 *  observes the swap. */
const releasedBrand = (): BrandInput => {
  const s = brandState as Record<string, unknown>;
  const had = { typography: 'typography' in s, modeLevers: 'modeLevers' in s };
  const keep = { typography: s.typography, modeLevers: s.modeLevers };
  try {
    s.typography = structuredClone(keep.typography);
    s.modeLevers = structuredClone(keep.modeLevers);
    releasePinnedSizes();
    return structuredClone(brandState);
  } finally {
    for (const k of ['typography', 'modeLevers'] as const) { if (had[k]) s[k] = keep[k]; else delete s[k]; }
  }
};
/** The display ceiling, written as the rung name the select holds. */
export const setDisplayCeiling = (v: string): void => { setPath(brandState, 'typography.displayCeiling', v); };
/** What blocks a ceiling or the title floor: a size set individually (`'pinned'`, #2044, #2054), or a size picked under
 *  Underlined link styles (`'link'`, #5081, owner option A, 2026-12-07). The engine refuses both alike, a size on a
 *  rung the brand no longer makes; the reason says which, because only one of them was set individually. */
export type SizeHold = 'pinned' | 'link';
/** The sizes of `g` a sized link entry names (#112): `display.3xl` names 3xl. A bare type name covers every size the
 *  brand makes, so it follows the rungs and holds none. */
const linkedSizes = (g: string): string[] => { const s = linkSizesOf(g, linkEntries()); return s === 'all' ? [] : s; };
/** The ceilings the engine would refuse because they trim a display size the brand holds (#2044, #5081), each mapped
 *  to the largest such size, the one the reason names, and what holds it. A display size counts as set individually
 *  wherever the engine reads one: `typography.sizes.display`, a desktop or mobile `sizeOverrides.display` endpoint,
 *  and any mode's `modeLevers[mode].typeSizes.display`. A sized link entry (`display.3xl` in `typography.links`)
 *  holds its size too. When both hold the largest size, the reason is the pin's. The engine's own rule, no trial
 *  build: `displayCeiling` keeps the display rungs up to its position in `DISPLAY_VARIANTS` and refuses a size set,
 *  or a link entry, on any rung above it. */
export const ceilingBlocked = (): Map<string, { size: string; by: SizeHold }> => {
  const set = new Set<string>(Object.keys(brandState.typography?.sizes?.display ?? {}));
  for (const [v, ov] of Object.entries(brandState.typography?.sizeOverrides?.display ?? {}))
    if (ov?.desktop !== undefined || ov?.mobile !== undefined) set.add(v);
  for (const lev of Object.values(brandState.modeLevers ?? {}))
    for (const v of Object.keys(lev?.typeSizes?.display ?? {})) set.add(v);
  const order: readonly string[] = DISPLAY_VARIANTS;
  const topOf = (vs: Iterable<string>): number => Math.max(-1, ...[...vs].map((v) => order.indexOf(v)));
  const pinTop = topOf(set), linkTop = topOf(linkedSizes('display'));
  const top = Math.max(pinTop, linkTop);
  const ceiling = order[top];
  if (top < 0 || ceiling === undefined) return new Map();
  const hold = { size: ceiling, by: (pinTop === top ? 'pinned' : 'link') as SizeHold };
  return new Map(order.slice(0, top).map((c) => [c, hold]));
};
/** What refuses the 18px title floor, or null when it builds (#2054, #5081). Only the 16px floor makes title 2xs, and
 *  the engine refuses a size set, or a link entry, on a rung the brand does not make. Title 2xs counts as set
 *  individually wherever the engine reads one: `typography.sizes.title`, a desktop or mobile `sizeOverrides.title`
 *  endpoint, and any mode's `modeLevers[mode].typeSizes.title`. A `title.2xs` link entry holds it too; when both
 *  hold it, the reason is the pin's. The engine's own rule, no trial build. */
export const titleFloorBlocked = (): SizeHold | null => {
  const ty = brandState.typography;
  const ov = ty?.sizeOverrides?.title?.['2xs'];
  if (ty?.sizes?.title?.['2xs'] !== undefined || ov?.desktop !== undefined || ov?.mobile !== undefined
    || Object.values(brandState.modeLevers ?? {}).some((lev) => lev?.typeSizes?.title?.['2xs'] !== undefined)) return 'pinned';
  return linkedSizes('title').includes('2xs') ? 'link' : null;
};
/** The heading sizes whose mobile size is set individually, as `<group> <size>` in group order (#2055). The
 *  engine refuses a mobile size (`sizeOverrides.<group>.<size>.mobile`) while `responsive.fluid` is off, so
 *  turning it off is refused while any is set. The engine's own rule, no trial build. A desktop endpoint
 *  is not counted: it builds either way. */
export const fluidBlocked = (): string[] =>
  PER_MODE_SIZE_GROUPS.flatMap((g) => Object.entries(brandState.typography?.sizeOverrides?.[g] ?? {})
    .filter(([, ov]) => ov?.mobile !== undefined).map(([v]) => `${g} ${v}`));
/** Each display rung's px at the largest ceiling (`widest`), from one trial build; empty if it fails. */
export const ceilingPx = (widest: unknown): Map<string, number> => {
  try {
    const full = brandTheme({ ...brandState, typography: { ...brandState.typography, displayCeiling: widest as any } } as BrandInput);
    return new Map(full.typography.composites.filter((c) => c.group === 'display').map((c) => [c.variant, c.sizePx]));
  } catch { return new Map(); }
};
/** The 16px title floor: on writes `16`, off UNSETS the key (18 is the default). */
export const setTitleFloor = (on: boolean): void => { setPath(brandState, 'typography.titleFloor', on ? 16 : undefined); };
/** The caption floor (UI redesign S6.3: no surface edited it before). `10` writes 10; the default, 11, UNSETS
 *  the key, so a brand that never touched it stays byte-identical. */
export const setCaptionFloor = (px: 10 | 11): void => { setPath(brandState, 'typography.captionFloor', px === 10 ? 10 : undefined); };
/** The type size floor (UI redesign S6.3: no surface edited it before). `8` writes 8; the default, 10, UNSETS it. */
export const setSizeFloor = (px: 8 | 10): void => { setPath(brandState, 'typography.sizeFloor', px === 8 ? 8 : undefined); };
/** Fluid heading sizing. ALWAYS written, `true` included (the legacy page's bytes). */
export const setFluid = (on: boolean): void => { setPath(brandState, 'typography.responsive.fluid', on); };
/** The engine's refusal of viewport bound `key` at `n` (#2068), or null when the pair builds. The other bound is
 *  the brand's, else the engine's default (the theme's). The engine's own rule and its own sentence, no trial
 *  build: the minimum must be below the maximum, fluid on or off, with each value as entered. */
export const viewportRefusal = (key: 'minViewport' | 'maxViewport', n: number): string | null => {
  const bound = (k: 'minViewport' | 'maxViewport'): number => brandState.typography?.responsive?.[k] ?? theme.typography[k];
  const min = key === 'minViewport' ? n : bound('minViewport');
  const max = key === 'maxViewport' ? n : bound('maxViewport');
  if (!(min > 0)) return `The minimum viewport (${min}px) must be above 0px.`;   // #4538
  return min >= max ? `The minimum viewport (${min}px) must be smaller than the maximum viewport (${max}px).` : null;
};
/** A responsive viewport bound. A non-finite number writes nothing; returns whether it wrote. */
export const setResponsiveViewport = (key: 'minViewport' | 'maxViewport', n: number): boolean => {
  if (!Number.isFinite(n)) return false;
  setPath(brandState, `typography.responsive.${key}`, n);
  return true;
};

// ── individual sizes (legacy `renderTypeSizes`' helpers, `sizeCell`, `mobileCell`, Release) ─────────

/** Step a px value along the size ladder, clamped. `undefined` when there is no such step. */
export const ladderStep = (px: number, by: number): number | undefined => {
  const l = theme.typography.sizesPx, i = l.indexOf(px);
  if (i < 0) return undefined;
  const j = i + by;
  return j >= 0 && j < l.length ? l[j] : undefined;
};
/** Every heading size `t` ships in `group`, largest first: the row order for the size tables. */
export const rowsOf = (t: Theme, group: PerModeSizeGroup): Row[] =>
  t.typography.composites.filter((c) => c.group === group)
    .reduce((acc: Row[], c) => (acc.some((a) => a.variant === c.variant) ? acc : [...acc, { variant: c.variant, px: c.sizePx }]), [])
    .sort((a, b) => b.px - a.px);
/** Rows for the WIDEST range this brand could have, so a size trimmed by the ceiling or the floor shows as
 *  "outside range" rather than vanishing. Three trial builds, because widening can fail (`titleFloor: 16`
 *  is refused under `compact`, a pin can collide at the wider range); `null` when none builds. */
export const widestRowsOf = (): Map<PerModeSizeGroup, Row[]> | null => {
  const tries: Array<Partial<TypographyInput>> = [
    { displayCeiling: '3xl', titleFloor: 16 },
    { displayCeiling: '3xl' },
    { displayCeiling: '3xl', titleFloor: 16, sizes: undefined },
  ];
  for (const over of tries) {
    try {
      const t = brandTheme({ ...brandState, typography: { ...brandState.typography, ...over } } as BrandInput);
      return new Map(PER_MODE_SIZE_GROUPS.map((g) => [g, rowsOf(t, g)]));
    } catch { /* try the next relaxation */ }
  }
  return null;
};
/** The brand-wide (desktop) size pinned for one heading size, if any. */
export const brandSizePin = (group: PerModeSizeGroup, variant: string): number | undefined =>
  brandState.typography?.sizes?.[group]?.[variant];
/** A mode's own size for one heading size, if any. */
export const modeSizePin = (mode: string, group: PerModeSizeGroup, variant: string): number | undefined =>
  brandState.modeLevers?.[mode]?.typeSizes?.[group]?.[variant];
/** A #1587 viewport endpoint pin (`sizeOverrides.<g>.<v>.<vp>`), if any. */
export const viewportPin = (group: PerModeSizeGroup, variant: string, vp: 'desktop' | 'mobile'): number | undefined =>
  brandState.typography?.sizeOverrides?.[group]?.[variant]?.[vp];
/** Drop `typography` once a clear has emptied it, so a brand that arrived without the key (a new brand, a
 *  `design.md` without one) is byte-identical again, not `typography: {}`: `isDirty` is exact equality (#1071).
 *  The clear paths never create the key, the write paths do, and this is the one place it goes again. */
const pruneTypography = (): void => {
  if (brandState.typography && !Object.keys(brandState.typography).length) delete brandState.typography;
};
/** Set or clear a brand-wide size, pruning empties (`typography` included) so an all-cleared brand stays
 *  byte-identical. */
const setBrandSize = (group: PerModeSizeGroup, variant: string, px: number | undefined): void => {
  if (px === undefined) {
    const ty = brandState.typography;
    const g = ty?.sizes?.[group];
    if (!ty?.sizes || !g) return;
    delete g[variant];
    if (!Object.keys(g).length) delete ty.sizes[group];
    if (!Object.keys(ty.sizes).length) delete ty.sizes;
    pruneTypography();
    return;
  }
  (((brandState.typography ??= {}).sizes ??= {})[group] ??= {})[variant] = px;
};
/** Set or clear a viewport endpoint pin, pruning empties one axis deeper than `setBrandSize`. */
const setViewportSize = (group: PerModeSizeGroup, variant: string, vp: 'desktop' | 'mobile', px: number | undefined): void => {
  if (px === undefined) {
    const ty = brandState.typography;
    const rung = ty?.sizeOverrides?.[group]?.[variant];
    if (!ty?.sizeOverrides || !rung) return;
    delete rung[vp];
    if (!Object.keys(rung).length) delete ty.sizeOverrides[group]![variant];
    if (ty.sizeOverrides[group] && !Object.keys(ty.sizeOverrides[group]!).length) delete ty.sizeOverrides[group];
    if (!Object.keys(ty.sizeOverrides).length) delete ty.sizeOverrides;
    pruneTypography();
    return;
  }
  ((((brandState.typography ??= {}).sizeOverrides ??= {})[group] ??= {})[variant] ??= {})[vp] = px;
};
/** One heading size: `mode` `null` writes the brand-wide (desktop) size in `typography.sizes`; a mode writes
 *  `modeLevers[mode].typeSizes`. `undefined` clears it, pruned. */
export const setSizePin = (mode: string | null, group: PerModeSizeGroup, variant: string, px: number | undefined): void => {
  if (mode) setModeLever(mode, `typeSizes.${group}.${variant}`, px);
  else setBrandSize(group, variant, px);
};
/** One heading size's MOBILE endpoint (`sizeOverrides.<g>.<v>.mobile`, #1587). `undefined` returns it to the
 *  derived value, pruned. The studio never writes the desktop endpoint here; `setSizePin` is desktop. */
export const setMobileSize = (group: PerModeSizeGroup, variant: string, px: number | undefined): void => {
  setViewportSize(group, variant, 'mobile', px);
};
/** "Release pinned sizes": drop every brand-wide heading size, every viewport pin and every mode's sizes. A caption
 *  size (#3077) stays: it never moves with the type scale, so it is never the clash this button resolves. */
export const releasePinnedSizes = (): void => {
  const ty = brandState.typography;
  if (ty) {
    const caption = ty.sizes?.caption;
    delete ty.sizes; delete ty.sizeOverrides;
    if (caption) ty.sizes = { caption };
    pruneTypography();
  }
  for (const m of Object.keys(brandState.modeLevers ?? {})) setModeLever(m, 'typeSizes', undefined);
};
/** How many heading sizes are pinned anywhere: brand-wide, per mode, and viewport endpoints. Caption sizes (#3077)
 *  are not counted: the line says the count keeps its size when the scale moves, which caption always does. */
export const pinnedSizeCount = (): number => {
  let n = 0;
  const bs = brandState.typography?.sizes ?? {};
  for (const g of PER_MODE_SIZE_GROUPS) n += Object.keys(bs[g] ?? {}).length;
  for (const m of Object.keys(brandState.modeLevers ?? {})) {
    const ms = brandState.modeLevers?.[m]?.typeSizes ?? {};
    for (const g of Object.keys(ms) as PerModeSizeGroup[]) n += Object.keys(ms[g] ?? {}).length;
  }
  const vo = brandState.typography?.sizeOverrides ?? {};
  for (const g of Object.keys(vo) as PerModeSizeGroup[])
    for (const variant of Object.keys(vo[g] ?? {}))
      n += Object.keys(vo[g]![variant] ?? {}).length;
  return n;
};

// ── caption sizes and the letter spacing pin (#3077, owner decisions 2026-10-27: caption A, tracking A) ──────

/** The rungs `typography.sizes.caption` may set: md and lg (xs and sm are pinned by their floors). Declared as a bare
 *  `const` and exported below, because `packages/engine/lint-ramp-steps.ts` reads this array literal by the
 *  `const NAME = [` shape and holds it to the caption sizes every brand emits. */
const CAPTION_SIZE_RUNGS = ['md', 'lg'] as const;
export { CAPTION_SIZE_RUNGS };
export type CaptionSizeRung = typeof CAPTION_SIZE_RUNGS[number];
/** The caption size set for one rung, if any. */
export const captionSizePin = (variant: CaptionSizeRung): number | undefined => brandState.typography?.sizes?.caption?.[variant];
/** Whether the 10px caption floor is refused because caption md is set to 10px (#3084). The 10px floor adds caption sm
 *  at 10px below md, and the engine refuses a caption ramp that is not strictly increasing. Caption md is set only in
 *  `typography.sizes.caption` (`sizeOverrides` and `modeLevers` refuse caption), and never below 10px, so this is the
 *  one clash. The engine's own rule, no trial build. */
export const captionFloorBlocked = (): boolean => (captionSizePin('md') ?? Infinity) <= 10;
/** Set or clear a caption size. Brand-wide: caption has one size in every mode, so any editable mode writes the same
 *  bytes. `undefined` clears it, pruning the caption map, `sizes` and `typography`, so a cleared brand stays byte-identical. */
export const setCaptionSize = (variant: CaptionSizeRung, px: number | undefined): void =>
  // `setPath`'s clear prunes every parent it empties, up to `typography` itself (#4208, the #1071 bug).
  setPath(brandState, `typography.sizes.caption.${variant}`, px);
/** The letter spacing role a text type is pinned to, if any. */
export const trackingPinOf = (g: string): string | undefined => (brandState.typography?.tracking as Record<string, string> | undefined)?.[g];
/** Pin a text type's letter spacing to a role, or `undefined` to follow its size and nudge again, pruning an emptied
 *  `tracking` and `typography` so a cleared brand stays byte-identical. Brand-wide. */
export const setTrackingPin = (g: string, role: string | undefined): void =>
  // A clear prunes an emptied `tracking` and then an emptied `typography` (#4208, the #1071 bug).
  setPath(brandState, `typography.tracking.${g}`, role);

// ── each text type's line height and letter spacing menus (#3079: Q808 A, Q3079.4 A, Q3079.5 A) ────────────────

/** A card's two menus. `lh` writes the leading pin (`typography.leading`, #3079) and clears `leadingShift`; `ls` writes
 *  the tracking pin (`typography.tracking`, #3077) and clears `trackingShift`. */
export type SpacingKind = 'lh' | 'ls';
const SPACING = {
  lh: { pin: 'leading', shift: 'leadingShift', keys: LINE_HEIGHT_KEYS },
  ls: { pin: 'tracking', shift: 'trackingShift', keys: LETTER_SPACING_KEYS },
} as const;
/** Every rung a menu lists, in ramp order: all seven line heights, all nine letter spacings, `open` included. */
export const spacingRungs = (kind: SpacingKind): readonly string[] => SPACING[kind].keys;
/** A run of a text type's sizes that land on one rung, smallest size first. */
export type SpacingRun = { readonly rung: string; readonly variants: readonly string[] };
/** What a card's menu shows. `selected` is the entry checked: a rung, `'default'` (nothing stored), or `'current'`
 *  (a stored nudge that lands on more than one rung, Q3079.5 A). `now` is what the text type builds with today and
 *  `derived` what it builds with nothing stored, each as runs over its sizes, smallest first. */
export type SpacingMenu = { readonly selected: string; readonly now: readonly SpacingRun[]; readonly derived: readonly SpacingRun[]; readonly pin?: string; readonly shift: number };
const runsOf = (sizes: readonly { v: string; rung: string }[]): SpacingRun[] => {
  const out: { rung: string; variants: string[] }[] = [];
  for (const s of sizes) {
    const last = out[out.length - 1];
    if (last && last.rung === s.rung) last.variants.push(s.v); else out.push({ rung: s.rung, variants: [s.v] });
  }
  return out;
};
/** The menu for text type `g`. The rungs a size lands on today are read from the built composites (the engine's own
 *  answer, pins and nudges included); the derived rungs come from `derivedRungFor`, so neither can disagree with the
 *  build. */
export const spacingMenu = (g: string, kind: SpacingKind, ty: Typography = theme.typography): SpacingMenu => {
  const spec = SPACING[kind];
  const seen = new Set<string>();
  const sizes: { v: string; px: number; rung: string }[] = [];
  for (const c of ty.composites) {
    if (c.group !== g || seen.has(c.variant)) continue;
    seen.add(c.variant);
    sizes.push({ v: c.variant, px: c.sizePx, rung: kind === 'lh' ? c.lineHeight : c.tracking });
  }
  sizes.sort((a, z) => a.px - z.px);
  const now = runsOf(sizes);
  const derived = runsOf(sizes.map((s) => ({ v: s.v, rung: derivedRungFor(spec.shift, g as any, s.px) })));
  const pin = (brandState.typography?.[spec.pin] as Record<string, string> | undefined)?.[g];
  const shift = (brandState.typography?.[spec.shift] as Record<string, number> | undefined)?.[g] ?? 0;
  const distinct = [...new Set(now.map((r) => r.rung))];
  const selected = pin ?? (!shift ? 'default' : distinct.length === 1 ? must(distinct[0], 'the one rung every size shares') : 'current');
  return { selected, now, derived, ...(pin ? { pin } : {}), shift };
};
/** A menu pick. A rung writes the pin and removes the nudge; `null` (Default) removes both. Brand-wide. The Current
 *  entry writes nothing, so its caller never calls this. */
export const setSpacing = (g: string, kind: SpacingKind, rung: string | null): void => {
  const spec = SPACING[kind];
  if (rung !== null) setPath(brandState, `typography.${spec.pin}.${g}`, rung);
  else setPath(brandState, `typography.${spec.pin}.${g}`, undefined);
  // `setPath`'s clear prunes every emptied parent up to `typography` (#1071, #4208), so a brand that clears every
  // pin or nudge reads as one that never set one.
  setPath(brandState, `typography.${spec.shift}.${g}`, undefined);
};
