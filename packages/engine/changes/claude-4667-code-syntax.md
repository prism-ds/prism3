---
engine: minor
---
Every emitted Figma variable whose token the shippable token CSS declares now carries that custom property as its WEB code syntax, `codeSyntax: { "WEB": "var(--pds3-…)" }` under the brand's own root, and Apply Theme writes it with `setVariableCodeSyntax` (#4667). Figma's own MCP hands an agent that name instead of the variable's path. A variable whose token has no shipped property (the Figma-only font cut names, the per-mode grid and fluid sizes, the springs) carries none, pending the owner's call. Every `out/figma/<brand>/*.json` gains the field; no value or name moves.
