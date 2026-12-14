## (2026-12-14) — Top bar: "agent link on" moves to the Agent switch, and the busy mark takes the primary ink (#5149, #5145)

Two accessibility fixes from the Updates drawer arc (#4992), both owner decisions.

### What changed

- **#5149 (the owner, 2026-12-07).** The words "agent link on" are in the Agent switch's accessible name while the link is on: "Agent link, agent link on", and "Agent link" while it is off. The Updates button's name no longer carries them, so an agent's run reads "Updates, the agent is running Update file", which also settles item 10 of the S5 review. The words joined Activity's name on 2026-10-05 and moved to the Updates button in S4 when Activity's button went. The studio's link-on flag (`setAgentLinkOn`, `HistoryState.linkOn`) had no other reader, so it went with them. The switch's name is `agentSwitchName` in `agent-link-ui.ts`. The library home's switch keeps its one name. The owner called the control "the rail's agent switch", and the one Agent link switch in the frame is the top bar's `agent-toggle`.
- **#5145 (the owner, 2026-12-14).** The busy mark beside the Agent switch, its word "Running" and its spinner, is drawn in `--p3-text` (text-1, the recommended ink) instead of `--p3-text-2`. On the bar in dark, text-2 read 4.16:1. The chrome spec already declares text on the bar in primary ink only (`chrome/spec.mjs`, `bar-bg`), so the mark now follows that rule.

### How it is held

- `test:chrome` `4992-S4` asserts the four literal names, the switch and the Updates button with the link on and off. Section `29b`'s switch arm and `4992-S5`'s B8 arm assert the new names too.
- `4992-S5` now measures its agent row in dark as well as light, the busy mark among it. Until now it measured light only and had a comment pointing to #5145. The measurement reads the computed color of each drawn text node on its computed ground, and does not read `chrome.css`. A new arm requires the word "Running" to be among the nodes measured at 1280, so the contrast arm cannot pass by never meeting the mark.

### Traps for whoever re-verifies

- `--p3-text-1` does not exist in the chrome. The primary ink is `--p3-text`, and the build's variable check refuses an undefined one.
- At 380 the word "Running" is hidden with the switch's word, so the narrow column measures no busy text. The arm requires it at 1280 only.
- RTL is deferred (#4823). Neither change moves anything that a right-to-left layout would mirror.
