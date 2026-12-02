---
engine: minor
---
Figma animation style names join their segments with a plain slash, `Toast/enter/default` rather than `Toast / enter / default`, as every other Prism3 variable and style is named (#4764). `formerAnimationStyleName` gives a style's old spaced name, so the plugin can rename a style a file already holds rather than add a second one. No emitted file changes.
