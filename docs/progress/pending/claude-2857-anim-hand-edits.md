## (2026-12-07) — Animation styles: hand edits kept, a stranger's same-named style left alone (#2857 B part 3)

Owner decision Q-MF4 A on #2857 (2026-12-07): a hand-edited animation style is kept and reported, and an unmarked
style with the same name is never taken over. Before this, every Apply Theme (and Update file with Theme queued)
removed and re-added every entry of every style whose name matched a row, and stamped Prism3's mark on it. A designer's
edit vanished with no word, and a team's own style under the exact name was taken over. Only the former-name rename
path read the mark (#4777).

### The record

`applyAnimationStylesPlan` (`apps/plugin/src/write-animation-styles.ts`) now leaves a record on each style it writes,
under `prism3/animation-written` in shared plugin data beside the mark: `entriesPrint`, every entry's `props` in order,
key-sorted (`canon`). It is read off the host after the write, never computed from the plan, for `member-baseline.ts`'s
reason (docs/34 shape 11): a record built from the plan agrees with any plan and sees no hand edit. A binding enters as
its alias id, so a theme change that moves a variable's value moves nothing in the record. Entry ids and names are left
out: an id a host may mint afresh would make every style read as edited, and the name is a label (#4690).

### The three cases

- **Marked, record matches:** Prism3's, rewritten as before. A brand change moves the plan, not the record.
- **Marked, record differs:** a hand edit. The whole style is kept (entries, description, not-carried list) and named
  in `kept`.
- **Marked, no record:** written before this build. Rewritten and recorded, the posture Q113 A and #2865's description
  record take.
- **Unmarked under a row's name:** someone else's. Left exactly as it is, named in `theirs`, and no second style is made
  under that name. Where a file holds two styles under one name, the marked one is the one Prism3 writes.

Only the entries are compared. A designer's description edit alone is still replaced, as before.

### The summary

`animationStylesLeftNotes` gives Apply Theme's summary one item per line (DRAFT copy, listed in the PR):
"Kept your edits to N animation styles: …. Prism3 didn't rewrite them." and, per stranger's style, the first three
named, "‹name›: a style of yours already has this name, so Prism3 left it alone." `kept` and `theirs` also join the
agent link's data report.

### Tests and mutations

`apps/plugin/test-write-animation-styles.ts` adds eight Q-MF4 assertions, every name and line typed by hand: an untouched style
rewritten after a brand change (Dialog/enter/panel's delays 0s then 0.4s on a file with no preset variables); a
hand-re-timed Toast/enter kept, named, and still kept on the next run; an unmarked Toast/enter left alone with no twin;
a marked, unrecorded style rewritten and recorded; and the lines' plural and overflow forms. Three mutations fail by
name: the record ignored, the unmarked check dropped, and the kept line dropped.

### Not covered

Whether real Figma reads an entry's `props` back the same way across sessions is unchecked. If it does not, every style
reads as hand-edited: safe, since each is kept and reported, but noisy. The Mac check in the PR pins it. The executor
walk (`lint-executor-revision`) does not reach this file, so `EXECUTOR_REVISION` is unchanged.
