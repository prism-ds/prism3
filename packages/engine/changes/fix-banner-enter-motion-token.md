---
engine: minor
---
The banner's entrance now names its token: it fades in on `motion.preset.fade`, as the motion skill's banner recipe and the banner's own code notes already said (#4554). Before, its `motion.enter` read only "Fades in.", so the banner's docs and `.ai.json` gave an agent no token to bind the entrance to.
