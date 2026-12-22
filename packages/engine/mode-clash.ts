/**
 * Prism3 engine — A SAVED CUSTOM MODE THAT HOLDS A GENERATED HIGH-CONTRAST NAME (Q-HC2, owner decision A, 2026-12-22, on
 * #4472).
 *
 * Since #5779 an added brand's high contrast is generated under `<brand>-hc-light` and `<brand>-hc-dark`, and `brandTheme`
 * refuses a custom mode by either name. A file saved before that may hold one. This moves the custom mode aside, so the
 * file opens: it is the one place the new name is decided, and Studio, the panel and the plugin's main thread all call it.
 *
 * STORED BRANDS ONLY, at load. A design.md, by hand or through the CLI, never passes through here and is still refused.
 *
 * THE NAME: the old one with `-2`, or the first number after it that nothing uses. Taken are every mode in the file, the
 * built-ins, every high-contrast name the file's brands could generate (whether or not high contrast is on), the brands'
 * own names, and any mode a per-mode setting names. It reads the brand and nothing else, so it is the same every time.
 *
 * PURE: the argument is never changed, and it comes back as itself when nothing clashes. Read defensively, because a
 * stored brand is public shared data; a brand malformed some other way is left for `brandTheme` to refuse.
 */
import type { BrandInput } from './theme';
import { ALL_MODES, VALID_MODES } from './theme-types';
import { brandHighContrastModes, brandModeSlug } from './brand-mode';

/** One custom mode moved aside. `brand` is the added brand whose generated high contrast takes the name `from`. */
export type ModeRename = { readonly from: string; readonly to: string; readonly brand: string };

/** Every field of a brand keyed by mode name. */
const BY_MODE = ['overrides', 'modeLevers', 'modeAnchors', 'modePalettes', 'surfaces', 'outlineHoverFill'] as const satisfies readonly (keyof BrandInput)[];

export const renameClashingModes = (input: BrandInput): { input: BrandInput; renamed: ModeRename[] } => {
  const same = { input, renamed: [] };
  const customs = input.customModes;
  if (!Array.isArray(customs) || customs.some((c) => typeof c?.name !== 'string')) return same;
  const names = customs.map((c) => c.name);
  // A name two custom modes share is a duplicate, refused as one: which of them a setting belongs to can't be told.
  const clashes = brandHighContrastModes(customs, Array.isArray(input.modes) ? input.modes : ALL_MODES)
    .filter((g) => names.filter((n) => n === g.name).length === 1);
  if (!clashes.length) return same;

  const maps = BY_MODE.flatMap((k) => { const m = input[k] as unknown; return m && typeof m === 'object' ? [[k, m as Record<string, unknown>] as const] : []; });
  const taken = new Set<string>([
    ...names, ...VALID_MODES, ...brandHighContrastModes(customs, ALL_MODES).map((g) => g.name),
    ...customs.flatMap((c) => c.brand ?? []), ...(/[a-z0-9]/i.test(String(input.id)) ? [brandModeSlug(String(input.id))] : []),
    ...maps.flatMap(([, m]) => Object.keys(m)),
  ]);
  const renamed = clashes.map(({ name: from, brand }): ModeRename => {
    let n = 2;
    while (taken.has(`${from}-${n}`)) n++;
    const to = `${from}-${n}`;
    taken.add(to);
    return { from, to, brand };
  });
  const now = (name: string): string => renamed.find((r) => r.from === name)?.to ?? name;
  return {
    renamed,
    input: {
      ...input,
      customModes: customs.map((c) => ({ ...c, name: now(c.name) })),
      ...Object.fromEntries(maps.map(([k, m]) => [k, Object.fromEntries(Object.entries(m).map(([mode, v]) => [now(mode), v]))])),
    },
  };
};
