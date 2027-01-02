---
engine: minor
---
Figma plugin: updating the theme keeps a variable somebody changed by hand, and the result names it (#678). The Theme row in Updates offers Keep mine, which is chosen, and Use Prism3's, and names a contrast pair that a kept color takes below its minimum. In a file with no record of what Prism3 wrote, the row lists what the update would change and waits for a choice. An agent's `apply-theme` keeps those variables too, and names them before `replace: true` can write over them. Styles are still written over.
