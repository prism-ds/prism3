## (2026-12-23) — A release moves each contract number once, and a pull request declares the class (#5976)

**What changed.** A pull request no longer takes `CONTRACT_VERSION` or `COMPONENT_CONTRACT_VERSION` (owner decision,
2026-12-23, choice 2 B). It runs `--accept` and adds `token-contract:` or `component-contract:` to its change note, with
`fix`, `additive` or `breaking`. The fold raises each number once, by the highest class.

- **The check.** `lint-contract-version.ts` fails, by name, a class lower than the change, a class for nothing, a number
  raised in a pull request, and a fold whose number isn't exactly the next one. It also checks the whole release, from the
  last fold to this one, so no single note is trusted for it.
- **The hidden reader.** A token rename records the contract number that retired the name, and the variable renames sort by
  it. A new one now holds a placeholder until the fold. Sorting threw on anything but a number, so `rename-map.ts` reads the
  placeholder as the newest.
- **Files built between two releases** need nothing: a contract change always comes with an engine bump, the export carries
  its build identity, and the record on a built component never held a contract number (`docs/30`).
- **Open pull requests.** Six had raised the component number: #5854, #5856, #5864, #5871, #5905 and #5935. The check lists
  them, and the number each one took still counts if it's free. If `main` took their number first, the message says how to declare the class instead.

**Left.** `TOOK_A_NUMBER` goes when those six have merged. `COMPONENT_SCHEMA_VERSION` is the published format, so a pull
request still raises it.
