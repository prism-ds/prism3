## (2026-12-22) — Accordion's reports say its panel is hidden while collapsed (#4081)

**What changed.** The component page's anatomy table, the token usage report and the spec panel in Figma add "hidden at expansion=collapsed" to the panel's rows (owner decision A, 2026-12-22). They said "every member", which reads as shown on every member.

**What a diff cannot show.** The panel is in every member on purpose (#3058): it keeps what a designer put in it across a switch to collapsed. So the count stays, and the words beside it carry the rest. The fact is read off the built plan: a part that a variant builds hidden, or anything inside one. A part that a Figma switch hides by default is left out, because a designer can turn it on. Accordion is the only component with one today, and the test pins that.

**Not in the published specs data.** A field on the spec model would have been refused by `component-defs.schema.json`, so it would have needed a schema version. Nobody asked for that, so the pages read the fact from a helper beside the model, `partsBuiltHidden`.
