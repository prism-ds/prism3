---
engine: patch
---
A `design.md` no longer loses a setting without a word (#6059). The reader refuses what it used to drop: text after a closing `}` or `]`, a brace or bracket that never closes, one closed by the wrong character, and a field in braces with no value, each with its line and what to change. Before, `primary: { l: 0.55, c: 0.2, h: 262 }, radiusScale: 2` was read with no `radiusScale`. It reaches the CLI, the MCP server and Studio's import. A trailing comma still reads. `assertBrandSettings` gives a surface with no file access the names, choices and limits the CLI checks, and Studio asks it before an import loads. `brandTheme` still leaves a name it doesn't know alone, so a brand a later build saved opens.
