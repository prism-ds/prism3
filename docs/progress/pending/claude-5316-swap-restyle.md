## (2026-12-14) — Agent link: swap-instances and restyle-text, through the write guard (#5316 part 2)

**What changed.** The last two Phase 2b node writes. `swap-instances` swaps each listed instance with `swapComponent` on
the layer already there, to a component by key (imported, a stall refusing only its own swap) or by a local id.
`restyle-text` attaches a text style only when family, font style and size all match, in `match-style` (the one local
style that matches) or `instance-counterpart` (the style of the same layer in the main component, found from the layer's
`I…;<id>` id), and lists every other layer in `unmatched` with a reason. Both run through `openWriteGuard` and join Layer
edits by name in `NODE_WRITE_COMMANDS` and the studio's `AGENT_OP`. The guard's `INSTANCE_CALLS` gains exactly
`swapComponent` and `setTextStyleIdAsync`, and `guard/instance-calls` pins the list.

**What a diff cannot show.** The shim's `swapComponent` used to be a no-op and its call log JSON-serialised every
argument, which a node (with its `parent` cycle) cannot survive. The shim now moves the instance's main component and
size on a swap, and logs a node argument as `{ node: <id> }`. So `swap/no-insert` reads a real log: one `swapComponent`
per listed id, no append, insert, create, clone, detach, reset or removal anywhere, and every layer in its place.
"Weight" is matched as the font's style name with its spaces and case dropped (owner decision on #5354): `semibold`
matches `Semi Bold`, but `Semi Bold Italic` still does not, since folding the italic away would attach a roman style to
italic text. Line height and letter spacing are not matched on; each one the style changes is listed in `changed` and
in the row. The Layer edits row now also lists a restyle's unmatched layers and reads not-ok when there are any, and
a value that was `null` reads "No style" or "Couldn't read" (new words, DRAFT).

After review: `restyle-text` loads the style's own face as well as the layer's, since `setTextStyleIdAsync` needs the
face the style applies (`semibold` matched to `Semi Bold` loaded only `semibold`), and the file shim now refuses the
call until that face is loaded. A spacing mixed across a layer's ranges is reported as `null` and reads "Couldn't
read", never the host's symbol. The guard's instance calls are keyed by command, so each may make only its own.
