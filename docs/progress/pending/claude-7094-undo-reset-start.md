## (2027-01-01) — Undo reset after your own write no longer says the file has the pick (#7094)

**What changed.** After a write, **Undo reset** could bring back a brand picked on Start that the file doesn't hold, and
Start's steps then read "The file has your brand" (#6948: any successful write forgets where the brand was loaded from).
An offer a write has left out of the file is now marked, and bringing it back counts as loaded on Start, as the agent's
path does (#6940). Start says the file already has a theme.

**Checked.** Reproduced on `main` first, in `test-start-screen.mjs` §4d, which fails by name without the fix. It needs the
host to have said which components the file holds, as a real one has. Not run in Figma.

Review fix: the mark compared brand ids, which every brand started from a color shares, and covered Undo reset alone. Any
offer standing after a successful write is now marked. §4d holds two color picks, an edit the file never got, and Undo
load.
