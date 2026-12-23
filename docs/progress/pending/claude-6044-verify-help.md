## (2026-12-23) — `verify.ts --help` prints the usage, and `draw.ts` refuses a flag (#6044)

**What was left.** #6154 already made `verify.ts` refuse a flag it doesn't know, before anything runs. That covered the damage in #6044, a mistyped flag starting every gate, but `--help` was refused too, with only a list of flag names. `--help` and `-h` now print what the file takes and exit 0. They win over any other argument, so `--help --list` prints the usage.

`tools/docs-sheets/draw.ts` took its first argument as the output folder whatever it was, so `--help` made a folder of that name and drew into it. It now prints its usage for `--help` and refuses any other flag by name.

**One source for the flags.** The usage lines and the known flags are one table in `verify.ts`, so a flag can't be accepted without a line in `--help`. The test writes its own list of flags instead of reading that table.

No emitted token moves. `docs/public/reference/commands.json` gains the flag and the new header line. No engine version change: under `packages/engine/` only the test and its arm registry moved.
