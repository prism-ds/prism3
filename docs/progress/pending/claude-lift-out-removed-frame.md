## (2026-12-20) — Update file lifts children out of a frame the plan removes, keeping their ids (#5466)

**What changed.** An in-place update now moves a node *up out of* a frame the new plan removes, the reverse of
#2595's move into an inserted frame. Before, such children were rebuilt with the frame, with new ids. For Switch.Row
after #5435 that was 16 nodes across 4 members (the label, the control cell and the nested switch), so an override a
designer placed on a Row's label or nested switch could reset. Now only the removed `content` frame itself goes;
the label moves into the new `textStack` and the control cell up to the row, each by id. This is the
owner's decision A on #5466.

**The rule.** `lifts(planKids, fileKids, edited, path)` in `apps/plugin/src/write-components.ts`, beside
`adoptions`, read by the executor and by the dry run (`update-plan.ts` `movesOf`), so the dry run lists exactly the
moves the apply makes. A FRAME child of an in-place node whose name the plan no longer has is doomed. A child of a
doomed frame is lifted when its name is a direct plan child of the node, or a child of a plan FRAME the node gains,
and that name appears once across the node's children and every doomed frame's children, and once among those plan
targets. An INSTANCE_SWAP, and a child with a hand edit at or under its OLD path (`content/label`), stay out and are
rebuilt as before. Ambiguous names fall back to a rebuild, the same safe default `adoptions` uses. One level deep:
that covers every def change since in-place Update shipped (the #5466 scoping pass found #5435 the only one).

**The executor.** The lifted children join the node's `pool`: a direct target is paired by name and moved up by
`insertChild`, a gained frame's is offered to it through the map `adoptions` fills, and the emptied frame stays
unpaired, so the existing sweep removes it after its children have left. `fitsHost` still applies.

**The dry run.** The lifts are listed as moves (`content/label` moves into `textStack`; `content/controlCell` moves
into the member, kept), and a node moved to a place the file lacks is no longer also listed as added there.

**Renames come first, confirmed.** A frame the plan renames is renamed by the ledger before the build runs
(`update-apply.ts`, the layer-rename block before `applyComponentPlan`), and the dry run reads `renamedSnap`, so a
renamed frame is never read as doomed.

**Executor revision 89, reach `[]`.** None of `reach-draw.ts`'s worlds holds a frame the plan removes, so nothing is
drawn differently there. A set that has one goes due anyway, because its plan half moved.

**Tests.** `apps/plugin/test-update-apply.ts`, the #5435 section. `switch5435/kept` now holds that every node keeps
its id but the removed frame, once per member. `switch5435/dry run lifts` reads the two move lines per member and no
removed-and-added pair. `switch5435/edited`: with `content/label` edited by hand, that member's label is rebuilt
(under Overwrite) and its control cell still lifted; the other members lift both. `switch5435/lifts …` holds each
guard of the rule on hand-built inputs. Mutations: `lifts` returning an empty map fails `switch5435/kept` and
`switch5435/dry run lifts`; the edit rule read at the new path fails `switch5435/edited`.

**Not yet checked live.** The premise, as for #2595, is that a node that keeps its id keeps its instance overrides,
including an exposed nested instance moved out of a frame. One placed Switch.Row with its switch on and its label
recolored, before and after an Update on a scratch file, is the check; it waits on a local lane.
