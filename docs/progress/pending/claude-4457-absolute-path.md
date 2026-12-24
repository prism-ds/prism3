## (2026-12-24) — Building the plugin as root no longer fails on harmless code (#4457)

**What changed.** The plugin build refuses a bundle that holds the builder's home directory. It looked for the name anywhere, so on a machine whose home is `/root` the minified division `z/root` read as a leak. It now counts only where a path could stand.

**Why it matters.** Cloud lanes build as root. CI's home is `/home/runner`, so CI never saw it, and #3998 got past it by renaming a variable.

**What it gives up.** A home directory, or the build folder's own path, written straight after a letter, digit, `)` or `]` isn't caught, unless that letter ends an escape such as `\n`. The build stamp, the leak this was written for (#1117), sits inside quotes. Homes under `/home/` and `/Users/` are still caught anywhere by the check on their shape, which hasn't changed.
