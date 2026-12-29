---
engine: patch
---
Figma plugin and paste: the first right-to-left set of a run builds (#6873). Figma draws a character the Arabic font lacks in another font, and refused the set until that font was loaded, so Prism3 now loads the ones Figma names and goes on. Where one isn't installed, a new set is still built, without its Arabic mode, and the report says so. A set that fails to build takes back the variants it had finished, unless somebody has changed one or placed an instance of it. Those stay in the "Prism3 partial build" frame, as does a variant it hadn't finished. When some sets in an update fail, its title says how many weren't added, not "Stopped at To add".
