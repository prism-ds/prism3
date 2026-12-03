---
engine: minor
---
The CLI paste path (the paste payload generator under `packages/engine/`) now writes each variable's WEB code syntax, as Apply Theme has since #4667 (#4741). Its `palette`, `color-create`, `dims-create`, `font-vars` and `motion-vars` payloads call `setVariableCodeSyntax` with the shipped CSS name the write plan's row already carries, so a file themed over MCP hands Figma's own MCP `var(--pds3-…)` rather than a path no stylesheet defines. A variable with no shipped name gets none, a code syntax a designer set is never cleared, and a host refusal is reported by name in the pass's `misses`. Each of these passes also reports `codeSyntax`, the number it stamped. No emission changes, and no pass changes its chunk count.
