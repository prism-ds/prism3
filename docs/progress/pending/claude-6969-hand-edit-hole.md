## (2026-12-30) — An update keeps an edit its record holds as built, and one on a layer that draws wrong (#6969)

**The issue's reading was one step off.** The 1px ring wasn't seen on 56 variants and missed on 4. It was seen on none: those 56 read as up to date, which a variant with an edit never does. The as-built
record held the ring as built on all 60, and only the 4 whose dot color had changed (#5483) were written, ring and all. In the stand-in, a ring set by hand and then accepted gives exactly the issue's result;
the same ring with the record from before the edit is listed and kept on every variant. How the owner's file came to have such records isn't known: Accept as baseline is the one way found that does it.

**The hole.** Accept records a variant as it stands, so nothing differs from then on. That is right while nothing would write the variant. The next update that writes it, for any reason and on any
layer, wrote the whole plan over the accepted edit, unlisted. It is every component and every field, since it is the record and not the ring that says nothing.

**The ring was a rebind.** The file's earlier version shows it bound to `border-width/hairline` on the variant itself. A rebind is in the record like any value: over a record from before it, all 60 are listed and kept. So here too
the record already held it. That case showed two more ways to lose it, both closed: a newer Prism3 redrawing all 60 from the same plan, where nothing is up to date; and the 56, at the first version that changes every variant.
So another variable or style than the plan names counts wherever the plan hasn't moved, and an update writes down what it learns on the up-to-date variants too (`SetPreview.recorded`).

**What tells such an edit now** (`recorded-edits.ts`), for a variant about to be written: the record says which paths were accepted (`Baseline.accepted`, new, so only from this build on); or a variant that is up to date
holds the same value against its own plan, which an untouched one never does; or it is a plain number or color where the plan binds a variable, and not what the variable comes to. The last is asked only where the plan hasn't
moved. Review caught it asked of any variant marked `UNPROVEN_KEY` too: Capture baseline and an update with no record leave that mark on variants nobody touched, and 24 Tab items read as edited where a later version
bound a field, which Keep then held back.

**The second hole, found on the way.** A layer whose stored color didn't match its variable is damage the update mends (#2379), and every edit on that layer, and on any layer inside it, was taken for damage too. A bound color's
value isn't in the record, so a color fault can't move it, and an edit read there is a person's. Such a variant is still one to update, as #2379 has it, and its row and line now count the edit too: they counted by that state alone.

**Also:** links or a nested component a person changed and accepted made the variant due at the very next check, and were put back.

**What still can't be told:** an edit accepted before this build, a plain value included, on a variant whose plan has moved, where no up-to-date variant of the set holds the same. Nothing in the file tells it from what an older Prism3 drew.

**The trap for whoever re-verifies.** Look at the counts, not only at what is kept: before the fix the 4 count under `update`, with `handEdits` empty. `NOT_A_PERSONS` is what keeps an untouched file quiet: with a nested component's ink left
in, Banner read as edited in a file where that component couldn't take it.
