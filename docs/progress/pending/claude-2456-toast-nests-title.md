## (2026-12-27) — Toast's message is the shared Title, nested (#2456)

**What changed.** Toast nests `Title` (body, small, regular, inverse) where it had a text of its own, in the row `titleRow` builds. The
success check centers on the message's first line by `firstLine`, so the one-line cell it sat in is gone. The `message` property leaves
Figma's panel, because Title isn't exposed (Q-TR7 A); the code prop stays. Nothing carries typed words over: nobody has placed a toast
(owner decision, 2026-12-26).

**No `EXECUTOR_REVISION`.** Both executors already drew a first line through a nested text (#5712). Toast is the first shipped set to
use it.

**An older file.** Update gives both variants the Title in one run and leaves the set's updates on, which #6660 had prevented. A run
stopped at any pause finishes on the next. Update builds no other component, so a file with no Title is told to build it first and
nothing in it changes.

**For whoever checks it again.** `apps/plugin/toast-own-text.ts` is the Toast before this, typed back over today's def. Its plan was
compared with `main`'s when this was written, and the two were the same. The suite for a removed text property (#6660) runs on it,
since the shipped Toast has none now.

**For List item and Banner.** Neither, nor Toast, is offered right to left yet. The first host of Title that is needs `title` in
`RTL_PARTS` (`rtl-plan.ts`), or its text stays left-aligned.
