## (2026-12-27) — Theme writes only what differs (#6595)

**What changed.** Theme hands its variable writers a port that looks at what the file holds before each write (`write-differs.ts`), and asks each text style whether it holds its row already. On the stand-in, the default brand's theme written again with nothing changed goes from 19,357 writes to 107, and with one color changed to 126. Reads stay level, 285,307 before and 285,474 after, because matching each variable to its collection now asks the collection for its id once.

**Why Theme and not the check.** The check before writing reads about 1.7 million times on a full file, and nearly all of that is the protection of a person's edits. Its one cheap saving, reading the variables' names once a check, is about 9% and is left as a proposal on #6595. Theme's writes were all waste.

**A plain value under a link.** The writers set a linked variable's plain value first and link it in a later pass, since the target may not exist yet. Comparing each write alone would therefore still write both, 6,832 of them. The port knows the planned links, so it leaves the plain value out when the variable already links to the one variable the later pass would find. Any other link still takes the plain value first. That keeps two links that change places from meeting in a loop, and keeps a link whose target is gone ending plain and named.

**Tried and dropped.** The comparison inside the writers cost the agent paste its headroom: those scripts carry the same writers under a 45,000-character ceiling. In the port, the paste is unchanged and still writes everything.

**With #6074.** It notes each value as it is set, in the same step, and reads it back from the variable. A write left out here still passes that note, holding the value just read, so another window's change is neither hidden nor taken for this window's. The variable writers have no call to merge.

**Traps.** The stand-in has no `getNodeByIdAsync` unless a test gives it one. Without it the check seems to read 900,000 more names than it does in Figma (`readReactions` searches the set instead). `write-styles.ts` belongs to the executor, so shadows and gradients can't change here without moving `EXECUTOR_REVISION`. Nothing here ran in Figma.
