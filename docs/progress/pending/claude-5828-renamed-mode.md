## (2026-12-24) — Update file follows a renamed custom mode (#5828)

**What changed.** Figma modes are matched by name, so a custom mode renamed in Studio got a new Figma mode, and layers stayed on the old one, which stopped following the brand. Owner decision A: Update file renames the Figma mode in place, under its own id.

**The record.** The panel keeps each renamed mode's earlier names, newest first, and sends them with Theme and with the badge's recount. The brand the file already stores says which of those names Figma has. So a mode renamed twice, or renamed again after an update, is still found. It is kept beside the brand, never in it: no export or stored brand holds it. Work kept for the next opening carries it.

**Told apart.** A mode removed and another added is not a rename. A mode renamed, and another added under its old name, keeps its Figma mode while the other gets a new one.

**Still by name, as before.** A rename the panel never saw, such as one in a design.md opened here, and a mode given a name the file already has for another.

**A mode has no shadow styles of its own** since every added mode moved into the `brand` collection (#5642), so there are none to rename. The rename pass from Q-HC2 still runs for a file that has them.

**Trap, fixed here.** `guarded` in `main.ts` took the action's last argument for its sink, to refuse a write while another runs. The panel's build has passed its options last, so its refusal would have thrown instead of answering. It now finds the sink by its shape, as the line under it did.
