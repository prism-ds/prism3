## (2026-12-31) — An update keeps the words somebody typed over a label (#6417)

**What changed.** Update file no longer puts back a text or on/off default that isn't the one Prism3 last wrote on that property. The check, the set's row, the result and the receipt each say it was kept.

**It is the default, not the layer.** In Figma a text layer linked to a set's text property shows that property's default, and typing in the layer changes the default (measured for #1567), so one typed label changes every variant that shows it. The loss was one line in
`update-plan.ts`: every default that wasn't the plan's was listed to write back. The stand-in already behaves as Figma does here, so the test types into a layer.

**Whose a default is** comes from a new record on the set, `madeDefaults`, by the property's id: what Prism3 last wrote. The same as recorded: Prism3's, and it moves with a new version. Another: somebody's, kept. Nothing recorded: nobody can say, so it is kept and named as that.
A `keep` entry in the ledger is the one exception, since it says what Prism3's default used to be (Search field's `label`, #5577).

**The verify has to know too.** Every variant's text shows the default, so with only the write stopped, the result said 45 fields still differed and called the run one to check. The plan a variant is compared with now says the words the set keeps (`withWords`), in the check, the verify and Capture baseline. It is still compared, so a variant that shows other words than its set is still found.

**Where the property goes, the set waits.** Toast, List item and Banner dropped the text property behind their own words (#2456), and the words typed there went with it, on Keep and Overwrite alike. The review of this PR found it. Nothing in the new set can hold them unasked, so the set isn't updated, and its line names the property and what to set it back to. `test-first-line.ts` had asserted
that loss for List item and Banner. An untouched file has no record, so the words those three shipped with are typed in `FORMER_WORDS`: without them every such set would wait. A text property removed later needs a row there, or files with no record of it wait.

**The cost of "nobody can say".** Every set in a file from before this has no record. Any run that writes something now records the defaults that are today's on every set it isn't leaving off or refusing (`noteDefaults`), not only on those it updates. So an old word stays, and is named, only where Prism3 changed it before the file's first such run. That is the plan on the issue: nothing typed is lost.

**Closed partway.** The default and the record can't be written as one, so the record first says both the old and the new words are Prism3's (`aboutToWrite`).

**Overwrite doesn't touch a default,** as it doesn't touch a property somebody added (#5975). A default belongs to the set, and the choice is offered for variants, so with only a typed label there would be nothing to choose on. To go back, type Prism3's words in.

**Not here.** The default of a swap property is a component's id, and #6953 (#6960) has it.

**The trap for whoever re-verifies.** `made/default of ours` and `own/default` used to assert the reset. They now give the set a record first, and `switch/premise follows` in `test-keep-default.ts` does too: without one there is nothing to say the default is Prism3's.
