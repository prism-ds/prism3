---
engine: patch
---
An override on a name the brand has no color for (`overrides.light.text.primry`) is refused by the CLI, the MCP and Studio's import, with the name it may have meant, instead of doing nothing (#6376). So is a field beside an override's `palette` and `step`, and a `step` written without quotes is refused as a number rather than as an unknown step. `brandTheme` still leaves an unknown name alone, so a stored brand opens. No brand's output changes.
