## (2026-12-23) — The scan a remap reads: which layers hold each value, with pauses and a stop (#5563, #5631)

**What changed.** `apps/plugin/src/layer-scan.ts` reads chosen layers, the selection, a page or the whole file, and gives each value's layers, the fields that hold it, its old binding, and each layer's page, modes and marks. It reads stroke width and shadows, which Start's report does not. Start's scan now pauses inside a frame too, and can be stopped or given another scope. Its report is the same bytes. No screen, no wording, no write.

**Why a second walk.** Start's report is counts by design and is kept, saved and compared as such. Adding layer ids, hidden layers and per-field places to it would have changed its format and its results, which this was asked not to do. The two share their readers and the icon and button test, and the suite holds their counts equal over one file, so a change to one that the other misses fails.

**Two holds, not one.** The walk paused only between top-level layers, as the proposal said. But choosing one frame also read the whole frame a second time, in one turn, just to check that no other chosen layer sat inside it (`scopePages`). On a clock where each property read costs 10 µs, that was 400 ms for 20,000 layers. It now looks inside a layer only while a chosen id is still to be found. The inventory's fingerprint walk was a third unpaused read of the same frame.

**The trap.** `resolvedVariableModes` is read at each root only, then followed down through explicit modes. Reading it on every layer returns a full table per layer. A layer drawn in a team's default mode is right because the root's table includes it; a mode a future Figma sets some other way than on a layer would be missed.

**Measured** on the test host, one frame of 20,000 layers: about 0.2 s in all, no stretch over 51 ms of reads, 2.7 MB as a message. The live figure is still to be taken in Figma.
