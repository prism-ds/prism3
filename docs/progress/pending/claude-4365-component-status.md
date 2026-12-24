## (2026-12-23) — A component's status, and when a sheet of it is out of date (#4365, PR 2 of 3)

**What it adds.** Read-only, and called by nothing until PR 3:
- `component-records.ts` reads Prism3's stamps and as-built records off a component, with the update check's own reading of a variant and of a hand edit (`readMember`, `editsLeft`), so a sheet and Update file can't disagree. `editsLeft` is lifted out of `dryRunSet`: links Prism3 added late, damaged parts and links to a deleted variant are nobody's edit in either.
- `component-status.ts` lays what was read against the definition and the records, and gives a status and one fingerprint for each block. It is pure, so either thread can run it.

**Why both the records and a comparison.** A comparison finds the exact old and new value and can't say who changed it. A record says a layer was edited and can't say from what. "Matches" needs every variant stamped, recorded and unedited, none older or missing, and no value that differs. Anything short of that is "can't tell", with why.

**The brand.** The definition is resolved for the file's own brand. An unedited Button in the house brand matches that way, and differs in 13 values from the plain definition.

**A library component is never laid against this file's brand.** The settings it was built with are in the library. Nor against its own records, which hold each variable by an id that is another one here. So it reads "can't tell", even where the records travel, until ids can be matched across files. It never reads "edited", "older" or "no definition". `RECORDS_TRAVEL` stays false until the live check on #4365 is back.

**Traps.**
- An update that accepts a hand edit records it as built, so the stamp and the record both say nothing is wrong. The comparison is what finds it, and it is reported as unexplained, not as anyone's edit.
- A missing variant can be one a person deleted or one a newer definition added. It is "can't tell" unless other variants are older.
- "Matches" means every value listed was compared. A change inside a nested component, an added property and every outline of a drawing are compared. A layer's rotation and blend mode aren't read, so the line under the status says so.
- Variable and node ids differ between a library and a file that uses it, so the fingerprint leaves them out.

**The words** are only in `STATUS_WORDS`. The five statuses are approved (Q4365.6 A); the reasons under "Can't tell" are DRAFT.
