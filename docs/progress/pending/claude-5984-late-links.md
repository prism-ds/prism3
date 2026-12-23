## (2026-12-23) — Links Prism3 added after a build are not hand edits (#5984)

**What changed.** Update file no longer reads a property link that Prism3 added after a member was recorded as a hand edit. The check proves each such path: with one or more of the plan's own links left out, the layer reproduces its record (`withLateLinks` in `member-baseline.ts`). A build or an update that adds missing links now stores them in the record as well (`recordLateLinks` in `update-plan.ts`).

**The cause.** Figma can refuse a run of members' property links for longer than the build's 67.5 s of retries (#1664, #1679). The build then records those members without the links. The next build adds them and records only the members it built, so the record stays behind the layer. In Tab.Item the layers that hold a link are the leading icon, the reserve label, the label and the count: the four paths of the live report, on three members next to each other in build order. A test on the shim gives the same 3 variants and 12 edits.

**What was ruled out.** The `icon/size/xs` to `icon/size/2xs` rename keeps the variable's id, and a binding is hashed by its id; large tabs bind `icon/size/sm` anyway. Mixed text, a hidden instance and a pause would not pick out exactly the linked layers. The content row and the underline, which are also bound, were not reported.

**Why the stand-in missed it.** It could already refuse links for a set time (`refuseRefsWindow`). No suite ran the check after such a build.

**For whoever re-verifies.**
- The live cause is inferred from the paths, the members and the reproduction. The JOB 160 file's records still hold the answer: the script on the issue reads whether each one was written without its links.
- A link the plan doesn't make, a link taken off, and any other change on those layers still read as edits, whichever way the member was recorded. One case can't be told apart: on a member recorded without a link, a designer who takes that link off again leaves the layer as recorded.
- The executor is unchanged, so `EXECUTOR_REVISION` stays where it is. The record is stored by the executor's callers, after it returns.
