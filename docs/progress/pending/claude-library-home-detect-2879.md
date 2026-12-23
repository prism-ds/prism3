## (2026-12-23) — A file that uses a Prism3 library: styles count, the home names more libraries, and Start tells the truth (#2879, #2979)

**The first PR of #2879 was already on `main`.** #2974 landed detection (`file-kind.ts`) and the library home in October, and #5345 step 1b replaced the start dialog with Start. This PR closes what was still missing from both, and changes nothing about Start's way out.

- **Styles are a signal.** #2879 asks about "variables, styles or component instances", and the check read only two of the three, so a page whose only link to the library was a text style read as a new file. A remote style that carries Prism3's `owned` mark now confirms the library, and each different style counts once in the home's evidence line (DRAFT words).
- **A page of instances alone names its library.** The name comes from a stamped collection's key, and such a page binds no variable itself. The check now reads the instance's own bindings for that key, and doesn't count them.
- **The name never costs the home.** It is looked up after the page is decided, in what is left of the 1.5 s less 100 ms. A slow, silent or failing lookup leaves the home unnamed. So do two Prism3 libraries, whose counts the home adds together.
- **Start made a false claim.** After "Set up a brand in this file…" it said "This file already has a Prism3 theme. Open it in Theme.", and the link opened Theme on the placeholder brand. The library file's theme is the library's, so Start now offers "From this Figma file" (Q-SR1 A: offered on a file with no Prism3 theme).
- **Focus.** The home's button goes with the home, which dropped focus on the page body. It now goes to Start's tile.

**What a reader should know.** Nothing here shows that detection works in a real file. That depends on whether shared plugin data travels with a published library, which only Figma can show; until it is measured, unstamped remote use opens Start (Q613 9 A). `apps/plugin/README.md` has the steps and a read-only snippet for #2979. On the stand-in the walk costs 66 ms for 100,000 plain layers, so the 1.5 s goes on Figma's own lookups: at 0.5 ms each it is about 3,000 instances. A check that runs out of time opens Start even when it had already confirmed the library (row 10 of the owner's table); #2879 asks whether that should change.

**A trap for whoever re-verifies.** The library home hides the rail's area tiles in CSS, and they stay in the DOM. A script that dispatches clicks at them makes them look live and broken.

**The release ceiling.** Merged with `main`, this PR's `release/main.js` was 400 B over its 2,510,000 B ceiling before the name fix. `file-kind.ts` was compacted to fit, with no change in what it decides: it reads `modes:owned` through `write-figma.ts`'s `ownedModeIds` instead of a copy. 9 B are left.
