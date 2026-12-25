# prism3-theme — a brief that comes from somewhere else

Part of the `prism3-theme` skill. Start at [`SKILL.md`](SKILL.md), which says when to read this file.

## Starting from a file facts report

A file facts report (`format` reads `prism3-file-facts/0.x`) is a read-only scan of an existing Figma file: its
variables with every mode's value and alias chain, its styles, and how often each color, font, radius and padding
is used, by layer role. When a report is your brief, read it in this order and write one `#` comment per pick
saying which facts drove it.

1. **Primary.** Look for a chromatic color that roles named for the brand or for actions point at
   (`brand`, `primary`, `action`, `cta`), in the collection's default mode, at rest. Without names, use the most
   button-like fills in the report's paint usage. A status color (success, warning, danger, error, info) or a focus ring
   is not the primary unless nothing else is chromatic. Pin it in OKLCH as `author.md` says.
2. **Accent.** A second brand hue that roles call `accent` or `secondary` goes in `brandColors` as `name: accent`.
   If there's no second brand hue, leave `brandColors` out.
3. **Action palette.** Read where the main action's roles point at rest (`action`, `interactive`, `button` or `cta`
   in the name, not a secondary, ghost or destructive one, and not the white ink on the fill). On the accent, set
   `actionPalette: accent`; on a near-black or gray, `actionPalette: neutral`. On the primary, leave it out.
4. **Families.** Display and title take the family the heading or display roles use; body, label and caption
   take the body family. Skip icon fonts.
5. **Density and radius.** A medium control height near 36px is `compact`, near 44px `comfortable`, near 56px
   `spacious`. `radiusScale` is the medium control corner divided by 4px. Read button and field corners, not
   checkbox or switch corners. Without variables, use the most-used padding and corner in `usage`.
6. **Neutral.** Use the hue and chroma of the grays the file uses.

Then run the compile loop. Say in the prose which picks the report left open, so a reviewer knows what to check.

## Two dialects (know which you're writing)

- **Engine-native** (this skill) — frontmatter that maps 1:1 to the engine's input, as
  above. The direct on-ramp; what you author from a brief.
- **Standard** (a brand-skills / extraction export) — a flat top-level `colors:` hex map +
  structured type/dimension maps + an optional `x-prism3:` levers block. The same CLI
  auto-detects it (a top-level `colors:` map ⇒ standard) and runs a color-role classifier
  to derive the anchors. When you're *starting from an extraction*, keep that shape and add
  an `x-prism3:` block for the levers; run with `--fidelity` to get an observed-vs-generated
  report (which brand values the engine reproduced vs. intentionally regularized).
  **The block reads ten keys only**: `root`, `personality`, `radiusScale`, `typeScale`, `density`,
  `motionTempo`, `actionPalette`, `iconContrast`, `surfaces`, `gradients`. Two of them are spelled
  differently from the engine-native field: `typeScale` sets `typography.typeScale` and `motionTempo`
  sets `motionPersonality.tempo`. **Any other key is skipped**, and the CLI names each one it
  skipped (`x-prism3: ignored unknown setting '<key>'`) while the file still compiles. A lever
  outside these ten needs the engine-native dialect.
