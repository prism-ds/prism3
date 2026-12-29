---
engine: patch
---
Figma plugin and paste: the first right-to-left set of a run builds (#6873). Figma draws a character the Arabic font lacks in another font, and refused the set until that font was loaded, so Prism3 now loads the ones Figma names and goes on. Where one isn't installed, a new set is still built, without its Arabic mode, and the report says so. An update that stops in a set now says what it left in the file, and names the "Prism3 partial build" frame that holds it. When some sets in an update fail, its title says how many weren't added, not "Stopped at To add".
