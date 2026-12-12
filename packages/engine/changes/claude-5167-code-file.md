---
engine: minor
---
The Figma bridge's `figma_run` can read a `run-code` script from a file (#5167): with `codeFile`, a path under the save root (`--save-root`), the bridge reads the file and sends its text as `args.code`, unchanged. Both `args.code` and `codeFile`, or neither, is refused, and so are `..`, paths outside the root, symbolic links, a file with another hard link, a missing file, a file over 1,048,576 bytes and a file that isn't UTF-8, before the command runs. The agent reference lists the new argument.
