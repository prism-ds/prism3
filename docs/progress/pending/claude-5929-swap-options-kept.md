## (2027-01-01) — An update keeps the preferred values somebody set on an icon swap (#5929)

**What changed.** Prism3 writes every core icon in the file as the preferred values of its icon swaps (#4164). An update wrote that list over one somebody had set, and said nothing. The set now records what Prism3 last wrote on each property (`madeOptions`, by the property's id). A list that isn't that one stays, and the check, the set's row, the result and the receipt say so (owner decision Q-HE8 A).

**It follows #6417's defaults.** A property belongs to the set, and the choice between Keep mine and Use Prism3's is offered for edited variants, so neither touches the list. Clearing the list in Figma brings Prism3's back: an empty one holds nobody's choice.

**With nothing recorded, the plan on the issue changed.** It took a list made only of `icon/` components as Prism3's. The commonest edit is a short list of the brand's own picks, which is just that, so every file from before the record would have lost it once, silently. A list that isn't what Prism3 would write today is now kept, and named as one it has no record of writing.

**The cost, and what keeps it small.** An old list from before the file gained an icon reads as unrecorded too. So each run, and each build of the icons, first records every list in the file that is still today's (`noteLists`), before it adds an icon and makes them all old. Where Clean up removes an icon, it takes it off Prism3's lists and the record follows.

**A list that is just today's is Prism3's, record or not** (review). Somebody who adds the file's new icon to a list themselves has made it Prism3's again, and a copied file can give its icons new keys. Compared with the record alone, both were named as somebody's and stopped taking icons.

**The executor decides, the check reports.** Both ask `swap-options.ts`. The executor reads the live set as it writes, so a list changed after the check is kept too.

**The redraw gate leaves the record out.** `reach-draw.ts` compares a set's stored data too, so it read List item and Search field as redrawn for having the record. Nothing drawn differs. It now passes over `madeOptions`, as it does a record's `settings` (#7099). It never compared the values themselves: the stand-in keeps a set's property definitions out of its read (#7194). `test-swap-options.ts` and `test-slot-constraints.ts` hold those.

**Found beside it.** A slot's limits and preferred components are replaced the same way (#7181).
