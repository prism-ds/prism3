## (2026-12-22) — Update file offers a set whose plan changed under the same engine version (#5879)

**What changed.** Each entry in the as-built record now names the plugin build that wrote it (`build`, a hash of
`PRISM3_BUILD`). When another build reads the entry, `dueOf` compares the set's plans even though the version and the
def are the same. A new gate, `lint-older-file-due.ts`, writes the record with the base's code and reads it with the PR's.

**What a diff cannot show.**

- **The issue's guess was wrong.** #5769 needed no revision: it changed five defs, and the record holds a hash of each.
  On `main` a file built before it already reads all five as due. "Not checked" was an older build (#5769's own branch,
  or #5727 before it took #5766) reading a file whose record #5766 had moved to shared data. The issue doesn't say which
  build ran, so that part is inferred.
- **The real gap was beside it.** `ENGINE_VERSION` moves only at a fold, and it had been 0.240.0 for four weeks. In that
  time a change to the projector moved plans with no def, version or revision moving. Every commit since that fold was
  measured: #5672 (Badge) and #5132 (21 sets) were hidden, and later def changes happened to make each set due.
- **It could be permanent.** The quiet re-record writes today's print over the old one for a set that reads current. With
  the plan not compared, that erased the only evidence, and the next fold would have found nothing.
- **The build, not a projector version.** A hand-bumped number is forgotten, and a hash of the projector's source would
  need its own reach list. The build moves on every rebuild, and the cost is one comparison: 1.2 to 1.4 s for every set
  in Node, handing the thread back as it goes, on each opening until a write records the sets again. A review's QuickJS
  run took 15 s; Figma isn't measured.
- **A write during that comparison leaves the unread sets for later.** The re-record after a write printed every set
  the read hadn't reached, in one turn (1.3 s in the review). It now records only sets already compared.
- **The gate holds both directions.** A print that took in the build would have offered every set after every rebuild
  and passed every check, so an unmoved set read due as a Prism3 update now fails too.
- **`record-before-5769.json` is real output** from `91c4923ce`. Regenerating it would remove what it tests.
- **The gate plants a changed plan on every run,** because most PRs move none and would otherwise compare nothing.

No executor file moved, so there is no `EXECUTOR_REVISION` bump. What "not checked yet" should say is with the owner on #5879.
