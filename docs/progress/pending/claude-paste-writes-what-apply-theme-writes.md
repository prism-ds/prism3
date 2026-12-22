## (2026-12-22) — An agent's paste writes the same weights, descriptions and refusals as the plugin (#4498, #1657, #4417, #4089, #5143)

**What changed.** Five places where the paste-in path (`tools/figma-mcp`) fell short of the plugin.

- **A family with no Semi Bold (#4498):** the paste writes the nearest weight, in the text styles and the cut variables
  they bind, and names it in the run's summary. It used to skip every emphasis style. If Figma
  refuses to load that nearest weight, the step names it and only the styles that need it are skipped, as in Apply Theme.
- **A pasted set carries its description (#1657),** written by the set's last chunk. A designer's own is kept, and
  a set the paste refused is left as it was.
- **A refused font reads the same on both paths (#4417):** `REFUSED (<class>: <reason>)`.
- **A brief's skipped `x-prism3` keys (#4089)** are named by the paste planner and in the fidelity report, in the words the
  CLI already prints.
- **The paste-size arms (#5143)** measure with the swap target that ships, `icon/placeholder`.

**Why / what a diff cannot show.** The text step and the font step each fill the missing weight, because each is a script
of its own and a text style binds the cut variable: filled in one alone, the style and its variable disagree, and Figma
reads the variable. The read-back compares with the plan as built, so it is handed the fallbacks the steps named, or a
correct paste would fail its own summary.

**The sizes.** The refusal wording adds 156 B to every paste chunk. With the real swap target the worst last chunk was
already 33,608 B, not the 32,838 B the bare name measured, so the three pins are re-measured: 27,985, 29,393 and 33,764 B.
#1798's ceiling of 37,800 B has not moved, and the worst unit is 4,036 B under it, past the 1 KB where #2884 reopens.

**Already built, so closed without a change:** #4339. The paste's `capacity` step has checked the mode limit since #5288.
