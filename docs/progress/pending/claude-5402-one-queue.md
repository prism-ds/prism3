## (2026-12-24) — An agent's `update-file` lists every row the panel's Queue does (#5402)

**What changed.** `update-file`'s check answers `groups` from the same list the Updates drawer draws its rows from (`queueListOf`), and the list gains the rows it never had: Set up file, Theme, and the cover on a file that isn't set up. Its last line names the rows it doesn't run and the command for each.

**What a diff cannot show.** The style guides, the issue's first half, were already fixed with #5410. Its second half was not: a check could say "No sets to check" while the panel listed Theme. Theme is measured against the brand on the panel's screen, as the drawer does, and not against the file's, or a brand nobody has written yet would read as nothing to do.

**Two things that stay as they are.** The command still runs no Theme and no Set up file: each is its own command. And the panel's Specs row also counts components the same run is about to add, which an agent's run doesn't build, so an agent lists those once they are in the file.

**The trap.** The old comparison typed the panel's cover as `null` by hand, so a cover the panel listed and the agent didn't was never seen. The new arms read every row from the panel's own messages, in four files where the rows differ.
