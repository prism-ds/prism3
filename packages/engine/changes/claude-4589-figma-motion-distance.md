---
engine: minor
---
The motion distance reaches Figma (#4589). The `motion` collection gains `motion/distance/nudge`, a FLOAT with no scope that aliases `space/100` in the `space` collection, so a brand that moves its space step moves the distance with it. No Figma scope names a motion, so it has none, as `grid/columns` has none. Apply Theme and the CLI's `motion-vars` pass now bind a motion alias whose target is in another collection: the target is found in the whole file by name, and a name the file holds twice binds neither and is reported. The toast's slide in `Toast/enter/default` binds the variable instead of writing 8px; a file without the variable gets the 8px and a named miss. Every brand's `out/figma/<brand>/motion.json` moves. The DTCG does not, so CONTRACT is unchanged.
