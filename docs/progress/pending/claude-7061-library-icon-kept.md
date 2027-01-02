## (2027-01-01) — A library's icon stays where the file holds one of the same name (#7061)

**What changed.** A set that showed a library's `icon/search` in a file with an `icon/search` of its own had every variant moved to the file's by an update, and nothing said so. The library's now stays, on each variant and as the icon the set starts with, and the result names the icon, how many variants show it, and whether the set starts with it (owner decision, 2027-01-01, A). **Use Prism3's** still puts the file's in: on every variant, or on the ones with no record alone when that is where it was chosen.

**The cause.** The as-built record holds an icon's name and not its id, so the two looked alike: no edit to keep, and the plan's own icon to put in. Recording the key as well would change what every stored record is compared on. So the record is as it was, and the executor asks the instance itself: does it show a component from a library, on a layer where the plan puts an icon?

**Where it is asked.** Of an icon a swap property picks, of one a part is made of (a Tag's close), and of the set's default. A default no variant shows is looked up by its id. Only a layer whose planned icon starts `icon/` counts, so a nested set from a library is handled as before.

**Whatever the library calls it.** The first version asked for the plan's own name, so a library's `icon/find` was lost once Prism3 renamed its `icon/find` to `icon/search`: the record held the old name, and nothing read as an edit (found in review). Any name counts now, and the result gives both. One somebody swapped in themselves is listed as their edit instead, so the result doesn't say Prism3 renamed anything.

**A start that can't be found.** Where no variant shows the set's default and Figma can't find it, it still moves to the file's, since it may be an icon somebody deleted. The result now says so.

**What it doesn't offer.** A set nobody edited shows no choice in Updates, so **Use Prism3's** can't be picked for it. The result says how to take the file's icon: swap it in the set.
