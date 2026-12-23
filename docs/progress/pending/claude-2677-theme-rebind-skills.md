## (2026-12-23) — The theme and rebind skills: what an agent could not do from them (#2677)

The last part of #2677. Each skill was read as its only source, and each instruction was tried against the code: example
briefs through the CLI, and the names and commands against what the engine and the plugin hold.

### What an agent could not do, and now can

**Theme**
- Add a second look (a campaign, a sub-brand). The skill left custom modes out as Studio work; since #5875 each is a brand
  with generated appearances.
- Know what a personality trait sets. `generous` also rounds every corner, which its name doesn't say.
- Use the named stops for shadow, container and neutral settings, or `gradients: true`.
- Get a finished `design.md` into Figma.
- Tell which Arabic sizes don't grow, and that Arabic is the only script accepted.

**Rebind**
- Read a file through a released plugin. The skill named the write commands (#5835) and none of the reads.
- Bind spacing with `set-layout`. Its example, `space/16`, is a variable no file holds: the command takes the full name,
  `prism/space/200`.
- Set a frame's appearance, brand or script mode. Only the two breakpoint collections were taught.
- Handle a right-to-left screen. The engine plans those components (#5877, #5927), and the plugin doesn't build them yet, so
  the skill says to place the standard one and log the gap.

### What a diff cannot show

- **Why the wrong name passed.** Every name scan in `lint-skills.ts` skips a quote with a slash in it. Check 15 reads those
  against the names the engine writes to Figma. Mutation: `prism/space/200` back to `space/16` fails as `dead Figma name`.
- **Its limit:** a name whose first segment is misspelled reads as a path, so it isn't checked.
- **What was cut to make room:** internal detail in the theme skill's setting rows ("No token moves"), history of retired
  names, the manifest's rarer fields, and "Activity drawer", which is now the History tab.
- **When the plugin builds right-to-left components,** two lines go out of date: the `rtlComponents` row in the theme skill,
  and "Right-to-left screens" in the rebind skill, section 3.
