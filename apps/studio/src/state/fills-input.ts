/**
 * The Surfaces & fills writes (UI redesign S4a): every edit Color › Surfaces & fills makes to the working
 * brand, and the readings its levers need, in one module with no DOM.
 *
 * WHY HERE AND NOT IN `main.ts`. These were closures inside the legacy Surfaces page (`renderSurfacesEditor`,
 * `renderForegroundsEditor`, `renderForegroundEditor` and the gradient editor). The new page must not import
 * `main.ts` (plan §3.10), so the writes moved out UNCHANGED IN WHAT THEY WRITE (the S2 rule: behavior-neutral,
 * byte for byte on the persisted brand input). Each function below names the legacy closure it came from.
 * What changed is only who repaints: the legacy closures called `applyFull()`; these call nothing, and the
 * caller calls `rebuild()`, which tells the `brand` topic.
 *
 * THE MODE A WRITE TARGETS IS AN ARGUMENT. The legacy editors wrote `currentMode` from inside; the new page
 * passes the mode the preview shows, which is the same store value (`setCurrentMode`), so the two agree.
 * Since S4c the surface writes take it too (owner decision Q22): the page draws one set of surface controls,
 * for the previewed mode, where it drew a Light group and a Dark group, and each writes what that mode's group
 * wrote.
 *
 * WHAT S4c CHANGED IN WHAT IS WRITTEN. The link row and its set write (`setLinkOverride`) are gone: links are
 * edited on Color › Interactive only (owner decision Q28, #1961). The Fields rows (Q29, #1962) are new: seven
 * roles that had no editor, each a plain `setRoleOverride`, the write `field.fill` always had.
 *
 * WHAT S4d ADDS (owner decisions Q44 to Q50). Rows for the 83 Surfaces & fills roles that had no editor, each a
 * plain `setRoleOverride` on the palette the engine derives the role from (measured: every one takes a step of
 * that palette, in light and dark, on all three corpus brands): the subtle fills and the on-color inks, the
 * inverse ladders, fills, inks and borders, the page borders, and the icons. The icon rows are LOCKED while
 * icons match text (`iconContrast: 'text'`, the engine's #1968: a text override then carries to its icon twin),
 * and `unpairIcons` writes the lever's other value, exactly as the lever's own control does. Two roles stay
 * read-only by declared reason: the focus rings (#1966). The page and the band step keep their writes; only
 * their control became the step picker (Q45).
 *
 * WHAT S4e ADDS (#1972). The four background tiers, `background.secondary`/`.tertiary` and their inverse twins,
 * were read-only rows waiting on an engine input; the engine's #1987 made them `surfaces.<mode>.secondary`,
 * `.tertiary`, `.inverseSecondary` and `.inverseTertiary`, and refuses an override on any of them. So their
 * writes are surface writes, like the Page's and the band's, never `setRoleOverride`: `setSurfaceTier` (the
 * page's type) and `setInverseTier` (the band's type). Auto clears the input, pruning as an override clears.
 */
import { brandTheme, type GradientInput, type ScrimStrength, type InteractiveGround, leverManifest, BUILTIN_MODES, resolveAllModes, shownColors, hex, hexToRgb, rgbToOklch, PAGE_MIN_L, contrast, focusRingGrounds } from '@prism3/engine';
import { brandState, getPath, inMode, keepGradients, keptNow, setPath, theme } from './store';
import { resolvedModes } from './verdict';
import { STATUS_ROLES } from './palette-input';
import { floorResetText, groundStepsOf, ringResetText } from './floor-refusal';
import { groundHexer } from './contrast-pairs';
import { modeLabel } from './mode-label';

/** A resolved role, the slice the levers read. `alpha` is set on a translucent role (a wash: the scrim, the
 *  veils), whose `hex` is its opaque base, never the color anyone sees. */
export type FillRole = { hex: string; path?: string; ratio?: number; min?: number; against?: string; alpha?: number; tint?: { fill: string; opacity: number }; alsoAgainst?: { against: string; min: number } };
/** The other grounds a fill row's role is also held to its own floor on (#5185): the engine's `alsoAgainst`
 *  (`border.tertiary` clears 3:1 on every page and surface tier, and names the one it measures lowest on), as hexes
 *  for the step picker's `also`. A second ground held to a different bar (`inverse.foreground.tertiary` against its
 *  ink at 4.5:1) is not the floor the picker draws, so it is left out. A see-through ground (a quiet status
 *  background in dark, #5792) gives every color it shows as. */
export const alsoGroundsOf = (role: FillRole, roles: Readonly<Record<string, FillRole | undefined>>): string[] => {
  const a = role.alsoAgainst;
  return a && a.min === role.min ? shownColors(roles, a.against).map(hex) : [];
};
/** A focus ring's role, and the colors its pick answers for in `mode`, its own ground first, each with the ratio it needs
 *  (#1966): the engine's own list, which it refuses a pick by, so the picker blocks what the engine would. */
export type RingRole = 'border.focus' | 'inverse.border.focus';
export const ringGroundsOf = (mode: string, role: RingRole): Array<{ hex: string; min: number }> => {
  const m = resolvedModes(theme).find((x) => x.mode === mode);
  return m ? focusRingGrounds(m, role, theme.colorFormat).map((g) => ({ hex: hex(g.rgb), min: g.min })) : [];
};
/** A ring in `color`: its lowest ratio over those, and whether the engine refuses it. */
export const rateRing = (mode: string, role: RingRole, color: string): { ratio: number; refused: boolean } => {
  const on = ringGroundsOf(mode, role).map((g) => ({ min: g.min, ratio: contrast(hexToRgb(color), hexToRgb(g.hex)) }));
  return { ratio: Math.min(...on.map((g) => g.ratio)), refused: on.some((g) => g.ratio < g.min) };
};
/** The palettes a ring picks from (#1966): the one it is on, then every other but success, warning and danger, whose
 *  colors would read as a status around a control (#4604). Info stays, since Automatic itself uses it. */
export const ringPalettes = (mode: string, role: RingRole): string[] => {
  const on = stepOfPath(rolesIn(mode)[role]?.path)?.palette, info = inMode(theme.roleToPalette.info, mode);
  return [...new Set([...(on ? [on] : []), inMode(theme.roleToPalette.action, mode), ...bandPalettes(), info])].filter((p) => stepsOf(p).length);
};
/** Every role in `mode`, resolved from the current theme (one `resolveAllModes` per theme, shared). */
export const rolesIn = (mode: string): Record<string, FillRole | undefined> =>
  (resolvedModes(theme).find((x) => x.mode === mode)?.roles ?? {}) as Record<string, FillRole | undefined>;

/** A palette's step keys (`'050'`, `'100'`, …), in ramp order. */
export const stepsOf = (palette: string): string[] => (theme.palettes.find((p) => p.palette === palette)?.steps ?? []).map((s) => s.key);
/** A palette step's hex, by its key. */
export const stepHex = (palette: string, step: string): string | null =>
  theme.palettes.find((p) => p.palette === palette)?.steps.find((s) => s.key === step)?.hex ?? null;
/** What a role is measured on, as a hex: a role in `roles`, a palette step, or plain white or black (#6236). */
export const groundHexOf = (roles: Readonly<Record<string, { readonly hex: string } | undefined>>, ground: string): string | null =>
  groundHexer(stepHex)({ roles }, ground);
/** The palette and step a resolved role's path names (`pds3.core.palette.primary.600` → primary, 600), or
 *  null for a fixed primitive with no step (`white`, `transparent`). */
export const stepOfPath = (path: string | undefined): { palette: string; step: string } | null => {
  if (!path) return null;
  const parts = path.split('.');
  const i = parts.indexOf('palette');
  if (i < 0 || parts.length < i + 3) return null;
  return { palette: parts[i + 1], step: parts[i + 2] };
};

// ── page surfaces (legacy `renderSurfacesEditor`) ────────────────────────────────────────────────────

/** The built-in modes whose surfaces are configurable. A custom mode's are too, under its own `surfaces.<name>` (#1946, #4274). */
export const SURFACE_MODES = ['light', 'dark'] as const;
export type SurfaceMode = typeof SURFACE_MODES[number];
/** Which surfaces the controls show while the preview shows `mode` (owner decision Q22: every semantic page
 *  edits the mode the preview shows). `source` is the `surfaces.<key>` the controls read and the mode whose
 *  resolved roles they show; `family` is the appearance an unset page falls back to (white or black), as the
 *  engine's defaults do. Light and Dark are their own, and editable. A derived mode has no surfaces of its own,
 *  so its controls show its family's (the engine's `BUILTIN_MODES`), read-only. A custom mode is a snapshot
 *  (#1946): the engine renders it from its own `surfaces.<name>`, never its base's, so its controls show that and
 *  write it (#4274, owner decision O3 C). An added brand's modes are custom modes too. */
export const surfaceSourceOf = (mode: string): { source: string; family: SurfaceMode; editable: boolean } => {
  if ((SURFACE_MODES as readonly string[]).includes(mode)) return { source: mode, family: mode as SurfaceMode, editable: true };
  const derived = BUILTIN_MODES.find((d) => d.name === mode)?.family;
  if (derived) return { source: derived === 'dark' ? 'dark' : 'light', family: derived === 'dark' ? 'dark' : 'light', editable: false };
  // What the engine generates for an added brand (#4472) is in the theme, not the input: its controls show the surfaces of the brand's
  // own mode it measures against, or its family's defaults where the brand has none.
  const custom = brandState.customModes?.find((c) => c.name === mode);
  const generated = custom ? undefined : theme.customModes?.find((c) => c.name === mode);
  if (generated) return { source: generated.surfaces ?? mode, family: generated.base.endsWith('dark') ? 'dark' : 'light', editable: false };
  if (custom) return { source: mode, family: custom.base === 'dark' ? 'dark' : 'light', editable: true };
  return { source: 'light', family: 'light', editable: false };
};

/** The token each surface control sets, by the `surfaces.<mode>` field it writes: the page writes `base`,
 *  which the engine paints as `background.primary`; the inverse band writes `inverseBase`, painted as
 *  `inverse.background.primary` (#956). The controls name it, so the lever lines up with the preview. The
 *  contrast floor is a setting, not a token, and is not here. */
export const SURFACE_TOKENS = {
  base: 'background.primary', inverseBase: 'inverse.background.primary',
  // The second and third tiers of both ladders (#1972): inputs since the engine's #1987, so their controls write
  // `surfaces.<mode>.<field>`, never an `overrides` entry (the engine refuses one, naming the input).
  secondary: 'background.secondary', tertiary: 'background.tertiary',
  inverseSecondary: 'inverse.background.secondary', inverseTertiary: 'inverse.background.tertiary',
} as const;
/** The page's tiers: the page's own type (`base`'s): white, black or a neutral step. */
export const PAGE_TIERS = ['secondary', 'tertiary'] as const;
export type PageTier = typeof PAGE_TIERS[number];
/** The inverse fill's tiers: `inverseBase`'s type, a neutral step or `{ palette, step }` on a band palette. */
export const INVERSE_TIERS = ['inverseSecondary', 'inverseTertiary'] as const;
export type InverseTier = typeof INVERSE_TIERS[number];
/** The scrim (owner decision, 2026-10-02): a read-only row in Background fills, the role the preview's Background
 *  section ends on. It is a translucent wash (`<ns>.black-alpha.<n>`), so it has no ramp step to pick: the row
 *  reads out its primitive and its opacity, as the legacy Interactive page's wash read-out (`washSourceRead`
 *  in `main.ts`) does. */
export const SCRIM_ROLE = 'scrim.default';
/** The scrim's strength (#3050, owner Q825 B), the Scrim section's control: brand-wide, since the engine holds the
 *  per-mode steps itself, so it writes the same bytes from any editable mode (the Q54 rule). Unset reads as the
 *  manifest's default. */
export const brandScrimStrength = (): ScrimStrength =>
  (getPath(brandState, 'scrimStrength') ?? leverManifest.find((l) => l.key === 'scrimStrength')?.default ?? 'standard') as ScrimStrength;
export const setScrimStrength = (v: ScrimStrength): void => { setPath(brandState, 'scrimStrength', v); };
/** The darkest ground the brand's controls may sit on (#3339, owner C; the control's copy is a DRAFT). Brand-wide, like
 *  the scrim's strength: the engine holds the per-mode grounds itself, so it writes the same bytes from any editable
 *  mode. Unset reads as the manifest's default, `floor`, today's behavior. */
export const brandInteractiveGround = (): InteractiveGround =>
  (getPath(brandState, 'interactiveGround') ?? leverManifest.find((l) => l.key === 'interactiveGround')?.default ?? 'floor') as InteractiveGround;
export const setInteractiveGround = (v: InteractiveGround): void => { setPath(brandState, 'interactiveGround', v); };
/** A wash's read-out: its primitive by palette and step (`black-alpha 40`), and its opacity in percent. */
export const washReadOf = (r: FillRole): { primitive: string; opacity: number } => {
  const parts = (r.path ?? '').split('.');
  return { primitive: parts.length >= 2 ? `${parts[parts.length - 2]} ${parts[parts.length - 1]}` : (r.path ?? '—'), opacity: Math.round((r.alpha ?? 1) * 100) };
};
/** The neutral steps a page surface or a contrast floor can name, read off the brand's own neutral palette
 *  (labels padded as the token is: `neutral 050`). The stored value stays numeric. */
export const neutralStepOptions = (): Array<{ value: number; label: string }> => {
  const pal = theme.palettes.find((p) => p.palette === inMode('neutral'));
  return (pal?.steps ?? []).map((s) => ({ value: Number(s.key), label: `${inMode('neutral')} ${s.key}` }));
};
/** The page's choices as the step picker lists them (owner decision Q45, the select's option set unchanged):
 *  White, every neutral step by its key, then Black. White and Black are the engine's fixed primitives
 *  (`core.palette.white`, `.black`), not ramp steps. The picker hands back the key, which `setSurfaceBase`
 *  writes exactly as the select's value was written (`'050'` and `'50'` are both the number 50). */
export const pageSteps = (): Array<{ key: string; hex: string }> => {
  const pal = theme.palettes.find((p) => p.palette === inMode('neutral'));
  return [{ key: 'white', hex: '#ffffff' }, ...(pal?.steps ?? []).map((s) => ({ key: s.key, hex: s.hex })), { key: 'black', hex: '#000000' }];
};
/** The page as the input holds it: its palette and step key (`'white'`, `'black'` or a step's), or null when unset. A page on
 *  another palette (#5976) reads as that palette. */
export const pageOf = (mode: string): { palette: string; step: string } | null => surfaceAt(mode, 'base');
/** The palettes a page tier picks from (#5976): the page's gray list, then in a light mode every palette the inverse fill can use.
 *  The page itself (`forPage`) lists only the steps light enough to be one, since the engine refuses the rest. */
export const pagePalettes = (mode: string, forPage: boolean): Array<{ palette: string; steps: Array<{ key: string; hex: string }> }> => {
  const nPal = inMode('neutral', mode), gray = { palette: nPal, steps: pageSteps() };
  if (surfaceSourceOf(mode).family === 'dark') return [gray];
  return [gray, ...bandPalettes().filter((p) => p !== nPal).map((palette) => ({ palette, steps: (theme.palettes.find((p) => p.palette === palette)?.steps ?? [])
    .filter((s) => !forPage || rgbToOklch(hexToRgb(s.hex)).l >= PAGE_MIN_L).map((s) => ({ key: s.key, hex: s.hex })) })).filter((p) => p.steps.length)];
};
/** A pick as the input holds it: white, black or a neutral step's number, and `{ palette, step }` on another palette. */
const surfaceValue = (mode: string, v: string, palette?: string): string | number | { palette: string; step: number } =>
  v === 'white' || v === 'black' ? v : palette === undefined || palette === inMode('neutral', mode) ? Number(v) : { palette, step: Number(v) };
/** The page surface: `white`, `black` or a step (the picker's key), on the grays unless a `palette` is named, or back to
 *  the page the mode starts on, `undefined` (#5484). */
export const setSurfaceBase = (mode: string, v: string | undefined, palette?: string): void => {
  if (v === undefined) clearSurface(mode, 'base');
  else setPath(brandState, `surfaces.${mode}.base`, surfaceValue(mode, v, palette));
  resetStrandedFloor(mode);
};
/** The notice a floor reset leaves (owner decision Q69 A), for the mode and the brand it was made on, or null. It is
 *  held here, not drawn once, so the repaint the edit triggers still shows it; the next Surfaces edit clears it. */
let floorReset: { mode: string; brand: object; text: string } | null = null;
export const floorResetNotice = (mode: string): string | null =>
  floorReset && floorReset.mode === mode && floorReset.brand === brandState ? floorReset.text : null;
export const clearFloorReset = (): void => { floorReset = null; };
/** A page background moved (Q69 A): when `mode`'s set floor is on none of its grounds now, the engine would refuse
 *  the brand (#2227), so the floor goes back to Auto and says so. The grounds are read off the brand with the floor
 *  removed, as the engine checks them. */
const resetStrandedFloor = (mode: string): void => {
  const step = brandState.surfaces?.[mode]?.floorStep;
  if (step == null) return;
  const g = groundStepsOf(brandState, mode);
  if (!g || g.steps.some((k) => Number(k) === Number(step))) return;
  const key = (theme.palettes.find((p) => p.palette === g.palette)?.steps ?? []).find((s) => Number(s.key) === Number(step))?.key ?? String(step);
  setSurfaceFloor(mode, '');
  floorReset = { mode, brand: brandState, text: floorResetText(mode, g.palette, key) };
};
/** The mode the contrast floor's row reads for the previewed `mode`: the one its controls show, unless that mode is
 *  measured on another step. High contrast dark is drawn from dark and keeps its own floor (#5792). */
export const floorModeOf = (mode: string): string => {
  const { source } = surfaceSourceOf(mode);
  const at = (m: string): string | undefined => rolesIn(m)['foreground.brand']?.against;
  return at(source) === at(mode) ? source : mode;
};
/** The contrast floor's Auto option, in `mode`: the floor the ENGINE derives with no `floorStep`, read off the
 *  resolved theme (`foreground.brand`'s `against`, the floor every floor-gated role is measured on). With nothing
 *  declared that is `background.secondary`'s step, and the option says it follows the tier; at the ladder's ends it
 *  is not (Page Black in Light: the tier snaps to black, the floor stays neutral 950), and the option names the
 *  floor alone. While a `floorStep` is set the engine's floor is that step, so the Auto floor is read off the brand
 *  with it removed: the option says what Auto would restore. Display only; it writes nothing. */
export const floorAutoLabel = (mode: string): string => {
  const roles = brandState.surfaces?.[mode]?.floorStep == null ? rolesIn(mode) : autoFloorRoles(mode);
  const floor = roles['foreground.brand']?.against;
  if (!floor) return 'Automatic';
  const shown = (s: string): string => s.split('.').join(' ');
  const sec = stepOfPath(roles[SURFACE_TOKENS.secondary]?.path);
  const secKey = sec ? `${sec.palette}.${sec.step}` : roles[SURFACE_TOKENS.secondary]?.path?.split('.').pop();
  return floor === secKey ? `Automatic · follows ${SURFACE_TOKENS.secondary} (${shown(floor)})` : `Automatic · ${shown(floor)}`;
};
/** The role the Auto floor follows in `mode` (`background.secondary`), or null when Auto is not on that tier's step
 *  (the ladder's ends). The accessible name says it after the visible label (owner, option 1 on #2193). */
export const floorAutoFollows = (mode: string): string | null => {
  const roles = brandState.surfaces?.[mode]?.floorStep == null ? rolesIn(mode) : autoFloorRoles(mode);
  const floor = roles['foreground.brand']?.against;
  const sec = stepOfPath(roles[SURFACE_TOKENS.secondary]?.path);
  const secKey = sec ? `${sec.palette}.${sec.step}` : roles[SURFACE_TOKENS.secondary]?.path?.split('.').pop();
  return floor && floor === secKey ? SURFACE_TOKENS.secondary : null;
};
/** The floor picker's visible Auto label (owner decision FL1 A, #2197): "Auto · ‹step›", the step the Auto floor is
 *  on, named as the picker names steps. `floorAutoLabel`'s full sentence is the button's tooltip. The accessible name
 *  is the owner's option 1 on #2193, built in `color-fills.ts`: "Contrast floor, ‹mode›: ‹this label›, follows
 *  ‹`floorAutoFollows`›. Pick a step", the clause dropped where the floor follows no tier, so the tier is still said. */
export const floorAutoShortLabel = (mode: string): string => {
  const roles = brandState.surfaces?.[mode]?.floorStep == null ? rolesIn(mode) : autoFloorRoles(mode);
  const floor = roles['foreground.brand']?.against;
  return floor ? `Automatic · ${floor.split('.').join(' ')}` : 'Automatic';
};
/** `mode`'s roles as the engine resolves them with `surfaces.<mode>.floorStep` removed: the brand Auto would leave.
 *  One extra resolve per theme, only while a floor is set, cached by the theme object as `resolvedModes` is. */
let autoFloor: { theme: unknown; mode: string; roles: Record<string, FillRole | undefined> } | null = null;
const autoFloorRoles = (mode: string): Record<string, FillRole | undefined> => {
  if (autoFloor && autoFloor.theme === theme && autoFloor.mode === mode) return autoFloor.roles;
  const b = structuredClone(brandState);
  delete (b.surfaces?.[mode] as { floorStep?: number } | undefined)?.floorStep;
  let roles: Record<string, FillRole | undefined> = {};
  try { roles = (resolveAllModes(brandTheme(b)).find((x) => x.mode === mode)?.roles ?? {}) as Record<string, FillRole | undefined>; } catch { /* the option reads plain Auto */ }
  autoFloor = { theme, mode, roles };
  return roles;
};
/** The contrast floor: a neutral step, or `''` for Auto. */
export const setSurfaceFloor = (mode: string, v: string): void => {
  setPath(brandState, `surfaces.${mode}.floorStep`, v === '' ? undefined : Number(v));
};
/** The steps a contrast floor can name (owner decision Q57 A, #2227): only a neutral step one of `mode`'s page
 *  grounds (`background.primary`, `.secondary`, `.tertiary`) sits on, in ramp order. The engine refuses any other
 *  step, so the picker offers none. White and black are fixed primitives, not steps, and are never offered. */
export const floorGroundSteps = (mode: string): Array<{ key: string; hex: string }> => {
  const nPal = inMode('neutral', mode);
  const roles = rolesIn(mode);
  const on = new Set([SURFACE_TOKENS.base, SURFACE_TOKENS.secondary, SURFACE_TOKENS.tertiary]
    .map((t) => stepOfPath(roles[t]?.path)).filter((s) => s?.palette === nPal).map((s) => s!.step));
  const pal = theme.palettes.find((p) => p.palette === nPal);
  return (pal?.steps ?? []).filter((s) => on.has(s.key)).map((s) => ({ key: s.key, hex: s.hex }));
};
/** The contrast floor's groups (#3366, owner decision Q3366.4 A; labels are the DRAFT copy as rendered, Q3366.6 A):
 *  each names a family of the roles the engine measures against the floor, by the role's name. A role matches the
 *  first group whose rule takes it. */
export const FLOOR_GROUPS: ReadonlyArray<{ id: string; label: string; takes: (role: string) => boolean }> = [
  { id: 'links', label: 'Links', takes: (r) => /^(text|icon)\.link\./.test(r) },
  { id: 'status', label: 'Brand and status text, icons', takes: (r) => /^(text|icon)\.(brand|success|warning|danger|info)$/.test(r) },
  { id: 'secondary', label: 'Secondary text, placeholder', takes: (r) => /^(?:(?:text|icon)\.secondary|icon\.tertiary)$/.test(r) || r === 'field.placeholder' },
  { id: 'disabled', label: 'Disabled text, icon and border', takes: (r) => /^disabled\.(text|icon|border)$/.test(r) },
  { id: 'bold', label: 'Bold fills', takes: (r) => /^foreground\./.test(r) },
  { id: 'buttons', label: 'Button fills', takes: (r) => /^interactive\.[^.]+\.fill\./.test(r) },
];
export type FloorGroup = { id: string; label: string; roles: string[]; sample: string };
/** What the contrast floor governs in a mode's resolved roles (#3366, Q3366.4 A): every role whose `against` is the
 *  floor, read at draw time, so the count and the groups move with the engine. The floor is the one the engine
 *  measures `foreground.brand` on, the page's existing reading of it (`floorAutoLabel`). `groups` keeps
 *  `FLOOR_GROUPS`' order and leaves out an empty one; `other` holds a governed role no group takes, so the total
 *  never hides one. `test-fills-input.ts` §12 holds this against a literal role list. */
export const floorGroups = (roles: Record<string, FillRole | undefined>): { floor: string | null; total: number; groups: FloorGroup[]; other: string[] } => {
  const floor = roles['foreground.brand']?.against ?? null;
  if (!floor) return { floor, total: 0, groups: [], other: [] };
  const governed = Object.keys(roles).filter((k) => roles[k]?.against === floor);
  const by = new Map<string, string[]>(FLOOR_GROUPS.map((g) => [g.id, []]));
  const other: string[] = [];
  for (const r of governed) {
    const g = FLOOR_GROUPS.find((x) => x.takes(r));
    if (g) by.get(g.id)!.push(r); else other.push(r);
  }
  const groups = FLOOR_GROUPS.filter((g) => by.get(g.id)!.length).map((g) => ({ id: g.id, label: g.label, roles: by.get(g.id)!, sample: by.get(g.id)![0] }));
  return { floor, total: governed.length, groups, other };
};
/** True when a mode's roles hold a subtle ink (`text|icon.<status>-subtle`): opt-in roles the engine measures on the
 *  page, never on the floor, so the contrast floor's "not checked" line names them only when they exist (#5185). */
export const hasSubtleInks = (roles: Readonly<Record<string, unknown>>): boolean => Object.keys(roles).some((k) => /^(text|icon)\.[^.]+-subtle$/.test(k));
/** The palettes the inverse band can draw from (#898): neutral first, then every declared non-status
 *  palette. Status, alpha and the white and black keywords are excluded. */
export const bandPalettes = (): string[] => {
  const nPal = inMode('neutral');
  return [nPal, ...theme.palettes
    .filter((p) => p.palette !== nPal && !(STATUS_ROLES as readonly string[]).includes(p.role)
      && !/alpha/.test(p.palette) && p.palette !== 'white' && p.palette !== 'black')
    .map((p) => p.palette)];
};
/** The band as the input holds it: its palette and step, or the neutral default. */
export const bandOf = (mode: string): { palette: string; step: string | undefined } => {
  const nPal = inMode('neutral', mode);
  const cur = brandState.surfaces?.[mode]?.inverseBase;
  return {
    palette: cur != null && typeof cur === 'object' ? cur.palette : nPal,
    step: cur == null ? undefined : String(typeof cur === 'object' ? cur.step : cur),
  };
};
/** `surfaces.<mode>.inverseBase`, never an `overrides` entry (#956): the band is a ground, read during
 *  derivation, so every role measured against it re-derives. */
const writeBand = (mode: string, v: number | { palette: string; step: number } | undefined): void => {
  setPath(brandState, `surfaces.${mode}.inverseBase`, v);
};
/** The band's palette. Neutral clears to the generated default; another palette seeds at its DARKEST step. */
export const setBandPalette = (mode: string, pal: string): void => {
  if (pal === inMode('neutral', mode)) return writeBand(mode, undefined);
  const st = stepsOf(pal);
  writeBand(mode, st.length ? { palette: pal, step: Number(st[st.length - 1]) } : undefined);
};
/** The band's step in its current palette; `undefined` is Auto. A neutral step writes a bare number (the
 *  historical form), another palette `{ palette, step }`. */
export const setBandStep = (mode: string, step: string | undefined): void => {
  const { palette } = bandOf(mode);
  writeBand(mode, step == null ? undefined : palette === inMode('neutral', mode) ? Number(step) : { palette, step: Number(step) });
};

// ── the background tiers (#1972, the engine's #1987) ─────────────────────────────────────────────────

/** Clear `surfaces.<mode>.<field>`: the key deleted, and an emptied mode and an emptied `surfaces` pruned, so
 *  Auto leaves a brand byte-identical to one never edited (the tier is then the ladder's own step again). */
const clearSurface = (mode: string, field: string): void => {
  const sf = brandState.surfaces as Record<string, Record<string, unknown> | undefined> | undefined;
  const forMode = sf?.[mode];
  if (!sf || !forMode) return;
  delete forMode[field];
  if (!Object.keys(forMode).length) delete sf[mode];
  if (!Object.keys(sf).length) delete (brandState as { surfaces?: unknown }).surfaces;
};
/** A page tier (`secondary`, `tertiary`): a picker key (`'white'`, `'black'`, a step's key), written as
 *  the Page writes its key (`setSurfaceBase`); `undefined` is Auto and clears the input. */
export const setSurfaceTier = (mode: string, tier: PageTier, v: string | undefined, palette?: string): void => {
  if (v === undefined) clearSurface(mode, tier);
  else setPath(brandState, `surfaces.${mode}.${tier}`, surfaceValue(mode, v, palette));
  resetStrandedFloor(mode);
};
/** An inverse tier (`inverseSecondary`, `inverseTertiary`): a step on `palette`, written as the Inverse fill's
 *  step is (`setBandStep`): a neutral step a bare number, another palette `{ palette, step }`; `undefined` is
 *  Auto and clears the input. */
export const setInverseTier = (mode: string, tier: InverseTier, palette: string, step: string | undefined): void => {
  if (step === undefined) return clearSurface(mode, tier);
  setPath(brandState, `surfaces.${mode}.${tier}`, palette === inMode('neutral', mode) ? Number(step) : { palette, step: Number(step) });
};
/** A tier as the input holds it, as a picker reads it: its palette and step key, or null when unset (Auto).
 *  `'white'` and `'black'` read as themselves on the neutral palette. */
export const tierOf = (mode: string, tier: PageTier | InverseTier): { palette: string; step: string } | null => surfaceAt(mode, tier);
const surfaceAt = (mode: string, field: 'base' | PageTier | InverseTier): { palette: string; step: string } | null => {
  const cur = brandState.surfaces?.[mode]?.[field];
  if (cur == null) return null;
  const palette = typeof cur === 'object' ? cur.palette : inMode('neutral', mode);
  if (cur === 'white' || cur === 'black') return { palette, step: cur };
  const num = typeof cur === 'object' ? cur.step : cur;
  return { palette, step: stepsOf(palette).find((k) => Number(k) === Number(num)) ?? String(num) };
};

// ── role overrides (legacy `setFillOverride`) ────────────────────────────────────────────────────────

/** Point `role` at `palette` `step` in `mode`, or revert it to the generated baseline (`undefined`), pruning
 *  an emptied mode and an emptied override map so a cleared brand is byte-identical to one never edited. */
export const setRoleOverride = (mode: string, role: string, palette: string, step: string | undefined): void => {
  const ov = brandState.overrides ?? (brandState.overrides = {});
  const forMode = ov[mode] ?? (ov[mode] = {});
  if (step === undefined) {
    delete forMode[role];
    if (!Object.keys(forMode).length) delete ov[mode];
    if (!Object.keys(ov).length) brandState.overrides = undefined;
  } else forMode[role] = { palette, step };
};
/** The step `role` is overridden to in `mode`, or undefined. */
export const overrideOf = (mode: string, role: string): string | undefined => {
  const s = brandState.overrides?.[mode]?.[role]?.step;
  return typeof s === 'string' ? s : undefined;
};

/** The rings the last edit put back on Automatic, and the line each says until the next edit (#1966). Held as the floor's is. */
let ringResets: Array<{ mode: string; role: string; brand: object; text: string }> = [];
export const ringResetNotice = (mode: string, role: string): string | null =>
  ringResets.find((r) => r.mode === mode && r.role === role && r.brand === brandState)?.text ?? null;
export const clearRingResets = (): void => { ringResets = []; };
/** A background moved (#1966): where a ring the brand picked no longer clears its floor, the engine would refuse the whole
 *  edit, so the ring goes back to Automatic and says so, as a floor off its grounds does (Q69 A). The engine's refusal names
 *  the ring, one at a time. A brand with no ring of its own is never resolved here. */
export const resetStrandedRings = (): void => {
  for (;;) {
    if (!Object.values(brandState.overrides ?? {}).some((o) => o && ('border.focus' in o || 'inverse.border.focus' in o))) return;
    let why = '';
    try { resolveAllModes(brandTheme(brandState)); } catch (e) { why = (e as Error).message; }
    const [, mode, role] = /^overrides\.([^.]+)\.((?:inverse\.)?border\.focus): \S+ is [\d.]+:1 on /.exec(why) ?? [];
    const held = mode && role ? brandState.overrides?.[mode]?.[role] : undefined;
    if (!mode || !role || !held) return;
    setRoleOverride(mode, role, '', undefined);
    ringResets.push({ mode, role, brand: brandState, text: ringResetText(modeLabel(mode), held.palette, String(held.step)) });
  }
};

/** One overridable row: the role, its label, and the palette key its steps come from (`roleToPalette`).
 *  `transparent` marks a fill that is transparent until it is overridden (#1341): its swatch draws on the
 *  checkerboard (#5479), and a step is judged by the value `ink` on it at `floor`, because the engine measures
 *  the fill against itself (no ratio of its own). `sub` starts a group inside the section (the preview's own
 *  sub-heading, "Inverse"), drawn before the first row that carries it. `follows` marks an icon row: the text
 *  role it follows while icons match text (Q50). */
export type FillRow = {
  readonly role: string; readonly label: string; readonly paletteKey: string;
  readonly transparent?: { readonly ink: string; readonly floor: number };
  readonly sub?: string;
  readonly follows?: string;
  /** A focus ring (#1966): it picks from any of `ringPalettes`, and a step under its floor can't be chosen. */
  readonly ring?: RingRole;
  /** Words settings search finds the row by, never drawn. */
  readonly alsoSays?: string;
};
/** The five semantic families, in the engine's order (`SEMANTICS` in `modes.ts`, which the emitted text, icon and border
 *  groups follow): the order every row list here and every preview card list reads (#2833). */
const SEM = [['brand', 'Brand'], ['success', 'Success'], ['warning', 'Warning'], ['danger', 'Danger'], ['info', 'Info']] as const;
/** The three neutral tiers. */
const TIERS = [['primary', 'Primary'], ['secondary', 'Secondary'], ['tertiary', 'Tertiary']] as const;
/** The text tiers: no third one (#6693, owner Q-VB4 C). */
const TEXT_TIERS = TIERS.slice(0, 2);
/** The "Inverse" group's sub-heading: the preview sections' own word for the same roles (Q23). */
export const INVERSE_SUB = 'Inverse';
/** Mark the first row of a group with its sub-heading. */
const grouped = (sub: string, rows: FillRow[]): FillRow[] => rows.map((r, i) => (i === 0 ? { ...r, sub } : r));
/** The Foreground section (owner decision Q44): the neutral ladder of surfaces placed on the page, labeled
 *  Primary, Secondary and Tertiary, then its inverse ladder, as the preview's Foreground section draws them. */
export const FOREGROUND_ROWS: readonly FillRow[] = [
  ...TIERS.map(([k, l]) => ({ role: `foreground.${k}`, label: l, paletteKey: 'neutral' })),
  ...grouped(INVERSE_SUB, TIERS.map(([k, l]) => ({ role: `inverse.foreground.${k}`, label: l, paletteKey: 'neutral' }))),
];
/** The fills (Foreground fills): concept v6's five bold fills, in the engine's status order; their subtle tints
 *  and the on-color inks that sit on the bold fills (Q49: the preview's Foreground section pairs each fill with
 *  its on-surface text); then the inverse band's bold and subtle fills. The neutral tiers moved to the
 *  Foreground section (Q44). Every role keeps a normal row (owner decision Q20; the Roles matrix is not built,
 *  Q31). The on-color inks resolve to white, black or a light neutral step, so they pick neutral steps. */
export const FILL_ROWS: readonly FillRow[] = [
  ...SEM.map(([k, l]) => ({ role: `foreground.${k}`, label: l, paletteKey: k })),
  ...SEM.map(([k, l]) => ({ role: `foreground.${k}-subtle`, label: `${l}, subtle`, paletteKey: k })),
  ...SEM.map(([k, l]) => ({ role: `text.on-${k}`, label: `Text on ${l.toLowerCase()}`, paletteKey: 'neutral' })),
  ...grouped(INVERSE_SUB, [
    ...SEM.map(([k, l]) => ({ role: `inverse.foreground.${k}`, label: l, paletteKey: k })),
    ...SEM.map(([k, l]) => ({ role: `inverse.foreground.${k}-subtle`, label: `${l}, subtle`, paletteKey: k })),
  ]),
];
/** The ink rows under `prefix` (`text`, `inverse.text`): the neutral ladder, the semantic inks, then their subtle
 *  forms, each keyed to its own palette, with the labels the legacy page's Text section used, except that the
 *  subtle forms say "subtle", the token's own word, where the legacy page said "muted" (owner decision Q57). */
const inkRows = (prefix: string): FillRow[] => [
  ...TEXT_TIERS.map(([k, l]) => ({ role: `${prefix}.${k}`, label: `${l} text`, paletteKey: 'neutral' })),
  // `alsoSays`: the label each had before ("ink"), so settings search still finds it.
  ...SEM.map(([k, l]) => ({ role: `${prefix}.${k}`, label: `${l} text`, paletteKey: k, alsoSays: `${l} ink` })),
  ...SEM.map(([k, l]) => ({ role: `${prefix}.${k}-subtle`, label: `${l} text, subtle`, paletteKey: k, alsoSays: `${l} ink, subtle` })),
];
/** The text rows the legacy page's Text section carried, then the inverse band's inks under "Inverse" (Q49).
 *  The link ink is not here: links are edited on Color › Interactive only (owner decision Q28, #1961). */
export const TEXT_ROWS: readonly FillRow[] = [...inkRows('text'), ...grouped(INVERSE_SUB, inkRows('inverse.text'))];
/** The Border section (Q49): the neutral separators, the semantic borders and the focus ring (#1966), page then inverse. */
const borderRows = (prefix: 'border' | 'inverse.border'): FillRow[] => [
  ...TIERS.map(([k, l]) => ({ role: `${prefix}.${k}`, label: l, paletteKey: 'neutral' })),
  ...SEM.map(([k, l]) => ({ role: `${prefix}.${k}`, label: l, paletteKey: k })),
  { role: `${prefix}.focus`, label: 'Focus', paletteKey: 'action', ring: `${prefix}.focus` },
];
export const BORDER_ROWS: readonly FillRow[] = [...borderRows('border'), ...grouped(INVERSE_SUB, borderRows('inverse.border'))];
/** The Icon section (Q50): a row per icon role, page then inverse, in the text rows' order with the on-color
 *  icons last, each naming the text role it follows: `text` swapped for `icon`, the engine's twin rule
 *  (`withIconTwins` in `modes.ts`). `icon.tertiary` follows none, since text has no third tier (#6693), so its row always
 *  edits. */
const iconRows = (prefix: string, textPrefix: string, on: boolean): FillRow[] => [
  ...TIERS.map(([k, l]) => ({ role: `${prefix}.${k}`, label: l, paletteKey: 'neutral', ...(TEXT_TIERS.some(([t]) => t === k) ? { follows: `${textPrefix}.${k}` } : {}) })),
  ...SEM.map(([k, l]) => ({ role: `${prefix}.${k}`, label: l, paletteKey: k, follows: `${textPrefix}.${k}` })),
  ...SEM.map(([k, l]) => ({ role: `${prefix}.${k}-subtle`, label: `${l}, subtle`, paletteKey: k, follows: `${textPrefix}.${k}-subtle` })),
  ...(on ? SEM.map(([k, l]) => ({ role: `${prefix}.on-${k}`, label: `On ${l.toLowerCase()}`, paletteKey: 'neutral', follows: `${textPrefix}.on-${k}` })) : []),
];
export const ICON_ROWS: readonly FillRow[] = [...iconRows('icon', 'text', true), ...grouped(INVERSE_SUB, iconRows('inverse.icon', 'inverse.text', false))];
/** True while icons match text (`iconContrast: 'text'`, the lever's default): the engine then carries a text
 *  override to its icon twin (#1968), so the icon rows are locked to their text rows (Q50). */
export const iconsPaired = (): boolean => theme.iconContrast === 'text';
/** "Unpair icons from text" (Q50): the lever's other value, written as the lever's own control writes it
 *  (`setLever` in `interactive-input.ts`, `setPath(brandState, key, v)`). */
export const unpairIcons = (): void => { setPath(brandState, 'iconContrast', '3:1'); };
/** True for an icon role that pairing gives back to its text, page or inverse. Not `icon.tertiary`, which has no text to
 *  follow (#6693): re-pairing leaves a color picked for it alone. */
const isPairedIconRole = (role: string): boolean => (role.startsWith('icon.') || role.startsWith('inverse.icon.')) && !role.endsWith('icon.tertiary');
/** How many icon overrides with a text color to follow the brand carries, every mode counted (Q52): what re-pairing would remove. */
export const iconOverrideCount = (): number =>
  Object.values(brandState.overrides ?? {}).reduce((n, forMode) => n + Object.keys(forMode ?? {}).filter(isPairedIconRole).length, 0);
/** Re-pair icons with text (owner decision Q52): `iconContrast` back to `'text'`, written as the lever's own control
 *  writes it, and every icon override that has a text color to follow cleared, page and inverse, in every mode, pruning an emptied mode and an
 *  emptied map as `setRoleOverride` does. Every other override stays. EVERY control that sets `iconContrast` to
 *  `'text'` calls this, not `setLever`: Color › Interactive's icon contrast lever (#1974) and Surfaces & fills' Pair button (Q61).
 *  The caller asks first when `iconOverrideCount()` is above zero, in `PAIR_ICONS_CONFIRM`'s words. */
export const pairIcons = (): void => {
  setPath(brandState, 'iconContrast', 'text');
  const ov = brandState.overrides;
  if (!ov) return;
  for (const [mode, forMode] of Object.entries(ov)) {
    if (!forMode) continue;
    for (const role of Object.keys(forMode)) if (isPairedIconRole(role)) delete forMode[role];
    if (!Object.keys(forMode).length) delete ov[mode];
  }
  if (!Object.keys(ov).length) brandState.overrides = undefined;
};
/** The re-pair confirm's words (owner decisions Q52 and Q60, APPROVED 2026-10-02, verbatim), `n` the override
 *  count: the singular for one (Q60), the plural otherwise. One place, so each control that re-pairs asks in the
 *  same words. */
export const PAIR_ICONS_CONFIRM = {
  title: 'Pair icons with text?',
  body: (n: number): string => n === 1
    ? 'This removes 1 custom icon color. Icons will follow their text color again.'
    : `This removes ${n} custom icon colors. Icons will follow their text color again.`,
  /** #4193 E (DRAFT): the verb names the outcome (voice standard §5, Destructive). */
  action: (n: number): string => `Remove ${n} icon color${n === 1 ? '' : 's'}`,
} as const;
/** The text role an icon row is locked to in `mode`, or null when the row is editable. Locked only while icons are
 *  paired, and then unless the icon carries its own override in that mode: the engine applies an explicit icon
 *  override over the carried text one (#1968), so that row shows the override it has, with Return to Auto, rather
 *  than claim a "Follows" the engine is not doing. Unpaired, every icon row edits (#2588, owner decision Q271.1 A):
 *  the icons that the engine carries from their text under either lever value (#1982, #2024) took a lock here
 *  until #2588, and an explicit icon override on each still wins over that carry (`withIconTwins` in `modes.ts`,
 *  held by `test-fills-input.ts` §6b for every row). */
export const lockedTo = (mode: string, row: FillRow): string | null =>
  row.follows && iconsPaired() && overrideOf(mode, row.role) === undefined ? row.follows : null;
/** The Fields rows (owner decision Q29, #1962): every `field.*` role the engine emits, on the page and on the
 *  inverse band. The engine derives all eight from the neutral ramp (`modes.ts`: the borders and the
 *  placeholder walk it, the fills default to `core.palette.transparent`), so each row picks neutral steps.
 *  `field.fill` was a Foreground fills row until Q29 (#1341: transparent by default; a step is judged by the
 *  value ink on it, `text.primary` at 4.5:1). Its inverse twin is judged the same way on the band. */
export const FIELD_ROWS: readonly FillRow[] = [
  { role: 'field.fill', label: 'Field fill', paletteKey: 'neutral', transparent: { ink: 'text.primary', floor: 4.5 } },
  { role: 'field.border.rest', label: 'Field border', paletteKey: 'neutral' },
  { role: 'field.border.hover', label: 'Field border, hover', paletteKey: 'neutral' },
  { role: 'field.placeholder', label: 'Placeholder', paletteKey: 'neutral' },
  { role: 'inverse.field.fill', label: 'Field fill, inverse', paletteKey: 'neutral', transparent: { ink: 'inverse.text.primary', floor: 4.5 } },
  { role: 'inverse.field.border.rest', label: 'Field border, inverse', paletteKey: 'neutral' },
  { role: 'inverse.field.border.hover', label: 'Field border, inverse hover', paletteKey: 'neutral' },
  { role: 'inverse.field.placeholder', label: 'Placeholder, inverse', paletteKey: 'neutral' },
];
/** The palette a row's steps come from: `roleToPalette[paletteKey]`, or the key itself (neutral). */
export const paletteOf = (row: FillRow): string => inMode((theme.roleToPalette as Record<string, string>)[row.paletteKey] ?? row.paletteKey);
/** Write a row: the role on its own, from the row's palette. */
export const setRowOverride = (mode: string, row: FillRow, step: string | undefined): void => {
  setRoleOverride(mode, row.role, paletteOf(row), step);
};

// ── gradients (legacy gradient editor) ───────────────────────────────────────────────────────────────

/** What `true` materializes to on the first edit: the engine's default brand gradient, written out. */
export const DEFAULT_GRADIENT = (): GradientInput => ({
  name: 'brand', kind: 'linear', angle: 135, interpolation: 'oklch',
  stops: [{ palette: 'primary', step: 600, position: 0 }, { palette: 'primary', step: 350, position: 1 }],
});
/** The editable gradient array: `true` materialized to the default, `false` or absent read as empty. An
 *  explicit array is returned as itself, so an edit through it edits the brand in place, as before. */
export const readGradients = (): GradientInput[] => {
  const g = brandState.gradients;
  if (Array.isArray(g)) return g;
  if (g === true) return [DEFAULT_GRADIENT()];
  return [];
};
/** Write the array back; an empty array collapses to `false` (off). */
export const writeGradients = (arr: GradientInput[]): void => {
  if (!arr.length) keepGradients([]);   // removed one by one, so there is nothing for the switch to bring back
  brandState.gradients = arr.length ? arr : false;
};
/** The brand's own gradients, which turning the switch off takes out: an explicit list, not the engine's default (`true`). */
export const ownGradients = (): readonly GradientInput[] => (Array.isArray(brandState.gradients) ? brandState.gradients : []);
/** The on/off switch. Off takes the gradients out of the brand and keeps the brand's own aside. On puts those back, or
 *  ships the engine's default gradient (`true`) when there are none. A stop's color may have moved meanwhile: it goes by
 *  the name it has now (`keptNow`), or falls to primary when it is gone, as removing a color does to a
 *  gradient in the brand. */
export const setGradientsOn = (on: boolean): void => {
  if (!on) {
    keepGradients(ownGradients());
    brandState.gradients = false;
    return;
  }
  brandState.gradients = keptNow() ?? true;
};
/** A gradient in one line, for the confirm that lists what the switch takes out. */
export const gradientLine = (g: GradientInput): string =>
  `${g.name} · ${g.kind ?? 'linear'}, ${g.stops.map((s) => `${s.palette} ${s.step}`).join(' → ')}`;
/** Change gradient `gi` through `fn`, then write the array back. */
export const editGradient = (gi: number, fn: (g: GradientInput) => void): void => {
  const arr = readGradients();
  fn(arr[gi]);
  writeGradients(arr);
};
/** Add a linear gradient with the next free `gradient-<n>` name (a name is a token-path segment). */
export const addGradient = (): void => {
  const arr = readGradients();
  const used = new Set(arr.map((x) => x.name));
  let n = arr.length + 1, name = `gradient-${n}`;
  while (used.has(name)) name = `gradient-${++n}`;
  arr.push({ ...DEFAULT_GRADIENT(), name });
  writeGradients(arr);
};
export const removeGradient = (gi: number): void => { const arr = readGradients(); arr.splice(gi, 1); writeGradients(arr); };
/** Rename: slugified, kept unique against the others. Returns false (nothing written) when it slugs to
 *  nothing, so the field puts the old name back. */
export const renameGradient = (gi: number, raw: string): boolean => {
  let v = raw.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (!v) return false;
  const all = readGradients();
  const used = new Set(all.filter((_, i) => i !== gi).map((x) => x.name));
  while (used.has(v)) v = `${v}-2`;
  const arr = readGradients(); arr[gi] = { ...arr[gi], name: v }; writeGradients(arr);
  return true;
};
export const clampUnit = (n: number): number => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0));
/** A stop's palette: its step re-homed to the same step in the new palette, else 500, else the middle. */
export const setStopPalette = (gi: number, si: number, pal: string): void => editGradient(gi, (gg) => {
  const steps = theme.palettes.find((p) => p.palette === pal)?.steps ?? [];
  const keep = steps.find((s) => s.num === gg.stops[si].step)?.num ?? steps.find((s) => s.num === 500)?.num ?? steps[Math.floor(steps.length / 2)]?.num ?? gg.stops[si].step;
  gg.stops[si] = { ...gg.stops[si], palette: pal, step: keep };
});
export const setStopStep = (gi: number, si: number, step: number): void => editGradient(gi, (gg) => { gg.stops[si] = { ...gg.stops[si], step }; });
/** A stop's position, from a percent. */
export const setStopPosition = (gi: number, si: number, pct: number): void => editGradient(gi, (gg) => { gg.stops[si] = { ...gg.stops[si], position: clampUnit(pct / 100) }; });
/** Add a stop at the end, copying the last stop's palette and step, at position 1. */
export const addStop = (gi: number): void => editGradient(gi, (gg) => {
  const palNames = theme.palettes.map((p) => p.palette);
  const last = gg.stops[gg.stops.length - 1];
  gg.stops = [...gg.stops, { palette: last?.palette ?? palNames[0], step: last?.step ?? 500, position: 1 }];
});
/** Remove a stop; the editor offers this only while a gradient has more than two. */
export const removeStop = (gi: number, si: number): void => editGradient(gi, (gg) => { gg.stops = gg.stops.filter((_, i) => i !== si); });
/** A radial gradient's center, one axis, from a percent. */
export const setCenter = (gi: number, idx: 0 | 1, pct: number): void => editGradient(gi, (gg) => {
  const c: [number, number] = [...(gg.center ?? [0.5, 0.5])] as [number, number];
  c[idx] = clampUnit(pct / 100);
  gg.center = c;
});
/** A stop's ramp hex, for the levers' swatches (unresolved: `#888888`, as before). */
export const gradStopHex = (palette: string, step: number): string =>
  theme.palettes.find((p) => p.palette === palette)?.steps.find((s) => s.num === step)?.hex ?? '#888888';
