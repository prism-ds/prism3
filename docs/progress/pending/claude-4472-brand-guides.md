## (2027-01-01) — Guides and skills for several brands in one file (#4472 phase 3 PR 8)

**What changed.** The theme guide says how to add a brand from a `design.md`, what it brings, what it can't hold, and how to show it in Figma. "Use the
tokens in an app" has a section on `data-brand`. The theme skill covers a second brand with its own `design.md`, in Studio and over the MCP, and the
build skill says how the shadcn/ui and Tailwind themes switch.

**What a diff cannot show.** The theme skill still told an agent to pick an added brand with `[data-theme]`, from before `data-brand` (#5964). It also never said that
`apply-theme` with only the second brand replaces the first. Renaming and removing were already in both guides, so they are linked, not repeated.
