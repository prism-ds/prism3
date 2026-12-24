## (2026-12-23) — Two people can't run Prism3 on one file at once, and a set that was damaged that way can be mended (#5894)

**What changed.** Prism3 allowed one write at a time, but only inside one plugin window. Two people with it open on one file
could both run Update file, and each added the same missing variant. Figma then can't read the set's properties, and Prism3
refused every later update of it. Now a write also puts a claim in the file (`run-claim.ts`), and another window refuses its
own write and says who has it. A set already holding a variant twice is mended by Update file.

**What a diff can't show.**

- **The claim narrows the gap and can't close it.** Plugin data has no compare-and-swap. A run writes its claim, waits a
  second and reads it back, so of two that start together the last to land wins on both sides. The second window can start
  until it sees the first claim, and its own takes as long again to arrive, so a second covers a delay of half a second each
  way. With a longer one, or someone offline, both can still run. An update reads the claim again before its first write and at
  each set, and stops. Reading the set again just before each variant is added needs the executor, so it waits for the executor
  slot (#5727).
- **A step straight after another doesn't wait, because the claim is still there.** It stays for 1.2 seconds after each write.
  Cleared at once, it left a gap between two steps of a run in which someone else could start, and the next step didn't look.
  So the other person can be refused for about a second after a run ends, or up to a minute if the first window is hidden.
- **The other machine's clock isn't trusted.** A window calls a claim dead once it has seen it unchanged for two and a half
  minutes on its own clock. That long, because a hidden Figma window runs a timer up to a minute late. A claim over ten
  minutes old is passed over at once, so yesterday's crash holds nobody up today.
- **A check claims nothing.** An agent's dry run goes through the same guard, but writing to the file there would break the
  promise that a check writes nothing.
- **Which of two variants may be removed.** Only one built from the same plan as its twin, still exactly as recorded,
  recorded as its twin was, and the same in what no record holds: rotation, blend mode, annotations, locks, links, size and so on
  (`restOf`). A difference there can't say which of the two was changed, so the set is refused and both stay. A paint and nested text
  are held in part, so they're compared by layer: where only one copy was edited, a difference on the layers its record shows
  edited is that edit, and it stays. A variant renamed by hand onto another's name is unedited too, but its record isn't its twin's,
  so the set is refused as before. When only one of the two was edited, that one stays.
- **The mend is all that run does to the set.** Figma can't list the set's properties until the extra variant is gone, so
  the check can't say what else the update would change. The next run does the rest, and the set stays due until then.
- **So a size the brand turned off waits a run too.** The size removal (#5556) goes through every set after the writes, and
  would have marked that size's variants retired on a set the run had only mended.
- **A refused build never answered its panel.** The guard read the reply channel as the last argument, and a build passes its
  options last, so it threw instead (the audit's finding 14 on #5484). A build refused by another window would have done the
  same, so the channel is found by what it is.
- **Two whole sets of one name are still refused,** with the words that ask someone to remove the extra one.
- **A run no longer starts in the turn it is asked for,** since the claim is read back first. Set up file read whether the
  cover was held from a variable reset by then, so that is now read as it is asked for. A Stop, for an update or for style guides, is cleared there too: cleared as the
  run started, it lost one pressed during the wait. An
  action that reads module state as it starts has to take it as an argument.
- **Four suites with a fake clock now know the claim's timers.** They ran every timer on one clock, so the claim's
  refresh counted as the run's own waiting. No bound moved.
- **A suite that reads the file as a run ends finds the claim still there.** Two did, and leave it out by name, as they do the
  agent link's keys.
