/**
 * A mode's name as the Studio shows it. It lives in `state/` rather than the preview header (`shell/preview.ts`, which
 * re-exports it) so a non-DOM module can name a mode the way the mode control does: the removal confirm in
 * `name-refs.ts` says "In Brand B, …", not the slug (#1729, owner decision 2026-11-19).
 */

/** Short mode names, as the legacy mode strip and concept v6 show them. A custom mode shows its own name, read as
 *  words (`customModeLabel`). */
const MODE_LABEL: Record<string, string> = { light: 'Light', dark: 'Dark', 'hc-light': 'HC light', 'hc-dark': 'HC dark', wireframe: 'Wireframe' };
/** A custom mode's slug as the menu shows it (#1729): each hyphen a space, each word capitalized, so the default
 *  theme's `brand-b` reads "Brand B", the name its issue gives it. The slug stays the mode's name everywhere else. */
export const customModeLabel = (m: string): string => m.split('-').filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') || m;
export const modeLabel = (m: string): string => MODE_LABEL[m] ?? customModeLabel(m);

/** One brand's modes in the mode select (#5368): the brand's name as the heading, and each mode's label under it. */
export type ModeGroup = { readonly brand: string; readonly modes: readonly { readonly mode: string; readonly label: string }[] };
/** The mode select's options grouped by brand (#5368, owner decision 2026-12-14: the multi-brand stop-gap), or `null`
 *  for a one-brand file, which shows no heading. No new words: the file's own brand is headed by its own name
 *  (`fileBrand`, as the brand switcher shows it), and an added brand (`customModes[].brand`, #4472) by its slug read as
 *  words, as `customModeLabel` reads a mode's. Every mode keeps its own label under the heading ("Brand B
 *  Light", owner decision A, 2026-12-14): a closed select shows only the chosen option's text, so the label has to name
 *  the brand. A custom mode with no brand stays with the file's own modes. Groups in the order their first mode appears; modes in the order given. */
export const modeGroups = (modes: readonly string[], customModes: readonly { name: string; base: string; brand?: string }[] | undefined,
  fileBrand: string): ModeGroup[] | null => {
  const owned = new Map((customModes ?? []).filter((c) => c.brand !== undefined).map((c) => [c.name, c] as const));
  if (!modes.some((m) => owned.has(m))) return null;
  const groups = new Map<string, { brand: string; modes: { mode: string; label: string }[] }>();
  for (const m of modes) {
    const c = owned.get(m);
    const key = c ? `+${c.brand}` : '';
    if (!groups.has(key)) groups.set(key, { brand: c ? customModeLabel(c.brand!) : fileBrand, modes: [] });
    groups.get(key)!.modes.push({ mode: m, label: modeLabel(m) });
  }
  return [...groups.values()];
};

/** The four appearances every brand can ship, in the order the appearance control shows them (#5291). */
const SHARED_SLOTS = ['light', 'dark', 'hc-light', 'hc-dark'] as const;
/** Where a brand that lacks an appearance goes when it is picked from that appearance: high contrast to its plain
 *  counterpart (#5291). */
const SLOT_FALLBACK: Readonly<Record<string, string>> = { 'hc-light': 'light', 'hc-dark': 'dark' };

/** One brand in the split mode control (#5291): its key (`''` the file's own brand, `+<slug>` an added one), its name,
 *  and its modes by appearance slot. */
export type SplitBrand = { readonly key: string; readonly label: string; readonly slots: Readonly<Record<string, string>> };
/** The split mode control's model (#5291, owner decision Q5291.1 B2, the multi-brand stop-gap): a brand, then an
 *  appearance. `slots` is every appearance in the order shown; `brandOf` and `slotOf` place each mode. */
export type ModeSplit = {
  readonly brands: readonly SplitBrand[];
  readonly slots: readonly string[];
  readonly brandOf: Readonly<Record<string, string>>;
  readonly slotOf: Readonly<Record<string, string>>;
};

/**
 * THE BRAND AND APPEARANCE SPLIT (#5291, owner decision Q5291.1 B2), or `null` for a one-brand file, which keeps the
 * radios. The brands and their names are `modeGroups`'s. A mode of the file's own brand is its own appearance slot
 * (`light`, `hc-dark`, `wireframe`); an added brand's mode takes its `base` as its slot, so Brand B's `brand-b-light`
 * sits under Light. A second mode of an added brand on a base already taken keeps its own name as its slot. Slots are
 * ordered by first appearance, the file's own brand first.
 */
export const modeSplit = (modes: readonly string[], customModes: readonly { name: string; base: string; brand?: string }[] | undefined,
  fileBrand: string): ModeSplit | null => {
  const groups = modeGroups(modes, customModes, fileBrand);
  if (!groups) return null;
  const owned = new Map((customModes ?? []).filter((c) => c.brand !== undefined).map((c) => [c.name, c] as const));
  const brands: SplitBrand[] = [];
  const slots: string[] = [];
  const brandOf: Record<string, string> = {};
  const slotOf: Record<string, string> = {};
  for (const g of groups) {
    const first = owned.get(g.modes[0]!.mode);
    const key = first ? `+${first.brand}` : '';
    const own: Record<string, string> = {};
    for (const { mode } of g.modes) {
      const c = owned.get(mode);
      const slot = c && !(c.base in own) ? c.base : mode;
      own[slot] = mode;
      brandOf[mode] = key;
      slotOf[mode] = slot;
      if (!slots.includes(slot)) slots.push(slot);
    }
    brands.push({ key, label: g.brand, slots: own });
  }
  return { brands, slots, brandOf, slotOf };
};

/** The segments a brand shows (#5291): each of its own appearances, and each of the four shared ones it lacks, which
 *  the control shows held. Another brand's extra appearance (a wireframe, an unbranded custom mode) is not offered. */
export const brandSegments = (split: ModeSplit, brand: SplitBrand): { slot: string; mode: string | null }[] =>
  split.slots.filter((s) => s in brand.slots || (SHARED_SLOTS as readonly string[]).includes(s)).map((s) => ({ slot: s, mode: brand.slots[s] ?? null }));

/** The mode a brand is shown in when it is picked from `fromSlot` (#5291): the same appearance, else its plain
 *  counterpart (high contrast to light or dark), else the brand's first mode. */
export const modeForBrand = (brand: SplitBrand, fromSlot: string): string =>
  brand.slots[fromSlot] ?? brand.slots[SLOT_FALLBACK[fromSlot] ?? ''] ?? Object.values(brand.slots)[0]!;

/** Whether a brand's held segments include a high-contrast one, which the held line names (#5291, Q5291.2 keep). */
export const lacksHighContrast = (split: ModeSplit, brand: SplitBrand): boolean =>
  brandSegments(split, brand).some((s) => s.mode === null && s.slot.startsWith('hc-'));
