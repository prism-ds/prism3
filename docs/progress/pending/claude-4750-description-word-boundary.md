## (2026-12-02) — The code-name description arms match on a name boundary and the bare name (#4750)

Found in the #4746 fix-delta review. The two arms that hold the owner's #4667 decision, that a variable's
description never carries its own code name, matched a plain substring: `[DESCRIPTION]` in
`packages/tokens/check-code-syntax.mjs`, over every brand's committed emission, and `<brand> description (#4667)` in
`apps/plugin/test-readback-parity.ts`, over the file Apply Theme leaves.

- **What changed.** Each arm now matches the variable's property as `<path with ->`, with or without its leading
  `--`, bounded on both sides by a character no name holds (`[A-Za-z0-9_-]`). The bare kebab name no longer slips
  past, and a longer property that starts with this one (`…-brand-subtle` cited in `…-brand`'s description, 71 such
  pairs in the house brand) no longer trips it. It stays case-sensitive, as custom properties are, per the issue. The
  review suggested case-insensitive; the issue, which scopes the work, says case-sensitive, so this follows the issue.
- **What still counts, and what no longer does.** The stamped WEB code syntax still counts whole, as before.
  `var(--x)` cannot be a substring of `var(--x-strong)`, so that half never had the prefix false positive. Every
  spelling of the variable's own name that was caught before is still caught. The old `--<prop>` substring also
  flagged a few strings that name a different property, such as `foo--pds3-color-brand` and `---pds3-color-brand`.
  Those are no longer flagged, which is intended: they are false positives, not own names (#4774).
- **Independence (docs/34).** Each file writes its matcher out and checks it against cases typed by hand: the bare
  name, the `var(--…)` form, a longer name that starts with this one, and an uppercased spelling. A matcher that
  matched nothing would otherwise pass both arms over clean data.
- **Real descriptions.** All 9,049 emitted variables in 5 brands, and the 4 gated brands' Apply Theme files, still
  pass: no committed description carries its own name in any spelling.
- **Mutations, each failing by name.** A bare-name description planted in the house brand's emission fails
  `[DESCRIPTION] no description carries its variable's own code name … — 1 do`. A bare name appended to the
  description by `writeCodeSyntax` fails `<brand> description (#4667)` on all 4 gated brands; main's arms pass both. A
  longer sibling name (`--pds3-blur-glass-strong`) planted in `pds3/blur/glass`'s description passes `[DESCRIPTION]`,
  where main's matcher fails it. Reverting either matcher to `includes` fails its hand-typed bare-name and
  longer-name cases, by name.
