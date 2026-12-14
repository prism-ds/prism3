## (2026-12-13) — prism3-build-ui maps raw values in existing code to roles (#5227)

**What changed.** `prism3-build-ui` gains a section that teaches an agent to
map each hard-coded color, length, duration and font size in existing code to a role. It matches by purpose before
value, reads each candidate's `when_to_use`, `avoid_when`, `sits_on` and `usage_limit`, and only then compares values.
Every value lands in one of four buckets: exact, semantic (ΔE00 ≤ 3, 1px, 20% of a duration), ambiguous and gap.

**Why, and what a diff cannot show.** The worked example is built from the house brand's emitted files, and every
figure in it was measured: each value from `prism3.base.tokens.json` in light mode, each ΔE00 with the engine's own
`deltaE2000`. Measuring corrected the first draft. The pair it named as sharing a value in light mode
(`text.secondary`, `inverse.field.border.rest`) shares it in dark mode too, so the intro uses `border.primary` and
`background.secondary`, which split in dark. The issue's own example, `#6b7280` as text, sits 6.93 from
`text.secondary`: by value, its nearest role is `border.tertiary` (6.23), the trap the section exists for. The color
tolerance borrows the target the Ref Legacy regression reports against. The length and duration tolerances have no
such precedent; the owner approved them on 2026-12-14, with the wording, and decided there is no MCP tool for now. No gate reads the section's advice. `lint-skills` checks the names it
quotes, and the English and voice gates check its prose.
