## (2026-12-29) — Card row's cards keep their 4:3 shape in Figma (#6882)

**What changed.** Neither executor takes the proportion lock off a nested copy that gets its shape from its component (`keepsMainsLock`, one rule both ship). An update gives the lock back in a file an earlier executor built. `EXECUTOR_REVISION` 119, reaching `card-row` alone; #6859 holds 118, and its entry is written here as it has it, because the record allows no gap.

**Why.** Every node was unlocked before its dimensions were bound, since a locked node keeps only the last of two dimension bindings. A Card row's cards bind neither: the column sets the width and the lock was to set the height. Real Figma had them 540 tall at every width. `aspectLock` is not the fix: it binds a height.

**Every other component was checked by its plans, not by reading.** Image and Skeleton's circle are the only sets with a lock on their own box. Card row is the only one that nests either. Image nests Skeleton's rect, which has no lock.

**Why the update takes the copy's overrides off instead of locking it.** A lock written on the copy is the copy's own. Figma kept Fill on a swapped card, so it may keep a lock too, and a designer's own card would be held to 4:3 in an updated file and not in a new one. Taking overrides off takes all of them, so it happens only where Figma lists nothing but what a build writes. Otherwise the copy is locked at the width it has.

**The trap.** The update's hand-edit check does not compare a nested copy's height, so a height somebody gave a card in the set reads as untouched. It does not compare a lock either. The repair therefore asks that the card have no lock and still be exactly as tall as its component, which is what the release left behind. So a copy this repair had to lock directly keeps that shape if its component's ratio later changes.

**The stand-in.** It gave a filled copy its main's lock whether or not the copy had been released, so the defect passed. A copy now reads its main's lock until it is locked or released itself, and a released one keeps its main's height. Image measured 1px tall there and now measures 540. A combine also wrote the main's paint onto its copies, which listed as an override no host has.

**Not done.** A card switched to another Image shape in an older file stays 540 tall: nothing is lost, but it is not repaired. A placed Card row whose cards somebody already changed holds its own copies of them, which nothing in the set reaches (Q6855.1). Not yet seen in real Figma: whether `removeOverrides` takes the release off. If it does not, the copy is locked instead.
