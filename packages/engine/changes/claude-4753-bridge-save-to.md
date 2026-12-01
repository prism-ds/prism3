---
engine: minor
---
The Figma bridge's `figma_run` can save its result to a file (#4753): with `saveTo`, the bridge writes the result envelope under the directory it was started with (`--save-root`) and answers with a short envelope of the path, byte length, hash and the result's number, boolean and null fields (never a string). Paths outside that directory, `..`, symbolic links, and an existing file without `overwrite: true` are refused before the command runs. The agent reference lists the two new arguments.
