## (2026-12-27) — Removing a text property no longer reads as somebody's edit (#6660)

**What changed.** When a new version of a component drops one of its text properties, Update file finishes in one run and lists no
edit. Before, it wrote none of the affected variants, said each "changed while the update was running", and listed the text as
edited by hand the next time. Where the plan replaced that layer too, the second run turned the set's updates off.

**Why.** While a property drives a text, the words are the property's, and no hash of the layer holds them. When the property goes,
the words are the layer's own again and start to count. Three readers took that for a person's edit:

- **The look across the set's own writes** (`acrossSetWrites`). Where this run removed the property, the layer is now compared with how it
  read before with its words counted (`freedIn`).
- **The read of each placed copy** (`stillSays`), before its variant is written. Only a set whose content an update carries over asks
  it, so the issue didn't show it. What Figma does with words typed through a property it then deletes isn't measured, so both
  answers count as Prism3's: the words the copy showed, and the property's default.
- **The record of a variant the update leaves**, because of an edit in a layer it rebuilds. It loses the property with the rest of
  the set, so its message was listed beside the real edit. `recordLinks` updates the record in the same turn the property goes.

**Compared, not left out.** The issue suggested leaving the words out. Then words somebody types between the property going and the
variant's turn are overwritten without a word. `typed meanwhile/…` fails on that version. For the same reason `recordLinks` works out
the new hashes from the read taken before, never from the layer as it is now.

**No `EXECUTOR_REVISION`.** The first version changed `run-edits.ts`, which the executor imports, so the lint asked for one. The
executor runs none of this and draws nothing differently, so it sits in `freed-words.ts`, which the executor doesn't reach.

**The stand-in was wrong.** After a text property was deleted, its texts went on sharing one set of words in `component-shim.ts`, so
writing one variant changed the others, and Update read that as an edit too. Each now keeps its own words.

**For whoever checks it again.** A default somebody changed on Prism3's own property isn't kept when that property is removed: the
words go to the plan's, as an ordinary update already does. Before, the fault above happened to protect them. Nothing in the file says whether
such a default is a person's or an older Prism3's, so it is a question on the PR.
