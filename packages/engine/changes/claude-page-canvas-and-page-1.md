---
engine: patch
---
Two changes to the Figma pages the plugin makes; no token and no component changes. The canvas of a page Prism3 makes is #F7F7F7, no longer white, so white boards stand out from it (#6692). Update file also sets it on the pages Prism3 made that are still exactly the white it gave them, and leaves a page with any other color as it is. Each page is then marked, so one a person sets to white afterwards stays white. Set up file removes Figma's own empty "Page 1" (#6686), and so does a first component build in a file that was never set up. It stays if it holds any layer or guide, has another name or is the only page.
