## (2026-12-14) — Earlier as-built records are upgraded where a node is proven unedited, so their false hand edits clear (#5389)

An audit of a real brand library found members whose as-built records predate #3474. They hold whole hashes only, no
`own`, `tint`, `inst` or field digest. Nothing ever upgraded such a record. A restamp left it as it was, and an update
kept the old hash on every node it kept. So a theme that moved a bound wash's opacity, or a nested set rewritten under
a member, read as a hand edit on every check, and the flags never cleared. Part of #4992.

**The three edits the owner didn't make came from no update.** Each value was checked against the plan at all 46
engine versions since 2026-10-05:
- Button Group inline: the root is VERTICAL MIN/MIN and items MAX/CENTER at every version, never counter CENTER or
  primary CENTER.
- Search Field control: SPACE_BETWEEN/CENTER at every version, never primary MIN.
- Icon Button icon: icon/size/sm, md or lg, never xs.

The executor writes alignment only from the plan (`write-components.ts`), and it skips every field of a node it keeps
as a hand edit. So no Update wrote those values, and the records did not go stale under an update's own write.

**The upgrade** (`member-baseline.ts`, `upgradeRecord`), path by path. A path in an earlier format, with no field
digest under this `FIELDS_V`, takes the host's hashes now only where the node is proven as recorded:
- the check's own comparison passes, or
- the whole hash is reproduced with only the node's bound paints' opacities changed (`tintProven`: each at 0 to 1 in
  0.01 steps, two paints at most).

Every other path keeps its record exactly, so it stays flagged. The search widens a 32-bit hash's chance of a false
proof on a searched node to about one in 400,000.

**Where it's read and where it's stored:**
- The check reads each record through `upgradeRecord` in memory and writes nothing.
- Update stores the upgrade on every member of every set it read, except one it leaves off or refuses, before its
  first write. That's before any nested set is written, so a nested set Update rewrites in the same run is no hand edit
  on the members that nest it.
- Restamp and capture-baseline store it too.

**What this can't clear:** an instance whose nested main has already moved. Its whole hash can't be reproduced,
because the record holds no copy of what the main handed it. It stays flagged until it is overwritten or accepted. The
owner is overwriting the audited sets.

**A kept path keeps its field digest** (`finishUpdated`). An update that kept a hand edit recorded the edited node's
digest as built, so the next check said "no recorded field differs" where it should have named the field. It now keeps
the recorded digest, or none on an earlier record.

`EXECUTOR_REVISION` 81 → 82 for the `finishUpdated` change, and it reaches no set (`executor-reach.json`: `[]`). No new
user-visible string.

**Mutations,** each after a `wip:` commit and reset after, each failing by name:
- `tintProven` proving nothing: `#5389/tint`;
- `upgradeRecord` proving every path: `#5389/real edit`;
- the check storing what it reads: `#5389/check writes nothing`;
- `captureSet`'s upgrade dropped: `#5389/capture stores`;
- Update's pre-pass dropped: `#5389/nested`;
- `finishUpdated`'s record write dropped: `#5389/update wrote it`, `#5389/overwritten`;
- its digest keep dropped: `#5389/kept names its field`.
