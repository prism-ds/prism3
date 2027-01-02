## (2027-01-02) — The import report lists only what was lost, and counts high contrast (#4472)

**What changed.** After a brand is added, the report counts the modes the brand menu counts, high contrast included, and names them
Light, Dark, HC light and HC dark. It lists a setting as kept by the file only when the design.md set it. Harbor into Prism3 said 2 modes
and 11 settings; it now says 4 modes and 2 settings.

**What a diff cannot show.** The list was long because the engine names every field where the two brands differ, a field the
design.md leaves out read as its default. That is deliberate: the round-trip test compares an added brand with its own build, and needs every
difference named. So the engine still names them all and marks the ones the design.md says nothing of (`unset`), and only the reports
leave those out.

Two cases stay listed though the design.md has no line for them. A button or link color does, where the file's choice means the mode doesn't
draw from the brand's own primary, which the design.md did set. So does danger on a red brand that sets Delete's step, whose danger is its primary.

Studio leaves the brand's name out, because its modes keep it. Over the MCP a name stays listed: nothing there writes it on the modes.
