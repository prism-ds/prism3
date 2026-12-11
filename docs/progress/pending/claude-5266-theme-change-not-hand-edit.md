## (2026-12-10) — Update check: a member read as hand-edited names its fields in the run log (#5266)

#5266 reported Update file flagging Prism3 sets as hand-edited after a theme-only change. The flagged sets were
overwritten before anyone could read them, so this PR does not close it. It makes the next occurrence name its own cause.

### The reproduction, not reproduced

The sequence was rerun in the shim: Theme from an earlier brand, build, check against the new brand before Theme (the
set reads theme-blocked), Theme, check, update in place, check. Button, icon button and flush icon button were checked,
from five earlier brand states, including the owner's own export from before the brand restart. Every state read 0
hand-edited throughout. Across the theme step, no variable id, style name, bound alpha, radius, border width or space
value moved on a recorded node. One defect found on the way is filed as #5272: an instance's `own` and `inst` hashes keep a
bound paint's opacity, which #3527 leaves out of a node's hash.

### What changed

- **A per-field digest beside the hashes.** Each record (`memberAsBuilt`) now holds, per node path, each signature
  field's code and a 3-hex hash of its value: about 5 characters a field: measured in the shim, about 0.45 KB a member for Button and about 1.0 KB for tag. `nodes` and every hash
  compared are unchanged, so no record reads differently and `BASELINE_V` stays at 3. The digest is versioned on its
  own (`FIELDS_V`), since a field's code is its place in `FIELD_KEYS`.
- **One run-log line per flagged path.** When the check flags a member, `[prism3 #5266]` names the set, member and
  path, and then the fields that differ, and says which comparison flagged it (`nodes`, `tint`, `own`, `inst`, `art`).
  The full check and the background pass both log; each line is logged once a session. A record written before this
  says its fields were not recorded. Read only: it moves no state, count or preview hash.
- **No executor change, by owner decision.** Keeping a kept edit's digest would mean changing `finishUpdated`, which
  raises `EXECUTOR_REVISION`. The reach gate then reads all 74 sets as redrawn, because every record gains the digest,
  and every file's next Update would re-apply every member once. Instead, after an update that kept an edit, the next
  line on that path says no recorded field differs, and names the causes that can read that way (a kept
  update, an artwork change, a hash collision) without picking one. New builds and updated members record
  the digest.

`FIELD_KEYS` is typed out, not derived from the lists `signatureOf` walks, so a key the signature gains without an
entry fails `cause/every field listed` by name instead of being logged as an unlisted field.
