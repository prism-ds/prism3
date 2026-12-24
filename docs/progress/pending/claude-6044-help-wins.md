## (2026-12-23) — `verify.ts --help` prints the usage beside a mistyped flag or gate id too (#6044)

The entry for #6221 says `--help` wins over any other argument. It didn't win over a mistake: `verify.ts --help --lst` and `verify.ts --help no-such-gate` were refused by name with no usage. Nothing ran, so it did no harm, but that is when a reader most needs the usage. The review of #6221 found it. The check for `--help` now comes before the refusals, and the test tries both.

No emitted token moves and no engine version change.
