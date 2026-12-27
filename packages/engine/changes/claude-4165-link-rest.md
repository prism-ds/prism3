---
engine: minor
token-contract: breaking
---
A link's resting color is named `rest`, as every other state family names it (#4165, owner decision 2026-12-27). `color.text.link.default`, `color.icon.link.default` and their two `color.inverse.*` twins are now `color.text.link.rest`, `color.icon.link.rest`, `color.inverse.text.link.rest` and `color.inverse.icon.link.rest`, in the token files, the Figma variables, the CSS, the web themes, the agent metadata and the MCP. No color changes, and the old names are gone with no alias. In code, replace `link-default` with `link-rest` in the four color names. In a Figma file, the next update renames the four variables in place, with the hidden ones a second brand adds, so a layer bound to one stays bound. Link and Breadcrumbs take the new names. A brand that saved its own color for a resting link opens with it under the new name. The CLI, the MCP and Studio's import refuse the old name in a brand they are given.

Reader summary:
- `link`, `breadcrumbs`: The resting link colors are now named `link/rest`. No color changes.
