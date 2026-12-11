## (2026-12-01) — A paste write step carries only the ledger records it reads, and every uncut paste script keeps 2,000 characters of headroom (#4749)

#4749 reported the MCP paste path's motion variables script at 44,992 characters against its 45,000 ceiling. Measured
on main (`f2130b49`) and on main merged with #4746's head, that is not where the risk was.

### What the measurement showed

- **44,992 was a packed slice.** It was `color create 3/4` (`ref-legacy-redesign`), which the size arm reported as the
  largest script. The generator fills each slice of a sliced pass as close to the ceiling as it goes, so growth there
  adds a slice and never throws. With no ledger, the motion variables script kept about 5,900 characters, and the
  tightest uncut script was the house brand's font script at 3,361.
- **The overflow #4746 hit was the ledger run.** Recording the host's message in #4746 put the `ledger` section's
  `motion presets` script at 45,008 characters. On a host that refuses shared plugin data, the merged ledger is baked
  into every script. Most of it is the persisted brand on the root (599 to 2,873 characters, by brand), plus every
  collection's stamps (about 2,200).
- **Main already failed there.** A second ledger-mode run (`plan.ts --ledger`) of the house brand threw: its font
  script was 46,721 characters. The ledger run of `ref-legacy-redesign` threw on motion presets at 45,431. The suite's
  `ledger` section bakes the ledger only into the pre-flight scripts it runs, and only for aurora, so no arm saw it.

### The change

- **`mcp-paste.ts`: a write step carries the records it reads, and no others** (`ledgerFor`). A write step reads no
  root record: the persisted brand is read by the pre-flight (its legacy presumption) and the read-back, and both still
  carry the whole ledger. A write step reads a collection's stamps only for a collection it writes (`upsertCollection` →
  `ownedModeIds`, `reconcileModes`). So the float, color, font and motion steps carry the records of the collections
  they name, plus any name `COLLECTION_RENAMES` moves to one of them. The styles, grid, text and persist steps carry
  an empty ledger. `mcp-steps.ts` and every bundle are unchanged, so what a step writes is unchanged too. The merged ledger is
  also unchanged: a step returns its own writes, and `report.ts` merges them over the ledger it baked (seeded).
- **Why not split the motion step, as the issue suggested.** Splitting the presets like the float aliases was built
  first. Once the ledger was narrowed, it was not needed: one presets script keeps 3,691 characters with a ledger. The
  font script, the tightest, cannot be split (its aliases cross its two collections), so only the ledger lever reaches
  it. The split was dropped as the larger change for no gain.
- **`test-mcp-paste.ts` `headroom`** holds every script the generator cannot cut to `HEADROOM_MARGIN` (2,000) under a
  `PASTE_CEILING` (45,000) stated in the test, on every example brand, with no ledger and with the real ledger a full
  paste on a refusing host leaves. The packed passes are a literal list, and a packed script must also carry its slice
  number. The generator's `SCRIPT_CEILING` is checked against the test's ceiling.
- **`ledger/second run`** pastes a second time with the ledger baked in and a planted mode id in every collection's
  stamp. The stamp is append-only, so the planted id surviving in each step's own returned record shows that the step
  read the record it was carried.

### Numbers

Least headroom of an uncut script, without a ledger / with a ledger. Main before #4746 (`f2130b49`): 3,361 / the build
threw. This branch on that main: 3,361 / 3,018. This branch on main with #4746 (`29ceae70`): 2,946 / 2,603, the house
brand's font script both times.

### Mutations (each from a committed `wip:`, restored with `git reset --hard`)

| Mutation | Fails, by name |
|---|---|
| `runMotion` returns 2,500 more characters | `headroom/<brand>` and `headroom/<brand> (ledger)` on all 8: `SHORT: motion presets 1184` to `1636`. Every `size/<brand>` arm stays green, which is the gap this arm closes |
| Write steps carry the whole ledger again (the fix undone) | `headroom/prism3.design.md (ledger): the scripts could not be built — font variables: … 46721 characters`, the same on `ref-legacy-redesign` (motion presets 45,431), `SHORT` on the other three; `ledger/second run/aurora: … no write step does (26 do …)` |
| Write steps carry no collection records (narrowed too far) | `ledger/second run/aurora: every collection a write step writes keeps its planted stamp … (41 lost: float create 1/2: core; …)` |

### A trap for whoever re-verifies this

The size arm's "largest" is always a packed slice near 45,000, and that is not headroom. Read the `headroom` arm's
`least:` value instead. One read can differ from before: a collection someone renamed by hand to the name of another
collection a step writes reads as unstamped in that step. The pre-flight still reads the whole ledger.
