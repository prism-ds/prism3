/**
 * The Palettes writes (UI redesign S2): every edit Color › Palettes makes to the working brand, and the
 * readings its levers and preview need, held in one module with no DOM.
 *
 * WHY HERE AND NOT IN `main.ts`. These were closures inside the legacy Palettes page (`renderPrimitives`
 * and its rows). The new page must not import `main.ts` (plan §3.10), so the pure part moved out, unchanged
 * in behavior: the rename and remove cascades (docs/24 #53), the anchor reading from the last-good input
 * (M-16), the add handler's materialization on the edit and never on a render (#1033), the rename collision
 * guard, and the status source rules (Auto, a custom hue, or a borrowed palette, which are exclusive).
 *
 * A writer here edits `brandState` and calls nothing. The caller calls `rebuild()`, which re-resolves and
 * tells the `brand` topic, and every surface that reads the brand repaints from its subscription.
 */
import { type BrandInput, brandTheme, isReservedPalette, ACHROMATIC_C, hex, oklchToRgb, hexToRgb, rgbToOklch, storedOklch, autoPlaceStep } from '@prism3/engine';
import { brandState, keptGradients, lastGoodInput, provenance, theme } from './store';
import { commitAtomic, paletteRemovalEffects, removePalette, renamePalette } from './name-refs';
import { resolvedModes } from './verdict';
import { stopNumber } from './named-stop';
import { must } from '../must';

export const STATUS_ROLES = ['success', 'warning', 'danger', 'info'] as const;
export type StatusRole = typeof STATUS_ROLES[number];
type OKLCH = { l: number; c: number; h: number };

export const hexOf = (o: OKLCH): string => hex(oklchToRgb(o));
/** A picked hex, in the stored form: a hue-less pick (a pure gray) is written with hue 0, never the converter's noise
 *  (#2241). */
export const oklchOf = (h: string): OKLCH => storedOklch(rgbToOklch(hexToRgb(h)));
/** A six-digit hex, with or without its `#`, or null. */
export const parseHex = (s: string): string | null => {
  const m = /^#?([0-9a-f]{6})$/i.exec(s.trim());
  return m ? `#${must(m[1], 'the hex group').toLowerCase()}` : null;
};

// ── anchors ─────────────────────────────────────────────────────────────────────────────────────
/** The step a palette's authored color is pinned at, or null when nothing pins it (a derived neutral, an
 *  Auto status ramp). Read from the LAST-GOOD input (M-16): the ramps paint from the last-good theme, so
 *  the anchor must come from the same source, or a failing edit flags the wrong square. */
export const anchorStepFor = (palette: string): number | null => {
  if (palette === 'primary') return autoPlaceStep(lastGoodInput.primary.l);
  if (palette === 'neutral') return lastGoodInput.neutral.anchor ? autoPlaceStep(lastGoodInput.neutral.anchor.l) : null;
  const bc = (lastGoodInput.brandColors ?? []).find((b) => b.name === palette);
  if (bc) return bc.ramp && bc.ramp !== 'pinned-neutral' ? null : autoPlaceStep(bc.oklch.l);
  // A custom-hue status ramp (#157): `roleToPalette` defaults each status role to its own name, so a
  // status ramp that borrows nothing is named for its role.
  const seed = (STATUS_ROLES as readonly string[]).includes(palette) ? lastGoodInput.status?.[palette as StatusRole] : undefined;
  return seed ? autoPlaceStep(seed.l) : null;
};

/** The roles each palette drives, from the resolved theme (`roleToPalette`), in the engine's role order. */
export const rolesByPalette = (): Record<string, string[]> => {
  const out: Record<string, string[]> = {};
  for (const [role, pal] of Object.entries(theme.roleToPalette)) (out[pal] ??= []).push(role);
  return out;
};

// ── primary, brand colors ───────────────────────────────────────────────────────────────────────
export const setPrimary = (h: string): void => { brandState.primary = oklchOf(h); };

/** Brand-color reference integrity (docs/24 #53): when a brand color is renamed, every field that names its palette
 *  follows, or the alias graph dangles. The fields are the rows of one table (`name-refs.ts`, #3697 H3), which the
 *  removal and its confirm read too. */
export const cascadeRename = (prev: string, next: string): void => renamePalette(brandState, prev, next);
/** …and when one is removed, every field that named it falls back (actions to primary, links to their default, a
 *  borrow to Auto, a column away with its keys, a gradient stop to primary, an inverse band or an outline hover pick
 *  to Auto). An override or a glass that names it is held (#3391): see `name-refs.ts`. */
export const cascadeRemove = (removed: string): void => removePalette(brandState, removed);

/** What removing palette `name` also changes, one line each, in the table's order: the confirm lists these before the
 *  removal (owner, 2026-10-01). Read from the working brand, so the list is what Confirm will do. An empty list means
 *  nothing else names the palette. A held reference (an override or a glass drawn from it, #3391) is listed last in
 *  its row: while one is held, the removal is refused (`removeBrandColor` is atomic, #3697 M1). */
export const removalEffects = (name: string): string[] => {
  // #6058: gradients kept aside while the switch is off move too, so the confirm says so.
  const kept = keptGradients.get(provenance)?.now;
  return paletteRemovalEffects(kept && !brandState.gradients ? { ...brandState, gradients: kept } : brandState, name);
};

/** Add a brand color, `accent<n>` at the first free number. Materialized on the EDIT, never on a render
 *  (#1033): a render that created `brandColors: []` made an untouched brand read as edited. */
export const addBrandColor = (): string => {
  const arr = brandState.brandColors ?? (brandState.brandColors = []);
  const names = new Set(arr.map((b) => b.name));
  let n = arr.length + 1, nm = `accent${n}`;
  while (names.has(nm)) nm = `accent${++n}`;
  // #6408: 0.116 is the most chroma sRGB holds at this lightness and hue, so a fresh color carries no warning.
  arr.push({ name: nm, oklch: { l: 0.55, c: 0.116, h: 235 } });
  return nm;
};
/** #6145, DRAFT: why Studio refuses a brand color's name. The engine's own refusals keep its words. */
export const COLOR_NAME_COPY = {
  color: (n: string): string => `The brand already has a color named '${n}'.`,
  reserved: (n: string): string => `'${n}' is a name Prism3 keeps for its own colors.`,
  buttonSet: (n: string): string => `The brand already has a button set named '${n}'.`,
} as const;
/** Rename brand color `i`. Null once renamed; else nothing changes, and it returns why, for the row to show (#6145), or
 *  '' for a name left empty or as it was, which needs no reason. Refused when the name is empty, unchanged, or
 *  another palette's: a collision would merge two ramps in the alias graph. "Another palette" includes every palette
 *  the engine always mints (`isReservedPalette`: primary, neutral, the status palettes, white, black, transparent and
 *  the alpha ramps, #3562). Taken, such a rename made the engine refuse the brand, and the cascade rewrote every
 *  reference to the status palette, so renaming back moved them onto the brand color. Also refused when the palette
 *  has an unnamed interactive column and the name is any column's explicit `name`, on any palette, this one included
 *  (#3545 re-reviews): the unnamed column would take that name, the engine refuses a duplicate column name, and
 *  `cascadeRename` would drop the named column's keys as leftovers. A palette with no unnamed column renames no
 *  column, so nothing collides and nothing is dropped, and that rename is not refused. Every case of this rule is a
 *  row of one table in `test-interactive-input.ts` §11 (`#3545 rule: …`). */
export const renameBrandColor = (i: number, raw: string): string | null => {
  const list = brandState.brandColors ?? [];
  const bc = list[i];
  const next = raw.trim();
  if (!bc || !next || next === bc.name) return '';
  const cols = brandState.interactivePalettes ?? [];
  const ownsUnnamed = cols.some((e) => e.palette === bc.name && e.name === undefined);
  if (isReservedPalette(next)) return COLOR_NAME_COPY.reserved(next);
  if (list.some((b, j) => j !== i && b.name === next)) return COLOR_NAME_COPY.color(next);
  if (ownsUnnamed && cols.some((e) => e.name === next)) return COLOR_NAME_COPY.buttonSet(next);
  const prev = bc.name;
  // Atomic (#3697 M1): a rename the engine refuses changes nothing, and the field puts the old name back.
  const why = commitAtomic((b) => { must(b.brandColors?.[i], `brand color ${i}`).name = next; renamePalette(b, prev, next); });
  if (why !== null) return why;
  // #6058: the gradients kept aside while the switch is off follow the rename, as the brand's own do.
  for (const g of keptGradients.get(provenance)?.now ?? []) for (const s of g.stops) if (s.palette === prev) s.palette = next;
  return null;
};
/** Remove brand color `i` and run the cascade, atomically (#3697 M1): a removal the engine refuses (a role or a glass
 *  still drawn from the color, held by #3391) returns the engine's message and leaves the brand as it was, byte for
 *  byte, so the brand, the last-good input and storage never part. Null when the color is gone. */
export const removeBrandColor = (i: number): string | null => {
  const gone = brandState.brandColors?.[i]?.name;
  if (gone === undefined) return null;
  const why = commitAtomic((b) => { b.brandColors!.splice(i, 1); removePalette(b, gone); });
  // #6183: and in the gradients kept aside, so a later color that takes the name isn't drawn in them.
  if (why === null) for (const g of keptGradients.get(provenance)?.now ?? []) for (const s of g.stops) if (s.palette === gone) s.palette = 'primary';
  return why;
};
export const setBrandColor = (i: number, h: string): void => {
  const bc = brandState.brandColors?.[i];
  if (bc) bc.oklch = oklchOf(h);
};

// ── extra pins: "Add a color" (#5534) ────────────────────────────────────────────────────────
/** The most extra pins a palette takes beside its base color (owner decision, 2026-12-18). The engine refuses a fourth
 *  (`PIN_CAP`, ramp.ts); this is the same number, held by `test-add-a-color.ts` against the engine's own refusal. */
export const PIN_CAP = 3;

/** Whether a brand color takes extra pins: every one but an added brand's own status color (#4472), whose ramp the engine
 *  builds from hue and chroma alone, refusing `pins`. The file's own status colors have no pin list either. */
export const takesPins = (ramp: string | undefined): boolean => !(STATUS_ROLES as readonly string[]).includes(ramp ?? '');

/** Where a palette's extra pins live in `b`: the primary's `primaryPins`, the neutral's `neutral.pins`, a brand color's `pins`. */
const holder = (b: BrandInput, palette: string): [Record<string, unknown> | undefined, string] =>
  palette === 'primary' ? [b as never, 'primaryPins'] : palette === 'neutral' ? [b.neutral, 'pins'] : [b.brandColors?.find((c) => c.name === palette), 'pins'];
const pinsIn = (b: BrandInput, palette: string): OKLCH[] | undefined => { const [o, k] = holder(b, palette); return o?.[k] as OKLCH[] | undefined; };
/** Write them back; an empty list deletes the key, so a brand that takes none back is the brand it was (no `pins: []`). */
const putPins = (b: BrandInput, palette: string, list: OKLCH[]): void => {
  const [o, k] = holder(b, palette);
  if (o) { if (list.length) o[k] = list; else delete o[k]; }
};
/** The working brand's extra pins for `palette`, in the order they were added. */
export const pinsOf = (palette: string): readonly OKLCH[] => pinsIn(brandState, palette) ?? [];
/** The step pin `i` landed on, read from the LAST-GOOD theme (like `anchorStepFor`, M-16): the ramp step whose color is the
 *  pin's own, since the engine pins it verbatim. Null while the engine refuses the pin, or when the pin is not in the ramp. */
export const pinStepFor = (palette: string, i: number): number | null => {
  const pin = pinsIn(lastGoodInput, palette)?.[i], now = pinsOf(palette)[i];
  // A pin the person has changed to one the engine refused is not the one the theme was built with: no step.
  if (!pin || !now || hexOf(pin) !== hexOf(now)) return null;
  const want = hexOf(pin);
  return theme.palettes.find((p) => p.palette === palette)?.steps.find((s) => s.hex === want)?.num ?? null;
};
/** The steps tried, in order, for the color a new pin starts as: the ramp's own color at a step nothing is pinned near, so
 *  adding one changes no value until the person picks. */
const SEED_STEPS = [300, 700, 150, 850, 450, 550, 100, 800];
/** Add an extra pin to `palette`, atomically (#3697 M1): it starts as the ramp's own color at a free step, so the engine takes
 *  it and nothing moves. Refused (false, nothing written) at `PIN_CAP`, or when no step takes one. */
export const addPin = (palette: string): boolean => {
  const have = pinsOf(palette);
  if (have.length >= PIN_CAP) return false;
  const ramp = theme.palettes.find((p) => p.palette === palette)?.steps ?? [];
  for (const num of SEED_STEPS) {
    const seed = ramp.find((s) => s.num === num);
    if (!seed) continue;
    if (commitAtomic((b) => putPins(b, palette, [...(pinsIn(b, palette) ?? []), structuredClone(seed.oklch)])) === null) return true;
  }
  return false;
};
/** Set pin `i` from a picked hex. Like every color edit it is written live: a pin the engine refuses goes back to the color
 *  it had (#6053), and `lastError` says why. */
export const setPin = (palette: string, i: number, h: string): void => {
  const list = [...pinsOf(palette)];
  if (i >= list.length) return;
  list[i] = oklchOf(h);
  putPins(brandState, palette, list);
};
/** Remove pin `i`. Removing one never makes the engine refuse a list it took, so it is a plain write. */
export const removePin = (palette: string, i: number): void => putPins(brandState, palette, pinsOf(palette).filter((_, j) => j !== i));
/** The engine's refusal of `palette`'s pins, in its own words, or null: `lastError` when it names this palette. The engine
 *  throws `ramp: <palette>: <reason> …`; the `ramp:` prefix is the engine's, and is left off here. */
export const pinRefusal = (palette: string, lastError: string | null): string | null =>
  lastError !== null && lastError.startsWith(`ramp: ${palette}: `) ? lastError.slice('ramp: '.length) : null;

// ── neutrals ────────────────────────────────────────────────────────────────────────────────────
/** Follow primary (the hue tracks the primary live) or a custom tint. Leaving Follow snapshots the hue it
 *  was following, so the custom tint starts where Auto left it, with no jump. A gray primary has no hue to snapshot:
 *  Auto showed a gray neutral (chroma 0, owner Q87 A), so the tint starts gray, never at the stored hue 0 (#2241). */
export const setNeutralFollow = (follow: boolean): void => {
  const n = brandState.neutral;
  if (follow) n.auto = true;
  else if (n.auto) {
    if (brandState.primary.c < ACHROMATIC_C) { n.hue = 0; n.chroma = 0; }
    else n.hue = brandState.primary.h;
    delete n.auto;
  }
};
/** The neutral's own hue and chroma as numbers: a brief may write either as a word, `warm` or `subtle` (#5996). */
export const neutralHue = (): number => stopNumber('neutral.hue', brandState.neutral.hue);
export const neutralChroma = (): number => stopNumber('neutral.chroma', brandState.neutral.chroma);
export const setNeutralHue = (v: number): void => { brandState.neutral.hue = v; };
export const setNeutralChroma = (v: number): void => { brandState.neutral.chroma = v; };
/** Pin an exact neutral (on), seeded mid-ramp at the hue in effect, or go back to the derived ramp (off). Following a
 *  gray primary, the neutral in effect is gray (Q87 A), so the pin is seeded gray too (#2241). */
export const setNeutralPinned = (on: boolean): void => {
  const n = brandState.neutral;
  if (!on) { delete n.anchor; return; }
  const gray = !!n.auto && brandState.primary.c < ACHROMATIC_C;
  const hue = gray ? 0 : n.auto ? brandState.primary.h : neutralHue();
  n.anchor = { l: 0.5, c: gray ? 0 : Math.min(neutralChroma(), 0.02), h: hue };
};

/** What the neutral's hue reads when the neutral has no hue (#2241, owner Q88 A): the shadow slider's approved word. */
export const NO_HUE = 'None';
/** The neutral hue lever's readout, `fmt` drawing a real hue in the lever's own words. A gray neutral (chroma below
 *  `ACHROMATIC_C`) has no hue, so it reads None whatever its source (owner Q102 A): Pinned by the pin's chroma, Custom
 *  tint by the neutral's own, Follow primary by the primary's (a gray primary builds a gray neutral, Q87 A). Never the
 *  stored hue 0. */
export const neutralHueReadout = (fmt: (h: number) => string): string => {
  const n = brandState.neutral;
  if (n.anchor) return n.anchor.c < ACHROMATIC_C ? NO_HUE : fmt(n.anchor.h);
  if (n.auto) return brandState.primary.c < ACHROMATIC_C ? NO_HUE : `${Math.round(brandState.primary.h)}° · follows primary`;
  return neutralChroma() < ACHROMATIC_C ? NO_HUE : fmt(neutralHue());
};

/** The Palettes preview's line about the neutral ramp, from its step at index 10. A gray ramp has no hue to name, so it
 *  reads "Gray" (#2241, owner Q96 A), decided by chroma as the engine decides it. */
export const neutralBoardText = (step: OKLCH | undefined, follows: boolean): string =>
  `${step && step.c < ACHROMATIC_C ? 'Gray' : `Hue ${Math.round(step?.h ?? 0)}°`}${follows ? ', following primary' : ''}. Text, borders and surfaces draw from it.`;
export const setNeutralAnchor = (h: string): void => { if (brandState.neutral.anchor) brandState.neutral.anchor = oklchOf(h); };

// ── status colors ───────────────────────────────────────────────────────────────────────────────
export type StatusSource = 'auto' | 'custom' | `use:${string}`;
/** Which source a status role takes: a borrowed palette (`roleColors`), a custom hue (`status`), or Auto. */
export const statusSource = (role: StatusRole): StatusSource => {
  const borrowed = brandState.roleColors?.[role];
  if (borrowed) return `use:${borrowed}`;
  return brandState.status?.[role] ? 'custom' : 'auto';
};
/** The hex a custom hue starts from: the current custom hue, else the color the role resolves to right now,
 *  in light mode: `foreground.<role>` in the engine's resolved output (`resolvedModes(theme)`, the cache
 *  the verdict and the preview already share). Switching to Custom then starts where the role already was,
 *  with no jump, whatever the source was before: Auto (the synthesized or reused status color), a borrowed
 *  palette ("Use accent" gives the accent color the role was drawing), or a per-mode override (the
 *  resolved output already carries it). Owner decision, 2026-10-01, which closes the S2 review's held
 *  item; the legacy page seeded `#808080` for a borrowing role.
 *
 *  WHY THE RESOLVED ROLE AND NOT A RAMP STEP. `foreground.<role>` is the role's own fill, the color the
 *  status draws as. Picking a step from `roleToPalette` and `roleAnchorStep` would re-derive the engine's
 *  answer here, and would miss an override that repoints the role. `#808080` is left only as the answer
 *  when a theme emits no such role, which no brand does. */
export const statusSeedHex = (role: StatusRole): string => {
  const cur = brandState.status?.[role];
  if (cur) return hexOf(cur);
  const light = resolvedModes(theme).find((m) => m.mode === 'light');
  return parseHex(light?.roles[`foreground.${role}`]?.hex ?? '') ?? '#808080';
};
/** Set a status role's source. The three are exclusive, so each clears the other two. */
export const setStatusSource = (role: StatusRole, src: StatusSource): void => {
  const seed = statusSeedHex(role);
  const rc = { ...(brandState.roleColors ?? {}) } as Record<string, string>; delete rc[role];
  const st = { ...(brandState.status ?? {}) } as Record<string, unknown>; delete st[role];
  if (src === 'custom') { const o = oklchOf(seed); st[role] = { l: o.l, c: o.c, h: o.h, chroma: o.c }; }
  else if (src.startsWith('use:')) rc[role] = src.slice('use:'.length);
  brandState.roleColors = (Object.keys(rc).length ? rc : undefined) as BrandInput['roleColors'];
  brandState.status = (Object.keys(st).length ? st : undefined) as BrandInput['status'];
};
/** Seed a custom status ramp from a hex (hue and chroma), clearing any borrow. */
export const setStatusColor = (role: StatusRole, h: string): void => {
  const o = oklchOf(h);
  const rc = { ...(brandState.roleColors ?? {}) } as Record<string, string>; delete rc[role];
  brandState.roleColors = (Object.keys(rc).length ? rc : undefined) as BrandInput['roleColors'];
  brandState.status = { ...(brandState.status ?? {}), [role]: { l: o.l, c: o.c, h: o.h, chroma: o.c } };
};

/** A hue's plain name, as concept v6 names it in the Auto option. */
export const hueName = (h: number): string => {
  const x = ((h % 360) + 360) % 360;
  return x < 15 ? 'red' : x < 45 ? 'red-orange' : x < 70 ? 'orange' : x < 100 ? 'yellow' : x < 165 ? 'green'
    : x < 200 ? 'teal' : x < 255 ? 'blue' : x < 290 ? 'violet' : x < 335 ? 'magenta' : 'red';
};

let autoKey = '';
let autoCache: Record<StatusRole, { h: number; reuse: string | null }> | null = null;
/** What Auto would give each status role: the brand resolved without its status and borrow settings.
 *  Cached on the inputs that decide it, so it costs one resolve per change to them, and only while the
 *  Status colors section is drawn. */
export const autoStatus = (): Record<StatusRole, { h: number; reuse: string | null }> => {
  const key = JSON.stringify([brandState.primary, brandState.brandColors, brandState.neutral]);
  if (autoCache && key === autoKey) return autoCache;
  const inp = structuredClone(brandState);
  delete inp.status; delete inp.roleColors;
  let t = theme;
  try { t = brandTheme(inp); } catch { /* keep the resolved theme's answer */ }
  const out = {} as Record<StatusRole, { h: number; reuse: string | null }>;
  for (const r of STATUS_ROLES) {
    const pal = (t.roleToPalette as Record<string, string>)[r] ?? r;
    const p = t.palettes.find((x) => x.palette === pal);
    out[r] = { h: p?.steps[10]?.oklch.h ?? 0, reuse: pal !== r ? pal : null };
  }
  autoKey = key; autoCache = out;
  return out;
};
