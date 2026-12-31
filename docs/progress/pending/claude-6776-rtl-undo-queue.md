## (2026-12-31) — A reset takes its right-to-left ticks out of the file's queue (#6776)

**What changed.** A reset, or an undo, that takes a right-to-left set off the brand's list also takes it out of the
file's add queue, and Undo reset puts back what that reset took.

**Why / what a diff cannot show.** Only what the change itself took off the list is removed, not every queued set the
brand doesn't list: the queue is the file's, and a teammate's or an agent's entry for a brand not yet saved is theirs.
Nothing in a file is changed or removed.
