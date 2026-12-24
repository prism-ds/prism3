## Summary

In the plugin, a chosen brand now stays on Start, which walks the person through the rest: set up the file, then add components. Builds Q-FR1 A, PR 7 of the first-run brief. Refs #5484.

## The change

- **Three steps, one filled button at a time:** the brand, **Set up this file**, then **Add components**. A finished step says what it added: "9 pages, 817 variables and 81 styles added. Took 0:52."
- **A run is drawn in its step,** with its progress, clock and **Stop**. On any other page the run rail shows it, as today.
- **A run that fails or is stopped says so in its step,** with **Try again**.
- **"Add the starter set"** uses the list from PR 8 (#6457). **"Choose them myself"** opens Components.
- **The ways to start** are folded under "Start another brand".
- **The web is unchanged:** a chosen brand opens Theme, since there is no file.

**It writes the way Updates does.** Both buttons call Updates' own run, so either one's run shows in both. The counts come from what Figma created: two results carry new numbers for the panel, and an agent's results are as they were.

- [x] Progress fragment: `docs/progress/pending/claude-5484-start-steps.md`
- [x] Engine bump: none owed, because nothing the engine emits changes
- [x] Reader summary: nothing in a component set changes
- [x] Reuse: Updates' run, its bar and Stop, the starter set, Start's cards and preview

## Questions for the owner

**Q-FR9 A brand read from the file's own scan.** "Use these" opens Theme, which you decided on 2026-12-11 (Q-SR11 A). The steps wait on Start.
- **A (recommended, built).** Leave it. Someone who has just reviewed a scan usually wants to look at the result.
- **B.** Stay on Start, at step 2, like every other way in.

**Q-FR10 The starter set brings the sets it needs.** The review of #6457 found that "12" isn't all a run builds: some of the twelve nest others, which come along.
- **A (recommended, not built).** Add "The sets they need come too." after the list of twelve, on Start and in Updates.
- **B.** Leave it as drawn.

**DRAFT words, beyond the drawings':** "Add components: 12 components added", "See them in Components", "You stopped this. What it had already added is still in the file.", "This didn't finish: … Updates has the details." and "Open Updates".

**Left out of the drawings:** how long each step will take. That waits for a measured rate (PR 5).

## Pictures

[All of them, in the files of this PR](TREE/). The panel is the built plugin in a browser with made-up data.

**After choosing a color.** Left is before, right is this PR.

<img src="IMG/chosen-1280-light.png?raw=true" width="820" alt="After choosing a color, before and after at 1280px, light">
<img src="IMG/chosen-1280-dark.png?raw=true" width="820" alt="After choosing a color, before and after at 1280px, dark">
<img src="IMG/chosen-760-dark.png?raw=true" width="820" alt="After choosing a color, before and after at 760px, dark">
<img src="IMG/chosen-380-light.png?raw=true" width="520" alt="After choosing a color, before and after at 380px, light">

**Setting up, and set up**

<img src="IMG/running-and-set-up-1280-light.png?raw=true" width="820" alt="Step two running, then done, at 1280px, light">

**Adding, and done**

<img src="IMG/adding-and-done-1280-dark.png?raw=true" width="820" alt="Step three running, then done, at 1280px, dark">

**At 380px**

<img src="IMG/steps-380.png?raw=true" width="780" alt="The steps running, set up and done at 380px">

**"Start another brand", open**

<img src="IMG/another-1280-light.png?raw=true" width="620" alt="Start another brand open under the steps at 1280px, light">

## Accessibility

- **Focus** goes to the next step's name as one finishes, never to its button, so a held Enter starts nothing. If focus was elsewhere, it stays.
- **A screen reader hears** the finished step and what it added, once: "File set up. 9 pages, 817 variables and 81 styles added. Took 0:52."
- The steps are an ordered list, and the current one is marked as current.

## Escape review

Not a bug fix.

## Gates

- [x] Run here: both typechecks, contrast, live CSS, the release build and its bundle check, size, guide claims, voice, US English, bundle prose, test arms, client ids and layout. Suites: `test-start-steps`, `test-start-here`, `test-start-screen`, `test-build-verdict`, and every chrome section at least once while this was built, the ones that changed again at the end. CI's `gates` job covers the rest.

**Mutations,** each on its own, failing by name:

| Changed | Fails |
|---|---|
| The host's counts not read | `the finished step says what it added` |
| Focus not moved as a step finishes | `focus moves to the next step's name…` |
| Updates not told Start draws the run | `no run rail beside the step that draws the run` |
| The finish said in Updates' words | `a screen reader hears it once, with no toast beside it` |
| The clock not running | `its clock moves` |
| A failed run's reason not drawn | `a run that fails says so in its step, with Try again` |
| The starter button handed every set | `Add the starter set builds the owner's list` |

**Tests that changed because the page did:** suites that chose an example in the plugin and expected Theme now go on to Theme, as a person does (`toTheme`, `test-hooks.mjs`).

## out/* + fixtures

Byte-identical.

## Notes

**Panel bytes:** the web's `main.js` is 437,031 of 439,500 B gzip, and the plugin's release panel is 2,718,087 of 2,800,000 B raw. No ceiling changes.


🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01Fv9GbHDHMgLzLRgvRqu4BH
