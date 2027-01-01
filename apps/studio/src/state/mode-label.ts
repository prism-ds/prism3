/**
 * A mode's name as the Studio shows it. It lives in `state/` rather than the preview header (`shell/preview.ts`, which
 * re-exports it) so a non-DOM module can name a mode the way the mode control does: the removal confirm in
 * `name-refs.ts` says "In Brand B, …", not the slug (#1729, owner decision 2026-11-19).
 */

/** Short mode names, as the legacy mode strip and concept v6 show them. A custom mode shows its own name, read as
 *  words (`customModeLabel`). */
const MODE_LABEL: Record<string, string> = { light: 'Light', dark: 'Dark', 'hc-light': 'HC light', 'hc-dark': 'HC dark', wireframe: 'Wireframe' };
/** A custom mode's slug as the menu shows it (#1729): each hyphen a space, each word capitalized, so the default
 *  theme's `brand-b` reads "Brand B", the name its issue gives it. An added brand's high contrast keeps the built-in
 *  modes' "HC" (`brand-b-hc-light` reads "Brand B HC Light"). The slug stays the mode's name everywhere else. */
export const customModeLabel = (m: string): string => m.split('-').filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ').replace(/ Hc (?=(Light|Dark)$)/, ' HC ') || m;
export const modeLabel = (m: string): string => MODE_LABEL[m] ?? customModeLabel(m);
/** A name as it goes inside a sentence: without the invisible characters that reorder text (a right-to-left override), so
 *  it can't reorder the words around it. Alone, in its field or its menu row, a name is shown as typed. */
export const inSentence = (name: string): string => name.replace(/\p{Bidi_Control}/gu, '');
/** Whether two brand names read as one on screen: capitals, spacing, invisible characters and the way a letter is encoded
 *  (NFKC) aside. */
export const sameName = (a: string, b: string): boolean => folded(a) === folded(b);
const folded = (n: string): string => n.normalize('NFKC').replace(/\p{Default_Ignorable_Code_Point}/gu, '').replace(/\s+/g, ' ').trim().toLowerCase();
/** An added brand's name on screen (Q-AM2 A, Q-AM3 A): as it was typed (`customModes[].brandName`) where no other brand of
 *  the file shows that name, else its slug read as words. `main` is the file's own brand's name, which it always keeps.
 *  Of two added brands typed alike, the first in the file keeps the name. A name another brand's slug reads as is that
 *  brand's, as words or as Figma writes it. Where the words are the main brand's name too, it shows its short name as Figma
 *  writes it, such as `northwind` (Q-AM4 A). Read on every draw and never stored, so a file that holds two opens as it
 *  is. Each mode of `customModes` carries its `brand`, as a resolved theme's do. */
export const brandLabel = (slug: string, customModes: readonly { brand?: string; brandName?: string }[] | undefined, main: string): string => {
  const slugs = [...new Set((customModes ?? []).flatMap((c) => c.brand ?? []))], shown = [main];
  // The words, unless the main brand is shown by them: then the short name as Figma writes it (Q-AM4 A).
  const plain = sameName(customModeLabel(slug), main) ? slug : customModeLabel(slug);
  for (const s of slugs) {
    const typed = customModes!.find((c) => c.brand === s && c.brandName)?.brandName;
    const free = typed !== undefined && !shown.some((n) => sameName(n, typed)) && !slugs.some((t) => t !== s && (sameName(customModeLabel(t), typed) || sameName(t, typed)));
    if (s === slug) return free ? typed : plain;
    if (free) shown.push(typed);
  }
  return plain;
};

/** A mode that can't be edited, said one way wherever it is said (#5484 step 6). DRAFT, round one's words. `m` and `from` are labels. */
export const MODE_NOTE = {
  derived: (m: string, from: string): string => `${m} is made from ${from}. Switch to ${from} to edit.`,
  go: (from: string): string => `Switch to ${from}`,
  /** A setting with one value for every mode, looked at in another than Light. */
  same: (what: string, many = true): string => `${what} ${many ? 'are' : 'is'} the same in every mode. Switch to Light to edit ${many ? 'them' : 'it'}.`,
} as const;

/** One brand's modes in the mode select (#5368): the brand's name as the heading, and each mode's label under it. */
export type ModeGroup = { readonly brand: string; readonly modes: readonly { readonly mode: string; readonly label: string }[] };
/** The mode select's options grouped by brand (#5368, owner decision 2026-12-14: the multi-brand stop-gap), or `null`
 *  for a one-brand file, which shows no heading. No new words: the file's own brand is headed by its own name
 *  (`fileBrand`, as the brand switcher shows it), and an added brand (`customModes[].brand`, #4472) by its slug read as
 *  words, as `customModeLabel` reads a mode's. Every mode keeps its own label under the heading ("Brand B
 *  Light", owner decision A, 2026-12-14): a closed select shows only the chosen option's text, so the label has to name
 *  the brand. A custom mode with no brand stays with the file's own modes. Groups in the order their first mode appears; modes in the order given. */
export const modeGroups = (modes: readonly string[], customModes: readonly { name: string; base: string; brand?: string; brandName?: string }[] | undefined,
  fileBrand: string): ModeGroup[] | null => {
  const owned = new Map((customModes ?? []).filter((c) => c.brand !== undefined).map((c) => [c.name, c] as const));
  if (!modes.some((m) => owned.has(m))) return null;
  const groups = new Map<string, { brand: string; modes: { mode: string; label: string }[] }>();
  for (const m of modes) {
    const c = owned.get(m);
    const key = c ? `+${c.brand}` : '';
    if (!groups.has(key)) groups.set(key, { brand: c ? brandLabel(c.brand!, customModes, fileBrand) : fileBrand, modes: [] });
    groups.get(key)!.modes.push({ mode: m, label: modeLabel(m) });
  }
  return [...groups.values()];
};

/** The four appearances the preview head's segmented control always draws (#5291, owner decision Q5291.1 B2). */
export const APPEARANCES = ['light', 'dark', 'hc-light', 'hc-dark'] as const;
/** The line on a held high-contrast segment: owner-approved as written (Q5291.2 keep, 2026-12-17). */
export const NO_HC_LINE = 'This brand has no high-contrast modes yet';
/** One segment of the appearance control: its label and the mode it chooses, or `null` where the brand has none (held). */
export type AppearanceSegment = { readonly slot: string; readonly label: string; readonly mode: string | null };
/** One brand's appearance segments (#5291). The four appearances always draw, in order; a high-contrast one the brand
 *  lacks has `mode: null` (the control holds it, but only for a brand with no high-contrast mode at all). A mode that fits none of the four (an unbranded custom mode, or one
 *  whose base is none of them) follows as a segment of its own, so no mode is unreachable (Q5291.3b A, DRAFT until the
 *  owner answers). A mode fills the slot of its own name first (the file's `light`), then, for an added brand's mode,
 *  the slot of its `base` (`brand-b-light` is based on `light`), the first mode to claim a slot keeping it. */
export const appearanceSegments = (group: ModeGroup, customModes: readonly { name: string; base: string; brand?: string }[] | undefined): AppearanceSegment[] => {
  // Only an added brand's mode stands in an appearance by its base; an unbranded custom mode keeps its own name and segment.
  const baseOf = new Map((customModes ?? []).filter((c) => c.brand !== undefined).map((c) => [c.name, c.base] as const));
  const taken = new Map<string, string>();
  const claim = (slot: string | undefined, m: string): boolean => {
    if (slot === undefined || !(APPEARANCES as readonly string[]).includes(slot) || taken.has(slot)) return false;
    taken.set(slot, m);
    return true;
  };
  const rest = group.modes.map((x) => x.mode).filter((m) => !claim(m, m));
  const extras = rest.filter((m) => !claim(baseOf.get(m), m));
  return [
    ...APPEARANCES.flatMap((slot): AppearanceSegment[] => {
      const mode = taken.get(slot) ?? null;
      // A slot with no mode is drawn, held, only for a brand with no high-contrast mode at all (the line says so); a brand
      // with one of the two (dark turned off takes HC dark with it) simply has no segment for the other.
      const hcNone = !taken.has('hc-light') && !taken.has('hc-dark');
      return mode === null && !(slot.startsWith('hc-') && hcNone) ? [] : [{ slot, label: modeLabel(slot), mode }];
    }),
    ...extras.map((m): AppearanceSegment => ({ slot: m, label: modeLabel(m), mode: m })),
  ];
};

/** One brand of this file, as the top bar's menu lists it (#5345 step 2): its name, how many modes it holds, the mode its
 *  first appearance previews (`null` only for a brand with no mode a segment can choose), and whether it is the file's own
 *  (main) brand. The slug of an added brand names its palette, which is where the menu reads its swatch from. */
export type FileBrand = { readonly name: string; readonly slug: string | null; readonly modes: number; readonly mode: string | null; readonly members: readonly string[]; readonly main: boolean };
/** The brands in this file, in the order their first mode appears (the main brand first): `modeGroups`' groups, or the
 *  one main brand of a one-brand file. A pick previews `mode`, so the Theme tabs write that brand's values (`modeLevers`,
 *  no new write path). */
export const fileBrands = (modes: readonly string[], customModes: readonly { name: string; base: string; brand?: string }[] | undefined,
  fileBrand: string): FileBrand[] => {
  const groups = modeGroups(modes, customModes, fileBrand) ?? [{ brand: fileBrand, modes: modes.map((m) => ({ mode: m, label: modeLabel(m) })) }];
  const owner = new Map((customModes ?? []).filter((c) => c.brand !== undefined).map((c) => [c.name, c.brand!] as const));
  return groups.map((g) => {
    const slug = owner.get(g.modes[0]?.mode ?? '') ?? null;
    return { name: g.brand, slug, modes: g.modes.length, members: g.modes.map((x) => x.mode), mode: appearanceSegments(g, customModes).find((s) => s.mode)?.mode ?? null, main: slug === null };
  });
};
/** Whether this file holds more than one brand, by the brand menu's own reading (Q5976.4.6 A): a setting every brand
 *  shares says so only then. */
export const holdsBrands = (modes: readonly string[], customModes: Parameters<typeof modeGroups>[1]): boolean => (modeGroups(modes, customModes, '')?.length ?? 1) > 1;
