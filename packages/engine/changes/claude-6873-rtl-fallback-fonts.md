---
engine: patch
---
Figma plugin and paste: the first right-to-left set of a run builds (#6873). Figma draws a character the Arabic font lacks in another font, and refused the set until that font was loaded, so Prism3 now loads the ones Figma names and goes on. Where one isn't installed, the set is still built and the report says so. A set that fails to build no longer leaves a "Prism3 partial build" frame, unless it holds something Prism3 didn't make. When some sets in an update fail, its title says how many weren't added, not "Stopped at To add".
