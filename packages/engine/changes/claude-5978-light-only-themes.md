---
engine: minor
---
The shadcn/ui and Tailwind themes export for a brand that has no Dark mode (#5978). Studio, the plugin, `cli.ts --shadcn --tailwind` and the MCP's `export_theme` refused such a brand, which is what "Start from a color" makes. Each now writes the same files with light values alone: `:root` as before, no `.dark` block, and no `dark` variables in the registry item, so a project keeps any dark colors it already has. The CSS header and the registry item's `docs` say so, the CLI prints it, and `export_theme` returns it as `note`. A brand with Dark on writes the same bytes as before.
