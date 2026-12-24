---
engine: patch
---
`assertBrandSettings` gives a surface with no file access the names, choices and limits the CLI checks against the schema (#6059). Studio asks it before an import loads, so a misspelled setting in a `design.md` is refused with its line and the name it may have meant, instead of importing and doing nothing. `brandTheme` still leaves a name it doesn't know alone, so a brand a later build saved opens.
