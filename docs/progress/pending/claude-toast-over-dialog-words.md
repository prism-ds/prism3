## (2026-12-26) — A toast while a dialog is open, and one shared status region, on the component pages (#6035, #3943)

**What changed.** The Toast and Dialog pages say how a toast shows above an open dialog's scrim; Switch row, Code input,
Progress, Skeleton and Spinner send announcements to the app's one shared status region. Every page that names that region (those, Badge, Counter,
Number input, Password field, Search field) says to use the dialog's message region while a modal dialog is open. Words
only, DRAFT.

**What a diff cannot show.** A manual popover left open inside a closed dialog reopens *under* the dialog's scrim
(Chromium), so the rule says to hide it on close. A toast left outside a modal dialog can draw on top and still be
silent and dead. `anatomy.codeOnly` text was left alone: no component page shows it, and it is in the plan digest, so
editing it would mark built sets out of date with nothing drawn changed. Some of those entries still describe one page
region, or a component's own.
A usage panel quotes the first sentence of each accessibility line, so changing that sentence offers every file with the
panel an update: add to such a line after its first sentence.
