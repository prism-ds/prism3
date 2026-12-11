## (2026-12-11) — Clean up judges what is retired against the brand the file holds, not the one open in the panel (#5262)

The owner's template listed its `display/*/default` and `title/*/default` text styles and variables under Clean up
as things Prism3 "no longer writes", though main's Prism3 preset writes them (#5205). The investigation on #5262
reproduced it in the file shim. Clean up planned the brand posted with its request, the panel's `lastGoodInput`, not
the brand the file holds. The template's panel brand differed from the file's in its heading weights only, so the
file's own `default` items read as stale. Remove was refused ("the file doesn't hold this brand yet"), but the refusal
said to run Update file with Theme ticked. Doing that would have applied the panel's weights, and the next Remove
would have deleted every `default` the headings bind.

**The owner chose (b), 2026-12-11:** Clean up judges against the applied theme, and what the next Theme run would
change is the Queue's job.
- **The plan's brand.** `prune` (`apps/plugin/src/main.ts`) reads the brand the file holds (`restoreInput`) and plans
  that. The posted `input` stays in the message, since the agent link's `prune` takes it, and is not read.
- **A file with no brand, or one this build can't read,** lists nothing, with a line saying why. Both lines are
  DRAFT for the owner.
- **The confirm's first guard is gone** (#3697 R6: the file must hold the posted input), and with it its
  owner-approved refusal line. It held only while the plan came from that input. The plan is now the file's own
  brand, and a brand a Theme run changed after the preview changes the hash, which the confirm still checks.
- **The agent reference's `prune` entry** now says it judges against the file's brand. It was regenerated from
  `emit-agent-reference.ts` and `AgentArgs.prune`. No engine bump is owed: the earlier prose changes to that emitter
  carried none, and no token emission moves.

**The test** is in `test-prune-main.ts`, through the real `main.ts`, in both directions. The file holds Prism3's
preset plus a leftover `display/3xl/emphasis`, and the panel's brand ships the headings at emphasis and strong. Its
arms:
- nothing the file's brand writes is listed (no `…/default`);
- the leftover is listed, though the panel's brand writes it;
- no brand, and an unreadable one, list nothing, each with its own line.

**Mutations,** each after a `wip:` commit and reset after, each failing by name:
- **the fix reverted** (the plan from the posted input again): all four `#5262 main/…` arms. The first lists the
  owner's `display/*/default` set;
- **the no-brand line dropped:** `#5262 main/no brand`.

**Not changed:** the drawer. Clean up's preview is asked for each time the drawer opens. A Theme run inside one
opening can leave the list showing the brand from before it until the drawer is reopened, and a Remove from that list
is refused by the hash ("the file changed after the check"). Clean up still has no per-item selection.
