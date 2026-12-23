## (2026-12-23) — Edits made after an update that didn't finish are kept (#5891)

**What changed.** An update marks every variant it will write before its first write, so its own half-finished work isn't
read as hand edits (#3797). The mark hid a designer's later edits too, and the next run overwrote them. Each marked variant
now also carries a record of how the update left it (`LEFT_KEY`, `member-baseline.ts`). Anything that differs from that
record is a hand edit: counted by the check, and kept with Keep. The rule was in two places and is now one, `editsOn`.

**What a diff can't show.**

- **A stop and a close differ.** After a stop the plugin is still running, so every unfinished variant is recorded as it
  stands. A close gives no such moment, so the record is also written just before the build's pass, and it covers each
  variant the build hadn't reached.
- **The build's own mark is what ends the trust.** The build marks a variant just before it first writes to it, and so
  replaces the update's mark. The update's mark starts with a space, which `JSON.parse` ignores and the build's lacks. So
  the executor needs no change, and an older plugin reads either mark as it always did.
- **A record is only taken where the build has written.** A variant the build never reached keeps the record from before
  its pass, even after a stop. Taken again, it would hold an edit made while the run went on as the update's own.
- **A kept edit is compared with what it was made over.** Before a variant is marked again, each newly kept path takes its
  as-built hashes from the unfinished run's record (`keepOverLeft`). So a layer that run added has something to differ from,
  a second stop still reads the first one's edits, and an edit that is undone stops reading as one.
- **What still can't be told:** a change to an existing layer of a variant the build was part-way through when Figma
  closed. Reading every difference there as an edit would keep the update's own half-written layers for good, which is
  #3797. So those variants are named in the check and on the set's row, before anyone confirms. A layer that neither the
  record nor the plan has is still counted as the designer's.
- **The cost** is one more read of each variant an update writes, before its build pass, and a second record on each until
  it finishes.
