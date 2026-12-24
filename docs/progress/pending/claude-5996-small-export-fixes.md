## (2026-12-23) — Three small export findings: a hue written as a word, fallback fonts (#5996, #5998)

**What changed.** Studio read a slider lever the brief wrote as a word (`hue: cool`) as a number and drew "NaN°". `apps/studio/src/state/named-stop.ts` reads the word through the stops the lever manifest already carries, and the brand keeps the word until someone moves the slider. The shadcn/ui and Tailwind themes now take their font rows from the web base, the file the token CSS is built from, so all three fall back to the same fonts. Two guides say what a web build from the plain token files has to add.

**Why / what a diff cannot show.** #5996 named the neutral hue. The same reading was wrong for every lever with named stops (neutral chroma, radius softness, shadow softness, the two container widths), so each goes through the one function. The handoff now requires the web base rather than falling back when it is absent: a silent fallback is the difference #5998 reported. For #5998's second half the issue recommends saying so in the guides (its option A), which closes nothing off; putting the web base in the download stays the owner's choice.

**Left alone.** #5997 (captions follow the body font) would change what an existing brand gets, so it waits for the owner on the issue.

`main` grew until this no longer fit the web page's ceiling, so the trim #6091 makes is here too, word for word: the page leaves out
the Updates drawer's words (7 KB gzip, Q5565.3 A). Whichever lands first carries it.
