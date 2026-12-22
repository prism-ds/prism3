---
engine: minor
---
Plugin: the agent link gains four layer writes, `rename-layers`, `set-layout`, `annotate` and `set-text` (#5317, #3147 Phase 2c). Each previews first and writes nothing; a confirm must carry the preview's `previewHash`, and is refused with nothing written when a listed layer has changed since. A confirm saves a named version first and refuses FINAL pages, locked layers and `Original · …` copies, as `set-properties` does. `set-layout` binds spacing to variables by name and refuses a raw number and any instance; `annotate` keeps every annotation it is not given; `set-text` leaves text inside an instance, and text that mixes styles, alone.
