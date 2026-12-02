## (2026-12-02) — The paste ledger's rename-source carriage is tested, and a hand-renamed collection's over-claimed modes are written down (#4770)

The #4767 review of #4749 found two gaps in `ledgerFor` (`apps/plugin/mcp-paste.ts`), which gives each paste write step
only the ledger records it reads.

**The rename-source carriage now has a test.** `ledgerFor` also carries a record stamped under a name that
`COLLECTION_RENAMES` moves onto a collection the step writes. Today that name is `color.appearance`, the collection's
name before #1148. With the carriage removed, every test still passed. The carriage was kept rather than deleted,
because a ledger is a record kept outside the file. Nothing bounds how long ago a file it describes was last themed, so
showing that no ledger predates #1148 would be a claim about other people's files. The new
`test-mcp-paste.ts` arm, `ledger/rename source`, renames the stamped `color` collection back to `color.appearance`,
records it in the baked ledger under that name with a planted mode id, and runs a second paste. The rename pass moves the
collection back to `color`, and every step that stamps it must return a stamp that still holds the planted id. A premise
assertion fails if the rename map has no entry onto a collection a step writes. At that point the carriage would be dead
code, and the arm says to delete both.

| Mutation | Fails by name |
|---|---|
| `ledgerFor`'s closure over `renames` never runs | `ledger/rename source/aurora: the step that writes 'color' keeps the stamp recorded under 'color.appearance' (12 step(s) stamped it; 12 read it as unstamped: palette 1/2, palette 2/2, color create 1/6)` |

**The hand-rename case over-claims modes, and no guard is needed.** Ledger mode is for a host that refuses shared plugin
data. If someone hand-renames one engine collection onto another engine collection's name, the step that writes that
name reads the collection as unstamped. `stampOwnedModes` then seeds the stamp with every mode the collection holds,
including a designer's, and `mergeLedgers` unions the seed into the merged ledger. No mode is duplicated or removed,
because `claimModes` matches by name. Nothing acts on the over-claim. Within a ledger, the paste steps (pre-flight,
read-back, cleanup) read a stamp only as present or absent, and they read the whole ledger, where the collection is
still stamped under its old name. The one presence read inside a write step is the motion retype
(`replacesOnRetype`). It reads the stamp as absent here, so it refuses to replace a variable rather than replacing it,
which is the safe side.
The opt-in mode prune is the only reader of mode ids. It runs in the plugin and reads the stamp on the live collection
(`main.ts`, `ownedModeIds`), never a ledger. A guard would change nothing anyone sees, so none was added. The
`ledgerFor` comment now says this.

### Correction to (2026-12-01) — A paste write step carries only the ledger records it reads, and every uncut paste script keeps 2,000 characters of headroom (#4749)

That entry's trap says a collection someone renamed by hand to the name of another collection a step writes "reads as
unstamped in that step". It does more than that: the step's stamp then marks every mode the collection holds as the
engine's, as described above. That stamp exists only in the ledger, and no reader of a ledger reads the mode ids.
