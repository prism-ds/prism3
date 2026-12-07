## (2026-12-07) — The Animation styles table names each kind from the entry's props.type and key, never its id (#4956, reopened)

#4970 regressed the Plays cells on the real host. JOB 133 step 19 (main at `10e1f61d`) printed raw ids, "CodeComponentId:408:54314", in every Plays cell and in the three travel rows. #4970 assumed an entry read back off a style carries the id `addAnimationEntryAsync` takes (`Position`). On a real host it carries a node id per kind, and `getNodeByIdAsync` on it throws "unsupported type in createVMObject: CODE_COMPONENT" (the JOB 134 probe). So the lookup missed, and an unknown id printed as itself.

**The fix.** `animationKindLabel` (`apps/plugin/src/style-guide.ts`) reads the kind off the entry itself, in this order:
1. `props.type`: `fadeIn`/`fadeOut` → Opacity, `slide_in`/`slide_out` → Position, `scaleIn`/`scaleOut` → Scale. The values come from the writer's own constants. `custom` is on more than one kind, so it names none.
2. The name's key, `motion.preset_name.<kind>`, its `_` or `-` dropped.
3. The add-time `styleId`, which only the shim and a fresh add give.

Anything else prints "Unknown" (DRAFT word, for the owner). An id, a key or a raw name is never printed. #4717 decision A still holds: the kind comes from the same entry, and the seven plain names are unchanged. An unknown kind now prints "Unknown" instead of the id. The travel rows read their kind the same way, so they now say "Position (not carried yet: where it travels from and to)".

**Why the shim missed it.** Its entries carried `styleId: 'Position'`, the add-time id, so `45 #4956 by styleId` checked the shim's assumption, not the host's shape. The section-45 fixture now carries the real read-back shape: a `CodeComponentId:…` styleId, the key, and `props.type`. Hand-typed arms: `45 #4956 real host, Position`/`Scale`/`Opacity`/`travel`/`unresolved`, `45 #4956 by type`, `45 #4956 by name`, `45 #4956 by add-time id`, and no cell prints "CodeComponentId".
