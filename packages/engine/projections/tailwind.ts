/**
 * Prism3 — THE TAILWIND v4 `@theme` ROLE MAP (#2997 PR 3). Holds no values, like `projections/shadcn.ts`.
 *
 * Decided on #2997 (2026-11-19): Q2997.7 A (v4 `@theme` only), Q2997.15 A (colors under shadcn's names only, as
 * shadcn's own `@theme inline` maps them, so the color rows are `SHADCN_COLOR_VARS` and are not restated here),
 * Q2997.12 B (every radius rung from our scale), Q2997.16 A (`--font-sans` and `--font-mono`; #5990 adds `--font-heading`). Shadows and
 * `--spacing` are the proposal's §2 list.
 *
 * Shadow values differ per mode, so each `--shadow-<rung>` reads a per-mode variable, `--shadow-<rung>-value`, which the
 * file sets in `:root` and `.dark`. It is not `@prism3/tokens`' `--pds3-shadow-<rung>`: a page that loads both files
 * would have the shipped `[data-theme="dark"]` rule override this file's value (owner decision on #4309, B). Tailwind's `--shadow-2xs` and `--radius-4xl` have no rung here, so they keep
 * Tailwind's defaults.
 *
 * `TAILWIND_MAP_VERSION` follows `SHADCN_MAP_VERSION`'s rule (#2997 §9): MAJOR when an emitted Tailwind name is
 * dropped, MINOR when one is added; a remap is an engine change, not a version.
 */
export const TAILWIND_MAP_VERSION = '1.4.0';

/** Mode-independent `@theme` rows, written as literals. */
export const TAILWIND_DIMENSIONS: Readonly<Record<string, string>> = {
  'radius-sm': 'radius.sm',
  'radius-md': 'radius.md',
  'radius-lg': 'radius.lg',
  'radius-xl': 'radius.xl',
  'radius-2xl': 'radius.2xl',
  'radius-3xl': 'radius.3xl',
  // Tailwind multiplies this one base: `p-2` is `calc(var(--spacing) * 2)`, so every `space.*` step lands on a whole
  // or half unit of 4px.
  'spacing': 'space.050',
};

export const TAILWIND_FONTS: Readonly<Record<string, string>> = {
  'font-sans': 'core.font.family.body',
  // #5990: shadcn's name for the heading face, so the `font-heading` class means one thing in both themes.
  'font-heading': 'core.font.family.title',
  'font-mono': 'core.font.family.code',
};

/** Per-mode `@theme` rows: `--shadow-<rung>: var(--shadow-<rung>-value)`. */
export const TAILWIND_SHADOWS: Readonly<Record<string, string>> = {
  'shadow-xs': 'shadow.xs',
  'shadow-sm': 'shadow.sm',
  'shadow-md': 'shadow.md',
  'shadow-lg': 'shadow.lg',
  'shadow-xl': 'shadow.xl',
  'shadow-2xl': 'shadow.2xl',
};

/** The per-mode variable a shadow or text color row reads. */
export const shadowModeVar = (key: string): string => `${key}-value`;

/**
 * #5876, #5992 (owner decisions Q5792.11 and Q5792.12 A, 2026-12-22): shadcn's `primary` and `destructive` are fills under
 * a label, and as text on the page they fall under 4.5:1 (#4279). Tailwind's `text-*` color utilities read
 * `--text-color-<name>` before `--color-<name>`, so these rows give `text-primary` and `text-destructive` Prism3's own text
 * roles, under every variant and opacity a component adds, while `bg-*`, `border-*` and `ring-*` keep the fill. No class name
 * is added. Tailwind v4 documents `--color-*` alone, as it documents no duration namespace (`TAILWIND_MOTION`), so
 * `check:shadcn` compiles both classes and fails by name if a Tailwind stops reading the key. Both web themes carry the
 * rows, each reading a per-mode variable, as a shadow row does.
 */
export const TAILWIND_TEXT_COLORS: Readonly<Record<string, string>> = {
  'text-color-primary': 'color.text.link.rest',
  'text-color-destructive': 'color.text.danger',
};

/**
 * #4628 (owner decisions of 2026-11-30, Q-ME8 A): each motion preset as two `@theme` keys, mode-independent, written as
 * literals (since #4752 a duration row points at a `:root` variable instead, below). `--transition-duration-<preset>` gives the `duration-<preset>` utility: Tailwind v4 has no `--duration-*`
 * namespace, and 4.3.3's `duration` utility reads `--transition-duration-*` (decision 1 A). `--ease-<preset>` is the
 * documented namespace `ease-<preset>` reads. The preset's reduced duration (filed as #4752), its delay (no Tailwind
 * namespace) stay out. The list is the engine's twelve presets; `check:shadcn` enumerates the presets from each brand's
 * emitted tree instead, so a preset the engine adds without a row here fails there by name.
 */
export const TAILWIND_MOTION_PRESETS: readonly string[] = [
  'state', 'fade', 'crossfade', 'move', 'reveal', 'draw', 'surface', 'expand', 'step', 'settle', 'pop', 'press',
];

/**
 * #4760 (owner decision of 2026-12-02: the `-exit` suffix): the presets with an exit half, whose
 * `motion.preset.<preset>.exit.{duration,easing}` add `--transition-duration-<preset>-exit` and `--ease-<preset>-exit`,
 * so `duration-<preset>-exit` and `ease-<preset>-exit` hold the exit's values. Additive: no enter name changes.
 */
export const TAILWIND_MOTION_EXIT_PRESETS: readonly string[] = ['fade', 'reveal', 'draw', 'surface', 'settle', 'pop', 'expand'];

/** The motion rows, in preset order: `--transition-duration-<preset>` and `--ease-<preset>` per preset, each followed
 *  by its `-exit` pair where the preset has an exit half. */
export const TAILWIND_MOTION: Readonly<Record<string, string>> = Object.fromEntries(TAILWIND_MOTION_PRESETS.flatMap((p) => [
  [`transition-duration-${p}`, `motion.preset.${p}.duration`],
  [`ease-${p}`, `motion.preset.${p}.easing`],
  ...(TAILWIND_MOTION_EXIT_PRESETS.includes(p) ? [
    [`transition-duration-${p}-exit`, `motion.preset.${p}.exit.duration`],
    [`ease-${p}-exit`, `motion.preset.${p}.exit.easing`],
  ] : []),
]));

/**
 * #4752 (owner decisions of 2026-12-03: option A, the names `--motion-duration-<preset>` and
 * `--motion-duration-<preset>-exit`): each duration row points at a variable on `:root`, which a
 * `@media (prefers-reduced-motion: reduce)` rule sets to the preset's reduced duration. The `@theme` key stays
 * `--transition-duration-<preset>` (`--transition-duration-fade: var(--motion-duration-fade)`), so no class name moves.
 * A literal could not do it: under `@theme inline` each utility carries the value itself, so no later rule reaches it
 * (the investigation on #4752). Unprefixed, like shadcn's own variables; `check:shadcn`'s `[COLLIDE]` holds them clear
 * of the shipped `--pds3-*` names.
 */
export const TAILWIND_REDUCED_MOTION_MEDIA = '@media (prefers-reduced-motion: reduce)';

/** Q-MH7 A (#1756): a phone, as the token CSS has it (`packages/tokens/sd.ship.mjs`, the owner's query of 2026-12-22). */
export const TAILWIND_PHONE_MEDIA = '@media (max-width: 767.98px)';
/** The same under reduced motion, for a phone step whose reduced twin is its own. */
export const TAILWIND_PHONE_REDUCED_MEDIA = '@media (max-width: 767.98px) and (prefers-reduced-motion: reduce)';

/** The `:root` variable a duration row reads: `transition-duration-<preset>[-exit]` → `motion-duration-<preset>[-exit]`. */
export const motionDurationVar = (key: string): string => key.replace(/^transition-duration-/, 'motion-duration-');

/** Each duration variable, in row order, with its full role and its reduced role (`….duration` → `….duration-reduced`,
 *  the exit half's included). */
export const TAILWIND_MOTION_DURATION_VARS: Readonly<Record<string, readonly [string, string]>> = Object.fromEntries(
  Object.entries(TAILWIND_MOTION).filter(([k]) => k.startsWith('transition-duration-'))
    .map(([k, role]) => [motionDurationVar(k), [role, `${role}-reduced`] as const]),
);
