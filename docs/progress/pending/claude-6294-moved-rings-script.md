## (2026-12-30) — A read-only script lists focus rings that look moved by hand (#6294)

**What changed.** `tools/moved-rings/` holds a script for the Figma console, or a dev plugin's `run-code`. It lists each ring whose distance from the left edge isn't the one
from the top, and apart from those, each that may have been resized. **Why.** Records from before #6965 hold no positions, so the first update puts a moved layer back without
listing it. The choice on the issue was C: look before that update, and don't have the check guess (B).

**The rule** held for every ring drawn by five older versions (11-25 to 12-28) in the stand-in. It hasn't been tried in real Figma.
