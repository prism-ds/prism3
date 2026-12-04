## (2026-12-04) — Usage panels drawn with `_Doc-block` wait for its Specimen property (#4900)

The owner's Mac check JOB 128, in a new file: Link built, usage panels added, then a panels-only Update file. The run built Badge, Tag, List item, Divider and `_Doc-block`, then drew the waiting panels. Tag's came out partial: "No specimen for tag: _Doc-block has no Specimen property". Its anatomy specimen was a Badge, the swap's default, with only marker 1. Its Theming specimens were right, and so were Badge's and Divider's panels. After the run, `_Doc-block` had the property.

### The cause

The order of calls was right. `docBlockNow` (`apps/plugin/src/main.ts`) builds the template, `ensureDocBlock` adds the `Specimen` instance-swap property synchronously, and the panels are drawn after that. Tag's panel is the first one drawn. Within that panel, the first two Specimen blocks (anatomy, and the extra specimen `markSpecimens` tries) listed no `Specimen` key. The Theming blocks, drawn after the panel's first fresh font load (`markFace`, Inter Semi Bold), did list it. Nothing in the template changed between those blocks, so only time passed. The reading is that a new instance lists a property its set gained this turn only from the host's next turn. Every panel drawn later is right because the font load passed a turn. This is inferred from the one capture, not measured inside the host. The fix waits on what the panel reads, so it holds whatever passes the turn.

### The fix

`docBlockListed` (`apps/plugin/src/doc-block.ts`) makes a probe instance of `Type=Specimen, Size=sm`, reads whether it lists `Specimen`, and removes it. `docBlockNow` calls it before drawing any waiting panel, handing the thread back between probes (`hand(LISTED_WAIT_MS)`, 16 ms, at most `LISTED_TRIES` = 30 times, about half a second). It runs only when panels are waiting and the template is built or present. A host that never lists the property gets the panels drawn anyway, each naming its miss as before. The panel code (`doc-panel.ts`) is unchanged. No executor file moves, so `EXECUTOR_REVISION` is not raised.

### The test

The component shim gains `propsListedNextTurn`: off by default, so every other suite reads unchanged. When on, a property a COMPONENT_SET gains through `addComponentProperty` is left out of its instances' `componentProperties` until a timer queued at the add runs. The set's own definitions list it at once. `apps/plugin/test-update-doc-block.ts` turns it on and reads each waiting panel's Specimen block off the canvas (`specimensIn`), by the member id its property names. `0b` covers the Mac flow from an empty file, and `1` covers main's queued-Badge path. Each expects `{"tag":["tag"],"divider":["divider"],"badge":["badge"]}`. On main's code both read `none` for all three. With the switch off, main's code passes both, so the switch is what reproduces the bug. Mutations, each failing both `#4900` arms by name: no wait in `docBlockNow`, a probe that answers true at once, and a wait that never hands the thread back (`async () => {}`).

### For the Mac check

The shim draws one specimen per panel, since its instances carry no layers. The real count, all of Tag's markers and no "No specimen for tag" line in Activity can only be read on the host: fresh file, Link, Docs › Usage panels Add, Update file.
