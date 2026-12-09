---
engine: minor
---
Subtle inks are opt-in, off by default (#5185 slice B). A new brand input, `statusSubtleInks`, emits the twenty muted status and brand inks, `text.<status>-subtle` and `icon.<status>-subtle` on the page and on the inverse band. Off, the default, emits none of them, in the token files, the Figma variables, the CSS, the agent metadata and the MCP. No component uses them. An override aimed at one while it is off is refused. The reference brand opts in, because its own Figma file carries them. The subtle status fills, `foreground.<status>-subtle`, are emitted either way. CONTRACT 18.0.0: the twenty names leave the guaranteed surface.
