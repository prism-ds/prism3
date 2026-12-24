## (2026-12-24) — Update file follows a renamed custom mode (#5828)

**What changed.** Figma modes are matched by name, so a custom mode renamed in Studio got a new Figma mode, and layers stayed on the old one, which stopped following the brand. Owner decision A: Update file renames the Figma mode in place, under its own id. Two modes that swap names go through a spare one.

**The record.** For each custom mode the panel keeps the name the file last held, and moves it with the mode through every rename. A mode added since has none. A run that stops part-way adds the name it may have given the mode. The plugin holds these against the modes Figma has (`resolveModes`). It is kept beside the brand, never in it: no export or stored brand holds it. Work kept for the next opening carries it.

**Told apart.** A mode removed and another added are two, whatever the second is called. If it has the first's name, the first steps aside as `promo-2`, with its id and its layers, and Clean up offers it. DRAFT line in the result: "1 removed mode renamed, since a new one has the name (promo→promo-2). Layers set to it stay on it". A brand variable the run makes takes the file's own brand's value there, not Figma's blank one.

**A file from before added modes were brands (#5642)** still holds its custom modes on `color` too, where the plan names none. A mode there steps aside when another takes its name. Without that, two such modes had one name to share, and the rename never ended.

**Not kept:** a value only the removed mode changed. The run removes a brand variable no brand needs, as it does for any removed mode, so that value goes back to the file's own brand (#6508).

**Why not from names alone.** The first version sent each mode's earlier names, and a mode added in the panel had one: the free name it is given, `custom-3`. The file could hold a removed mode by that name, and the new mode took it over, with its layers. A review found it. "Which mode is this" has to be known, never guessed from a name.

**Still by name, as before.** A change the panel never saw, such as one in a design.md opened here.

**A mode has no shadow styles of its own** since every added mode moved into the `brand` collection (#5642), so there are none to rename. The rename pass from Q-HC2 still runs for a file that has them.

**Trap, fixed here.** `guarded` in `main.ts` took the action's last argument for its sink, to refuse a write while another runs. The panel's build has passed its options last, so its refusal threw instead of answering. It now finds the sink by its shape, as the line under it did.
