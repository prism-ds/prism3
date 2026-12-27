## (2026-12-22) — Flush icon button is one component with a tone (#5629)

**What changed.** The owner chose C: `flush-icon-button` takes a `tone`, neutral (the default) or primary; destructive is gone. Six hosts nest the neutral tone. The component contract takes a breaking change. Update carries files that hold the three old sets, by a new `combine` entry in `COMPONENT_RENAMES`. No executor code changed, so `EXECUTOR_REVISION` stays.

### The trap, and the rule

The old primary set already holds the id the combined one takes. Update found it by name and gave its 60 members the axis's first value, neutral. So a set under the combined id with no `tone` on it is now read as the old one:

- **Both sets in the file:** the neutral set is renamed in place, so the 117 nested buttons keep their ids. The primary one steps aside as `flush-icon-button-primary`, and its placed instances are swapped onto `tone=primary` once those members exist.
- **Only primary:** it is updated in place, its members landing on `tone=primary`.

### Why instances move, not variants

The research comment pictured moving each old variant into the combined set. That keeps library links only if Figma keeps a variant's key when it changes set, which nobody has measured. It also risks the icon: the host rewrites a component property's id when it combines (`children#103:19` became `children#103:21`, 2026-07-08), and an instance's icon is stored under that id. A swap is the host's own operation, and #3392 already uses it. Each instance's icon is read before anything moves and written back where it differs, because an instance nested in a placed card is never swapped itself: it follows its main, and its own icon sat under the old property id.

The cost is in other files: a primary button in a file that uses the library stays on the old set, working and deprecated, until someone swaps it.

### Kept, never removed

Both old sets stay, marked deprecated. The mark is also how the next check knows the work is done, so a set with an instance that would not move is left unmarked and tried again. An instance whose variant was edited by hand stays, unless hand edits are overwritten: the new variant does not look like it.

### Traps for whoever re-verifies

- `pageViews` re-spaces a page only when every Prism3 set on it is one the update reads. The two old sets have no target, so the Icon button page would have stopped re-spacing for good, just as the combined set doubled in size. `pageOldSets` names them.
- A Toast updated without the flush icon button found the id in the file, on the old primary set, and would have been written with no close button. It is refused by name instead.
- A file from before #5391 keeps its sets on the old Flush Icon Button page. The move names sets, so its entry lists all of the old names, with `home` saying where they go.
- A file that holds only the destructive set has no target for this component, so nothing marks that set. It keeps working.

### Sizes

One rule for both tones: small and large can go off. A size a host nests is kept in the tone that host fixes, so medium alone is 80 members of 120. Lists saved under the old ids are still read.

### Left behind, and built twice (review of b34712ab)

Two ways a placed button was stranded without a word. `asideMembers` dropped every old variant the plan had no match for, so a size turned off, or a designer's own variant, left its buttons uncounted, and the set's deprecated mark then read as done for good. It now returns every variant; a marked set is skipped only while nothing on it can move. And `prebuildDependencies` did not know the earlier id, so adding Toast built a second set beside `flush-icon-button-neutral`, which the next check then passed over. It now stops before building. A moved button's size is put back only when it differs from its own old variant.

### Floors

`test-canvas-furniture.ts` runs its per-set checks on two fewer sets, so its floor drops from 741 to 738. The catalog projects 5,188 members, 60 fewer, and `icon-slots.json` holds 62 slots, two fewer.
