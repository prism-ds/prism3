// Prism3 chrome spec: which token each chrome variable reads, which pairs and layers it must clear.
//
// Lifted verbatim out of `docs/superpowers/ui-redesign/build-v6.mjs` in S1.1 of the UI redesign
// (`implementation-plan.md` §3.1): V6_VARS, VARS_FOR, ALIAS, PAIRS, LAYER_STEP and LAYERS are the
// mockup's, unchanged, and `build-v6.mjs` imports them from here. The product build
// (`esbuild-plugin.mjs`) reads the same rows, so the mockup and the product cannot name different
// tokens for one variable. The only thing here that is the product's own is SHELL_VARS, at the end.
//
// Zero dependencies, no network. Nothing here reads a file.

import { TILE_VARS, C, D, T, E, M } from './tokens.mjs';

// The tile's map, plus v6's layering and edge roles. A v6 row may name a different token per theme,
// because IA-2 and B1 are orderings and thresholds, not one role: the same ladder position lands on a
// different step in the dark overlay. Each entry is [variable, light path, dark path, kind, what].
export const V6_VARS = [
  // IA-2. Neutral 025 has no semantic role in light, so the light side reads the ramp step directly. It
  // is noted as a possible engine role, not filed. Dark has no step between 900 (its page since #5792) and 850, so the
  // same "a little off the page" position is background.secondary (neutral 850).
  ['levers-bg', 'core.palette.neutral.025', 'color.background.secondary', C, 'levers panel (IA-2)'],
  // The top bar: light background.secondary (neutral 050); dark background.tertiary (neutral 800),
  // one more step up the dark ladder, so the three surfaces keep their order in both themes. Secondary
  // text was 4.17:1 on the dark bar when this was decided (5.79:1 since #5792), so nothing on the bar is set in text-2: the bar carries primary text,
  // glyphs (3:1) and white-filled controls. The audit measures every text node on it.
  ['bar-bg', 'color.background.secondary', 'color.background.tertiary', C, 'top bar (IA-2)'],
  // B1. The control edge on the page and on the levers panel: the token that clears 3:1 closest. In light
  // that was neutral 400 (border.secondary) until #2569 made border.secondary a decorative ~2:1 rung (neutral
  // 250); it is now field.border.rest (neutral 450), the next role that clears it. In dark, field.border.rest
  // (neutral 500 since #5792: 3.93 and 3.49 on neutral 900 and 850).
  ['edge', 'color.field.border.rest', 'color.field.border.rest', C, 'control edge on the page and levers (B1)'],
  // B1. On the top bar in light field.border.rest clears 3:1 (3.18:1 on neutral 050). In dark,
  // field.border.rest only just clears neutral 800 (3.06:1) and border.tertiary (neutral 450)
  // clears it by more (3.61:1).
  ['edge-bar', 'color.field.border.rest', 'color.border.tertiary', C, 'control edge on the top bar (B1)'],
  // Type for the hierarchy the owner asked for (V8): a view title one step over the section titles, and tracked
  // small capitals for card titles. Same token in both themes. #3083 (the owner's Q3083.1 A, 2026-10-28): the view
  // title 20 → 18, in place under its old name, with the section titles' 16 → 14 (`fs-16`, tokens.mjs).
  ['fs-20', 'core.font.size.18', 'core.font.size.18', D, 'view title'],
  ['ls-wide', 'core.font.letter-spacing-role.wide', 'core.font.letter-spacing-role.wide', M, 'card title tracking'],
];
export const VARS_FOR = (mode) => [...TILE_VARS, ...V6_VARS.map(([n, l, d, k]) => [n, mode === 'light' ? l : d, k])];

export const ALIAS = { Inter: 'P3 Chrome UI', 'JetBrains Mono': 'P3 Chrome Mono' };

// Declared chrome pairs: [fg var, bg var, floor, what]. The design intent, checked before anything
// renders; audit-v6.mjs measures every rendered element independently. B1: every edge-on-ground
// combination the chrome draws is here, in both themes. Grounds: bg-page (the preview, cards, fields,
// menus), levers-bg (the levers panel), bar-bg (the top bar), fill-1 (insets: tracks, pickers, tips).
export const PAIRS = [
  ['text', 'bg-page', 4.5, 'body text on the page'],
  ['text', 'levers-bg', 4.5, 'text on the levers panel'],
  ['text', 'bar-bg', 4.5, 'text on the top bar'],
  ['text', 'fill-1', 4.5, 'text on an inset'],
  ['text-2', 'bg-page', 4.5, 'secondary text on the page'],
  ['text-2', 'levers-bg', 4.5, 'secondary text on the levers panel (intro, tabs)'],
  ['text-2', 'fill-1', 4.5, 'secondary text on an inset (tags, derived hatch, unselected segment)'],
  ['inv-text', 'inv-bg', 4.5, 'Apply Theme and Continue'], ['inv-text', 'inv-bg-2', 4.5, 'Apply Theme and Continue, hover'],
  ['bad-text', 'bg-page', 4.5, 'danger text on the page'], ['bad-text', 'fill-1', 4.5, 'danger text on an inset (error cause)'],
  // B1 edges
  ['edge', 'bg-page', 3, 'control edge on the page, a card or a menu'],
  ['edge', 'levers-bg', 3, 'control edge on the levers panel (search, tab-row controls)'],
  ['edge-bar', 'bar-bg', 3, 'control edge on the top bar (brand, verdict, Export, Figma)'],
  ['field-edge', 'fill-1', 3, 'control edge in an inset (selected segment, picker step, per-mode body)'],
  ['field-edge', 'bg-page', 3, 'edge of a selected segment on a page-colored track (the 380 top row)'],
  ['field-edge-hover', 'bg-page', 3, 'edge on hover; slider thumb edge'],
  ['field-edge-hover', 'levers-bg', 3, 'edge on hover on the levers panel'],
  // Added by the product (S1.2): a top-bar control's edge on hover. The mockup drew a hover wash there.
  ['field-edge-hover', 'bar-bg', 3, 'edge on hover on the top bar'],
  ['ctl-edge', 'bg-page', 3, 'selected chip edge on the page'],
  ['ctl-edge', 'levers-bg', 3, 'selected chip edge on the levers panel'],
  ['ctl-edge', 'bar-bg', 3, 'pressed edge on the top bar'],
  ['ctl-edge', 'fill-1', 3, 'selected edge on an inset'],
  ['text', 'bg-page', 3, 'selected tab underline in the preview'],
  ['text', 'levers-bg', 3, 'selected tab underline on the levers panel'],
  ['line-2', 'bg-page', 3, 'slider rail; menu and dialog edge'], ['icon', 'bg-page', 3, 'slider fill'],
  ['inv-bg', 'bg-page', 3, 'switch on track'],
  ['icon-2', 'bg-page', 3, 'info glyph, chevrons, switch off knob'], ['icon-2', 'fill-1', 3, 'glyph on an inset'], ['icon-2', 'fill-2', 3, 'glyph in an Updates row\'s tile (#5867)'],
  ['icon-2', 'levers-bg', 3, 'glyph on the levers panel'], ['icon-2', 'bar-bg', 3, 'glyph on the top bar'],
  // Added by the product (S1.4): the Activity button's status dot, running (a ring) or a new result.
  ['icon', 'bar-bg', 3, 'Activity status dot on the top bar'],
  ['ok-icon', 'bar-bg', 3, 'verdict dot on the top bar'], ['ok-icon', 'bg-page', 3, 'check in a badge'], ['ok-icon', 'fill-1', 3, 'check in a status pill'],
  ['bad-icon', 'bar-bg', 3, 'failure dot on the top bar'], ['bad-icon', 'bg-page', 3, 'refused-field outline'], ['bad-icon', 'fill-1', 3, 'error glyph in a pill or card'],
  ['warn-icon', 'bg-page', 3, 'warning glyph'], ['warn-icon', 'fill-1', 3, 'warning glyph in a pill'],
  // Added by the product (S12, owner decision S5): the guard's Discard, Prism3's destructive button, on the window.
  ['danger-on', 'danger-fill', 4.5, 'Discard: the destructive button\'s label on its fill'],
  ['danger-fill', 'bg-page', 3, 'Discard: the destructive button\'s fill against the window'],
  ['danger-edge-hover', 'bg-page', 3, 'Discard: its edge on hover'],
  ['text', 'fill-2', 3, 'progress fill on its track'], ['icon', 'fill-2', 3, 'spinner arc on its track'],
  // Added by the product (#5866): the black Updates button on the bar, and the Agent toggle's solid box on the rail.
  ['inv-bg', 'bar-bg', 3, 'Updates on the top bar'], ['inv-bg-2', 'bar-bg', 3, 'Updates on the top bar, hover'],
  ['inv-bg-2', 'bg-page', 3, 'the Agent toggle on, hover'],
  ['bg-page', 'warn-icon', 4.5, 'the Agent toggle\'s "!" in its circle'],
];

// IA-2 layers: the preview, the levers panel and the top bar must be three distinct steps, in one
// direction, in both themes. A literal floor per step: 1.04:1 separates neighboring neutral steps
// (the smallest pair here is 1.07:1) and rejects a panel pointed back at the page (1.00:1).
export const LAYER_STEP = 1.04;
export const LAYERS = [['bg-page', 'preview'], ['levers-bg', 'levers panel'], ['bar-bg', 'top bar']];

// ── the product's map ──────────────────────────────────────────────────────────────────────────
// The variables the shipped chrome defines, by NAME. Each name is looked up in the mockup's rows
// (TILE_VARS, then V6_VARS through VARS_FOR), then in the product's own rows below, so the product
// inherits the mockup's token path for each theme and cannot fork it. The fonts are always defined
// (CHROME_FONTS in `tokens.mjs`).
//
// The map grows with the shell (§3.1): the product build fails on a variable defined here that
// `apps/studio/src/chrome.css` never reads, so each slice adds a name in the same change that adds the
// rule reading it. S1.1 mapped the page ground and the text. S1.2 adds what the frame draws: the three
// layers (IA-2), the B1 edges for the top bar and the gray tab row, the controls' geometry, type, space
// and focus, and the radius split below.
//
// RADIUS, decided by the owner on 2026-10-01: #1852 landed `radius.xl`, `2xl` and `3xl` (8, 12 and 16 at
// the default scale). Containers (cards, panels, the drawer, a menu) take `radius.xl`; controls (fields,
// chips, buttons, segments, tabs) take `radius.lg`. Both map from those role tokens, never from a
// dimension primitive, so they follow the radius lever. The mockup's rows have `radius-lg` (TILE_VARS) and
// no `radius.xl`, so `radius-xl` is the product's own row, in PRODUCT_VARS. S1.2 draws the first container
// (the theme menu, and the segmented track concentric around its segments) and maps it.
//
// Neutral 025 is read directly from `core.palette.neutral.025` through v6's `levers-bg` row, as IA-2
// decided; the engine role for it is not filed yet (D7).

/** Rows the product adds beyond the mockup's: [variable, light path, dark path, kind, what]. Same shape
 *  as V6_VARS, and held to the same checks (the brand-leak scan, the pairs below when they name one). */
export const PRODUCT_VARS = [
  ['radius-xl', 'radius.xl', 'radius.xl', D, 'containers and the segmented track (owner, 2026-10-01)'],
  // S2: concept v6's 56px hero swatch (V7, its `l-hero-sw`) and the step picker's 72px step (V9, its
  // `l-step`), from the dimension grid rather than as raw lengths.
  ['hero-sw', 'core.dimension.56', 'core.dimension.56', D, 'the Palettes hero swatch (V7)'],
  ['step-w', 'core.dimension.72', 'core.dimension.72', D, 'the step picker\'s smallest step (V9)'],
  // S4a: concept v6's 44px gradient bar in the levers (its `gbar2`), which says which gradient a card edits.
  ['gbar-h', 'core.dimension.44', 'core.dimension.44', D, 'the gradient editor\'s bar (V8)'],
  // QA-B9, QA-B17: the eased scroll's duration and curve, both read from one composite the engine emits, so the two
  // cannot drift apart (the shared styling pass; #2015 read `motion.duration.normal` and the mockup's `ease` row
  // separately). Since #2857 retired `motion.transition.*`, that is a preset composite: `motion.preset.move.transition`
  // since phase 2 (Q-PT6 A), the preset for a change of position, on `normal` with `default` (Q-PT5 A), the step and
  // role the scroll always had, so the scroll is unchanged.
  ['transition-dur', 'motion.preset.move.transition#duration', 'motion.preset.move.transition#duration', T, 'the eased scroll of the edit-reveal and the jump links'],
  ['transition-ease', 'motion.preset.move.transition#timingFunction', 'motion.preset.move.transition#timingFunction', E, 'the eased scroll\'s curve'],
  // S13.1: the layout column the brand menu (four, concept's 288px popover) and the export dialog (twelve, 864px,
  // the legacy dialog's width) are measured in, from the dimension grid; and the dialogs' scrim, the engine's role.
  ['l-col', 'core.dimension.72', 'core.dimension.72', D, 'the brand menu\'s and the export dialog\'s column'],
  ['scrim', 'color.scrim.default', 'color.scrim.default', C, 'the scrim behind every chrome dialog: export, prune, the start window and its guard'],
  // F1 A (owner, 2026-10-05): a disabled text field takes Prism3's own disabled text field skin, the three roles the
  // engine's text field definition binds (`packages/engine/components/text-field.ts`: `disabled.fill`, `disabled.border`
  // and the ON-FILL ink, since the field always has a fill). It sits on no surface, so no `inverse.*` set. Same role in
  // both themes; the dark overlay moves the value. Contrast-exempt as inactive (INACTIVE, below).
  ['disabled-fill', 'color.disabled.fill', 'color.disabled.fill', C, 'a disabled text field\'s fill; a disabled filled button\'s fill; a disabled switch\'s track (F1 A, X4 A, #2237)'],
  ['disabled-edge', 'color.disabled.border', 'color.disabled.border', C, 'a disabled text field\'s edge; a disabled switch\'s track edge (F1 A, #2237)'],
  ['disabled-ink', 'color.disabled.on-fill', 'color.disabled.on-fill', C, 'a disabled text field\'s value; a disabled filled button\'s label and glyph; a disabled switch\'s knob (F1 A, X4 A, #2237)'],
  // X4 A (owner, 2026-10-05, #2155): a disabled button takes Prism3's own disabled button skin, per appearance, as
  // `packages/engine/components/button.ts` and `icon-button.ts` bind it. Filled (Apply Theme, Continue, Discard): the
  // fill above and the on-fill ink, no edge. Outline (every page-colored button) and text (every ghost button): no
  // fill, the label on `disabled.text` and the glyph on `disabled.icon`; outline's edge binds `disabled.icon` too
  // (#1349), never `disabled.border`. These two are the only roles a button binds that the text field does not.
  ['disabled-text', 'color.disabled.text', 'color.disabled.text', C, 'a disabled outline or ghost button\'s label (X4 A)'],
  ['disabled-icon', 'color.disabled.icon', 'color.disabled.icon', C, 'a disabled outline or ghost button\'s glyph, and the outline button\'s edge (X4 A)'],
  // #2144 (owner decision FR1 A, 2026-10-05): every chrome focus ring draws in Prism3's focus color. It resolves
  // through `core.palette.primary`, so `brandLeaks` lets it through by this name only (BRAND_ALLOW, `tokens.mjs`).
  ['focus-ring', 'color.border.focus', 'color.border.focus', C, 'every chrome focus ring (#2144)'],
  // #4810 (the owner's option B, 2026-12-03): the tool's own accent, a step per theme of Prism3's accent: `accent.600` in
  // light, `accent.300` in dark. Read from the default theme the chrome is built from, never the loaded brand, so the
  // tool's color does not move with the brand beside it. It follows Prism3's own accent (owner decision 7, 2026-12-09,
  // #5205): violet until #5185 slice E moved that accent to sky, teal on these two steps since. It reads the accent palette, so `brandLeaks` lets it through
  // by this name, on these two paths, only (BRAND_ALLOW, `tokens.mjs`). The top tab
  // row's selected underline reads it and, since #5825 (owner decision, 2026-12-22), every progress bar's and ring's fill:
  // SCOPED_ALLOW (`esbuild-plugin.mjs`) binds it to these two paths and those rules.
  ['tool-accent', 'core.palette.accent.600', 'core.palette.accent.300', C, 'a tab row\'s selected underline (#4810, Q-CT15 A) and the progress fills (#5825)'],
  // S12: the start window's width unit, from the dimension grid: the window is five of these (640px, the mockup's) and
  // the guard over it three and three quarters (480px).
  ['dlg-unit', 'core.dimension.128', 'core.dimension.128', D, 'the start window\'s and the guard\'s widths'],
  // #2909 IA v2 phase 1: the plugin's left rail, 60px wide (the round-4 wireframe), from the dimension grid.
  ['rail-w', 'core.dimension.60', 'core.dimension.60', D, 'the plugin rail\'s width (#2909)'],
  // #2909 rail polish (owner, 2026-10-26): the rail's icons at 24px, the icon scale's `md`, each in a square tile 32px a
  // side, from the dimension grid, so the icon keeps a 4px inset on the selected fill.
  ['icon-md', 'icon.size.md', 'icon.size.md', D, 'a rail tile\'s icon (#2909 rail polish)'],
  ['rail-tile', 'core.dimension.32', 'core.dimension.32', D, 'a rail tile\'s square mark (#2909 rail polish)'],
  // S12 (owner decision S5): the guard's Discard wears Prism3's destructive button, the Button.Destructive component's
  // default (filled) appearance: its fill and its on-fill ink at rest, from the same tokens in both themes. Hover moves
  // the edge to the destructive border's hover step, the way the outline appearance carries state: the filled hover
  // step under the on-fill ink measures 3.31:1 in dark (#2135), below the 4.5:1 text floor.
  ['danger-fill', 'color.interactive.destructive.fill.rest', 'color.interactive.destructive.fill.rest', C, 'the destructive button\'s fill (S5)'],
  ['danger-on', 'color.interactive.destructive.on-fill', 'color.interactive.destructive.on-fill', C, 'the destructive button\'s label (S5)'],
  ['danger-edge-hover', 'color.interactive.destructive.border.hover', 'color.interactive.destructive.border.hover', C, 'the destructive button\'s edge on hover (S5)'],
  // #3083 (the owner's Q3083.7 B, 2026-10-28): the Agent switch on the top bar is the chrome's switch at a bar-only size,
  // a 36 × 20 track with a 16px knob 2px in, from the dimension grid. No brand token: the switch component's own sizes
  // (`control.size.*`) stop at sm, 48 × 24, which the page's switch keeps.
  // #3150 (the owner's Q3150.2 A and Q3150.3 A, 2026-10-31): the chrome's motion, from Prism3's default theme and never the
  // edited brand, so the tool stays quieter than the brand beside it. A panel enters on the normal duration (the Activity
  // drawer, the 380 sheet, a dialog); a small surface enters on the fast one, and every exit leaves on it; under reduced
  // motion every moving surface crossfades on the reduced fast duration. The enter and exit easing roles only: never the
  // emphasized curve or a spring, which stay with the brand. Own names, not `dur-fast`, so the spinner's timing and the
  // surfaces' are read apart.
  ['motion-panel', 'motion.duration.normal', 'motion.duration.normal', T, 'a panel or dialog entering (#3150)'],
  ['motion-fast', 'motion.duration.fast', 'motion.duration.fast', T, 'a small surface entering, and every exit (#3150)'],
  ['motion-reduced', 'motion.duration-reduced.fast', 'motion.duration-reduced.fast', T, 'the crossfade under reduced motion (#3150)'],
  ['ease-enter', 'motion.easing-role.enter', 'motion.easing-role.enter', E, 'the curve a surface enters on (#3150)'],
  ['ease-exit', 'motion.easing-role.exit', 'motion.easing-role.exit', E, 'the curve a surface leaves on (#3150)'],
  // #5844 (owner decision A, 2026-12-27): work with no known total moves as Prism3's own Progress does, one pass a
  // sweep on the calm curve, on the chrome's bar and on the closed drawer's ring.
  ['dur-sweep', 'motion.duration.sweep', 'motion.duration.sweep', T, 'one pass of a bar or ring with no count (#5844)'],
  ['ease-calm', 'motion.easing.calm', 'motion.easing.calm', E, 'the curve it moves on (#5844)'],
  // #3337 (the owner's Q3337.1 A, 2026-11-03): one settings rhythm, the values the Theme pages already used, now named, so a
  // new container of settings reads a name rather than skipping a rule. Each is the space scale's own role, the same token
  // in both themes. An L3 field label keeps `space-050` after it (TY2 A), and a group's hairline `space-200` under it.
  ['rhythm-label', 'space.150', 'space.150', D, 'a setting\'s name to its control, at L2 (#3337, TY2 A)'],
  ['rhythm-hint', 'space.100', 'space.100', D, 'a control to its hint or readout line, and a note to its link (#3337)'],
  ['rhythm-row', 'space.300', 'space.300', D, 'one setting row to the next, in every list of settings (#3337)'],
  ['rhythm-group', 'space.500', 'space.500', D, 'one group of settings to the next, before its hairline (#3337)'],
  ['rhythm-section', 'space.200', 'space.200', D, 'one card of settings to the next (#3337)'],
  // #4803 (the owner, 2026-12-03, comment 7368325758): a held segmented control's selected segment stays a gray visibly
  // darker than the live white fill and apart from the track, so it reads as pinned, not live. No chrome step sat there,
  // so this is the one new value, read straight off Prism3's own neutral ramp (never the edited brand). Light: neutral
  // 150, two steps past the track (neutral 050), 1.57:1 off white, 1.30:1 off the track, and the hairline `line-1`
  // (neutral 100) still shows on it at 1.14:1. Dark: neutral 750, one step past the track (neutral 800) away from the
  // page (neutral 900), 1.53:1 off the page, 1.19:1 off the track, `line-1` (neutral 700) at 1.19:1. It was 800 until #5792
  // lightened the page and the track moved onto that step. Only the held
  // selected segment's rule may read it: SCOPED_ALLOW (`esbuild-plugin.mjs`) binds it to these two paths and that rule.
  ['held-fill', 'core.palette.neutral.150', 'core.palette.neutral.750', C, 'a held segmented control\'s selected segment (#4803)'],
  // #5205 item 1 (owner, 2026-12-09): the held selected segment's edge reads `color.border.secondary`, an existing role,
  // not the hairline `line-1` (`border.primary`). The Prism3 file holds `border.primary` on neutral 050 for the owner, the
  // track's own step in light, so a hairline edge vanished against the track. The secondary border sits past both the
  // track and the held fill whatever a brand pins its hairline to: 1.50:1 or more on either track ground in every example
  // brand and mode, measured by `test:chrome` from the emission.
  ['held-edge', 'color.border.secondary', 'color.border.secondary', C, 'a held segmented control\'s selected segment\'s edge (#4803, #5205)'],
  // #5135 (the owner's R1, 2026-12-07, "R1, blue, all recommendations"): the rail's current tile, a soft blue tint behind a
  // blue icon, Prism3's default primary from the default theme the chrome is built from, never the loaded brand. It
  // replaces Q2909.24 A's `fill-2` selected fill. Both read brand roles, so `brandLeaks` lets each through by name, on
  // these paths per theme, only (BRAND_ALLOW, `tokens.mjs`), and SCOPED_ALLOW (`esbuild-plugin.mjs`) binds each to the
  // rail's selected-tile rule.
  // The ink is `color.icon.brand` in both themes (primary 600 in light, 450 in dark), the steps the focus ring draws.
  // The tint is primary 100 in light, read off the ramp (item 8 on #5205; 050 until #3928 made it 1.13:1): `color.foreground.brand-subtle`
  // derives to primary 025 since #5185 slice E, 1.08:1 off the page, fainter than R1's boards; 050 is about 1.22:1, and no
  // light role sits at 050, so the row names the step, as the dark side does. In dark that role is primary 900, a saturated
  // navy that reads heavier than "soft", so the dark tint is primary 950 instead, owner-approved 2026-12-07 (a softer
  // value follows in #5138). It is the softest blue step on the ramp (OKLCH chroma 0.109 against 900's 0.138), 1.09:1 off the dark page (1.01:1 until #5792 lightened it),
  // and the ink measures 5.11:1 on it (4.81 on 900); in light the ink is 6.48:1 on the tint. No existing step is a
  // low-chroma dark blue; one would be a new engine value (#5135's PR body has the proposal).
  ['rail-sel-fill', 'core.palette.primary.100', 'core.palette.primary.950', C, 'the rail\'s current tile\'s tint (#5135 R1; dark owner-approved 2026-12-07)'],
  ['rail-sel-ink', 'color.icon.brand', 'color.icon.brand', C, 'the rail\'s current tile\'s icon (#5135 R1)'],
  // #5484 (Q-MS16 A, owner, 2026-12-24): a message card's ground, a step up from the page in dark; the level's bar, the
  // Banner's own edge role per tone, and the one level icon the chrome had no row for. Its icon is the Banner's 18px.
  ['card-bg', 'color.background.primary', 'color.background.secondary', C, 'a message card\'s ground (#5484)'],
  ['bad-bar', 'color.border.danger', 'color.border.danger', C, 'a Critical card\'s bar (#5484)'],
  ['warn-bar', 'color.border.warning', 'color.border.warning', C, 'a Warning card\'s bar (#5484)'],
  ['info-bar', 'color.border.info', 'color.border.info', C, 'an Info card\'s bar (#5484)'],
  ['ok-bar', 'color.border.success', 'color.border.success', C, 'a Success card\'s bar (#5484)'],
  ['info-icon', 'color.icon.info', 'color.icon.info', C, 'an Info card\'s icon (#5484)'],
  ['icon-sm', 'icon.size.xs', 'icon.size.xs', D, 'a message card\'s icon (#5484)'],
];
/** Pairs the product adds beyond the mockup's PAIRS, for PRODUCT_VARS rows the mockup never maps (`build-v6.mjs` reads
 *  PAIRS and would refuse a name it has no row for). Same shape as PAIRS; the product build evaluates both. */
export const PRODUCT_PAIRS = [
  // #2144 (owner decision FR1 A): every chrome focus ring, 2px outside the control, on each ground it sits on.
  ['focus-ring', 'bg-page', 3, 'focus ring on the page'],
  ['focus-ring', 'levers-bg', 3, 'focus ring on the levers panel'],
  ['focus-ring', 'bar-bg', 3, 'focus ring on the top bar'],
  ['focus-ring', 'fill-1', 3, 'focus ring on an inset'],
  // #4810: a tab row's selected underline, a non-text indicator, on its ground (the levers header, `levers-bg`)
  // and against the hairline under it. Every tab row draws it since #5484's Q-CT15 A.
  ['tool-accent', 'levers-bg', 3, 'selected tab underline on the levers header'],
  ['tool-accent', 'line-1', 3, 'selected tab underline against the tab row\'s hairline'],
  // #5825: a progress bar's or ring's fill, on its track (`line-1`, the row above, the same pair) and on the panel it sits
  // in: the drawer, the rail and the pages are all `bg-page`.
  ['tool-accent', 'bg-page', 3, 'progress fill on the panel (#5825)'],
  // #4803: the held selected segment keeps the live ink, so its label clears the text floor on its gray, in both themes.
  ['text', 'held-fill', 4.5, 'the held selected segment\'s label on its gray (#4803)'],
  // #5205 item 1: the held selected segment's edge shows against the control's track and against its own gray. The floor
  // is #4803's "still visible" bar for an edge (`HELD_FLOOR.edge` in `test-chrome.mjs`), not a WCAG floor: a held control
  // is inactive (SC 1.4.11 exempts it), and the selection still reads by its fill and weight.
  ['held-edge', 'bar-bg', 1.1, 'the held selected segment\'s edge against the control\'s track (#5205)'],
  ['held-edge', 'held-fill', 1.1, 'the held selected segment\'s edge against its gray (#5205)'],
  // #5135 R1: the rail's current tile's blue icon on its blue tint, a graphic, in both themes; and a tile's full-ink
  // icon on its hover wash. Each label sits on the page below its mark, so `text` and `text-2` on `bg-page` hold them.
  ['rail-sel-ink', 'rail-sel-fill', 3, 'the rail\'s current tile\'s icon on its tint (#5135)'],
  ['icon', 'levers-bg', 3, 'a rail tile\'s icon on its hover wash (#5135)'],
  // #5484 (Q-CT21 A): the "changed" dot, a graphic in the rail's blue, on each ground it is drawn on: a picker's button
  // and the pages' panels (`bg-page`), the levers panel (`levers-bg`). A button's hover changes its edge, not its fill.
  ['rail-sel-ink', 'bg-page', 3, 'the changed dot and a picked choice\'s edge on a card or the page (#5484)'],
  ['rail-sel-ink', 'levers-bg', 3, 'the changed dot and a picked choice\'s edge on the levers panel (#5484)'],
  ['bg-page', 'rail-sel-ink', 4.5, 'the check on a picked choice\'s mark (#5484)'],
  // #5484: everything a message card draws on its ground.
  ['text', 'card-bg', 4.5, 'a message card\'s words'], ['text-2', 'card-bg', 4.5, 'a message card\'s Details'],
  ['bad-bar', 'card-bg', 3, 'a Critical card\'s bar'], ['warn-bar', 'card-bg', 3, 'a Warning card\'s bar'],
  ['info-bar', 'card-bg', 3, 'an Info card\'s bar'], ['ok-bar', 'card-bg', 3, 'a Success card\'s bar'],
  ['bad-icon', 'card-bg', 3, 'a Critical card\'s icon'], ['warn-icon', 'card-bg', 3, 'a Warning card\'s icon'],
  ['info-icon', 'card-bg', 3, 'an Info card\'s icon'], ['ok-icon', 'card-bg', 3, 'a Success card\'s icon'],
  ['edge', 'card-bg', 3, 'the edge of a message card\'s button'], ['focus-ring', 'card-bg', 3, 'focus ring on a message card'],
];
export const PRODUCT_FOR = (mode) => PRODUCT_VARS.map(([n, l, d, k]) => [n, mode === 'light' ? l : d, k]);

export const SHELL_VARS = [
  // the three layers (IA-2) and the hairlines between them
  'bg-page', 'levers-bg', 'bar-bg', 'fill-1', 'line-1', 'line-2',
  // text, glyphs, status
  'text', 'text-2', 'icon', 'icon-2', 'bad-text',
  // S1.3: the verdict's and the mode control's status dots, Health's glyphs
  'ok-icon', 'bad-icon', 'dot',
  // edges (B1), hover and focus
  'edge', 'edge-bar', 'field-edge-hover', 'ctl-edge', 'focus-ring', 'focus-width', 'focus-offset',
  // #4810, #5825: the tool accent, on a tab row's selected underline and the progress fills.
  'tool-accent',
  // the inverse fill: Apply, and nothing else
  'inv-bg', 'inv-bg-2', 'inv-text',
  // geometry
  'bar-h', 'ctl-h', 'ctl-h-sm', 'ctl-h-xs', 'hit-min', 'icon-xs', 'bw-hairline', 'bw-thick',
  'radius-md', 'radius-lg', 'radius-xl', 'radius-pill',
  'space-025', 'space-050', 'space-075', 'space-100', 'space-150', 'space-200', 'space-300', 'space-400', 'space-500',
  // type
  'fs-12', 'fs-14', 'fw-default', 'fw-emphasis', 'lh-compact', 'lh-normal',
  // #3305: the Activity drawer's monospace text.
  'fs-10',
  // #5198 slice 1: the Updates Queue's muted second line.
  'fs-11',
  // S1.3: the preview title (V8's 20px view title) and the cards' tracked small-capital titles
  'fs-20', 'ls-wide',
  // S2: the levers panel, the Palettes preview (V7, V8) and the step picker (V9): section and palette titles
  // at 16, the strong weight and snug tracking v6 sets them in, cozy leading for notes, the warning glyph, the
  // checkerboard's second ground, the picker step's edge, and the two sizes above.
  'fs-16', 'fw-strong', 'ls-snug', 'lh-cozy', 'warn-icon', 'fill-2', 'field-edge', 'hero-sw', 'step-w',
  // #2322: the headings' tracking (view titles, section and group headings, card titles) and the view titles' Bold.
  'ls-tightest', 'ls-tighter', 'ls-snugger', 'ls-open', 'fw-bold',
  // S4a: the gradient editor's bar on Color › Surfaces & fills.
  'gbar-h',
  // S11 (owner decision #4 on #1956): a running write's spinner, its delay and turn, and the reduced turn.
  'dur-fast', 'dur-spin', 'dur-spin-reduced',
  // QA-B9, QA-B17: the edit-reveal's and the jump links' eased scroll, on the default transition's duration and
  // curve (\`preview/follow-edit.ts\`), from the composite.
  'transition-dur', 'transition-ease',
  // QA-B11: the fill rows' swatch, as tall as a row's label and token (the mockup's 40px swatch row).
  'swatch-h',
  // S13.1: the brand menu's and the export dialog's column, and the dialogs' scrim.
  'l-col', 'scrim',
  // F1 A: a disabled text field in Prism3's disabled skin.
  'disabled-fill', 'disabled-edge', 'disabled-ink',
  // X4 A: a disabled button in Prism3's disabled button skin.
  'disabled-text', 'disabled-icon',
  // S12: the start window and its guard: the window's width unit and its card padding, and the guard's destructive
  // Discard (S5). Their scrim is S13.1's `scrim` since #2560 (Q486 A).
  'dlg-unit', 'space-250', 'danger-fill', 'danger-on', 'danger-edge-hover',
  // S11.2: the Build style guides page's switch, concept v6's track and knob.
  'track-w', 'track-h', 'thumb', 'thumb-inset',
  // #2909 IA v2 phase 1: the plugin's left rail; the rail polish's icon and square mark.
  'rail-w', 'icon-md', 'rail-tile',
  // #3150: the chrome's motion: the two enter durations, the reduced crossfade, and the enter and exit curves.
  'motion-panel', 'motion-fast', 'motion-reduced', 'ease-enter', 'ease-exit',
  // #5844: the bar and ring with no count.
  'dur-sweep', 'ease-calm',
  // #3337: the settings rhythm.
  'rhythm-label', 'rhythm-hint', 'rhythm-row', 'rhythm-group', 'rhythm-section',
  // #4803: the held selected segment's gray, read by that one rule only (SCOPED_ALLOW, `esbuild-plugin.mjs`).
  'held-fill',
  // #5205 item 1: the held selected segment's edge, on `color.border.secondary`.
  'held-edge',
  // #5135 R1: the rail's current tile's tint and icon, each read by its one rule only (SCOPED_ALLOW).
  'rail-sel-fill', 'rail-sel-ink',
  // #5484: the message card.
  'card-bg', 'bad-bar', 'warn-bar', 'info-bar', 'ok-bar', 'info-icon', 'icon-sm',
];

// Mapped color variables that carry no contrast duty: a hairline that splits regions, a hover wash.
// The product build evaluates every PAIRS entry whose two variables are both in SHELL_VARS, in both
// themes, and fails on a mapped color variable that takes part in none of them. A name listed here is
// exempt from that, and only from that. Each entry says why it is decorative. S1.2 lists one: the
// hairline (`border.primary`) that splits the bar, the tab row, the sub-nav and the two panes, and rings the
// brand swatch. It is never a control's boundary; every control edge is a declared pair at 3:1. S1.2 maps
// no hover wash: a hover shows an edge (a declared pair) or the inset fill (`fill-1`, paired with text).
// S13.1 adds the scrim: a translucent wash over the page behind a modal dialog. Nothing is read on it; the dialog
// draws its own opaque ground (`bg-page`), and every pair inside the dialog is declared on that ground. The start window
// and its guard (S12) sit on the same scrim since #2560 (the owner's Q486 A); until then they had a third entry here,
// `overlay-pressed`, the pressed hover wash, which is no longer mapped.
export const DECORATIVE = ['line-1', 'scrim'];

// Mapped color variables that paint only an INACTIVE control (owner decisions F1 A and X4 A, 2026-10-05). WCAG 2.2 exempts a
// user interface component that is not available for user interaction from SC 1.4.3 (text) and SC 1.4.11 (non-text),
// so these take part in no PAIRS entry. A name listed here is exempt from the [pairs] "in no declared pair" check, and
// only from that. It is not a free pass: the build refuses an INACTIVE name whose token is not a `color.disabled.*`
// role in either theme, so a live color cannot be parked here; and `test:chrome` exempts a drawn node only when it is
// really disabled, and then holds it to these exact Prism3 roles, read from the emission.
export const INACTIVE = ['disabled-fill', 'disabled-edge', 'disabled-ink', 'disabled-text', 'disabled-icon'];

// T5, SHADOWS (decisions-2026-09-30-v4-review.md; reworded by the owner on #3113, 2026-10-28): shadows are used sparingly,
// and only where they carry meaning. T5 is a rule of thumb, not a prohibition. Each sanctioned use is recorded here with
// its rule and its reason.
// · The Activity drawer's top edge (the owner, #3113): a subtle shadow while the drawer overlays the preview (the open
//   drawer; the strip and the sheet at 380), so it reads as an overlay that slides up and over. Its color is the chrome's
//   own scrim (`scrim`, the engine's `color.scrim.default`, already mapped), so no token or pair is added; its offsets and
//   blur are the chrome's spacing variables. `test:chrome` holds the drawn side to its own literal: the open drawer or
//   strip casts it upward, and the closed bar row casts none.
// · The ⓘ's floating tip (the owner, on #4880, 2026-12-03): a floating layer over content, so it casts a shadow down,
//   close to the tiles' bubble's (`0 6px 20px` at 28% black in `styles.css`). The same scrim and spacing variables:
//   6px down, a 20px blur, drawn in 4px so the scrim's 40% (60% dark) reads near the tiles' lighter shadow. Under
//   forced colors the platform drops it, and the tip's own edge takes over. Only while open (`:popover-open`), so
//   a closed tip carries none for `test:chrome`'s T5 sweep, which reads every element, drawn or not, to find. `test:chrome` #4872 holds it down, in the scrim.
// · The message card and its "2 more" (#5484, the drawing the owner approved, 2026-12-24): a card floating over the page. The
//   drawing's 8px down and 24px blur, drawn in 4px as the tip's is, since the scrim is darker than the drawing's black. Docked
//   in a small window it casts none, and opened over the page from its line it casts one up.
// The product build lets each recorded rule through the raw scan word for word (`esbuild-plugin.mjs`).
export const SANCTIONED_SHADOWS = [
  {
    rule: '.p3-drawer[data-open="true"], .p3-frame[data-w="narrow"] .p3-drawer { box-shadow: 0 calc(-1 * var(--p3-space-025)) var(--p3-space-150) calc(-1 * var(--p3-space-050)) var(--p3-scrim); }',
    why: 'the owner, #3113 (2026-10-28): the Activity drawer reads as an overlay that slides up and over the preview',
  },
  {
    rule: '.p3-tip:popover-open { box-shadow: 0 var(--p3-space-075) var(--p3-space-250) calc(-1 * var(--p3-space-050)) var(--p3-scrim); }',
    why: 'the owner, on #4880 (2026-12-03): the ⓘ\'s floating tip is a floating layer over content',
  },
  {
    rule: '.p3-cards:not([data-dock]) :is(.p3-msgcard, .p3-cards-more) { box-shadow: 0 var(--p3-space-100) var(--p3-space-300) calc(-1 * var(--p3-space-050)) var(--p3-scrim); }',
    why: 'the owner, on #5484 (2026-12-24, Q-MS13 A and Q-MS16 A): the message card floats over the page, drawn with a shadow',
  },
  {
    rule: '.p3-cards[data-dock="over"] > .p3-cards-dock { box-shadow: 0 calc(-1 * var(--p3-space-100)) var(--p3-space-300) calc(-1 * var(--p3-space-050)) var(--p3-scrim); }',
    why: 'the owner, on #5484 (2026-12-24, Q-MS17 A): in a small window the card opens over the page from its line, drawn with a shadow above it',
  },
];
