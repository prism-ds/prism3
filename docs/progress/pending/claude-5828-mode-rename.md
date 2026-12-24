## (2026-12-24) — Update file follows a custom mode renamed in Studio (#5828)

**What changed.** Rename a custom mode, and the next Update file renames its Figma mode in place (owner decision A). It added a new mode and left every layer on the old one. A mode added under a removed one's name is told apart: the old one steps aside as `promo-2`, with its layers and values.

**What a diff cannot show.** A mode is found by name, so the panel keeps the name the file last held for each mode that was renamed or added (`mode-names.ts`), and only those. A brand just loaded, or one from an agent, has no record and is matched by name, as before.

- **Two names can trade places.** The renames are one set, and a ring goes through a spare name, so no two modes ever share one.
- **A run that stops.** The stored brand is written last, so the next run would rename again, and a swap would swap back. `modesMoved` in the file's shared data says what has moved.
- **A blank on a kept mode.** A `brand` variable made by a run held Figma's default on any mode the plan no longer writes, so a layer left on one could change, to a radius of 0 for example. It now takes the file's own brand's value, which that layer read until then. This covers any removed mode waiting for Clean up.
- **Shadow styles.** The decision names them, but no custom mode has had its own since every added mode became a brand (#5642). The old rule stays for files from before that.
- **Trap.** The write guard answered a refused action through its last argument. Apply Theme's mode names come after the sink, so the guard now finds the sink by its shape.
