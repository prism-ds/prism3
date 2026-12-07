---
engine: patch
---
In the plugin, the tabs underline, the switch thumb and the segmented pill no longer get an animation style (#2857, owner decision Q-MF3 A). Figma can't play a move between two places in a layout from a token, so each of those styles played a slide in from the left. Each is now a style-guide-only row, like hover and press, and the Animation styles table draws it in place of any old style. Apply Theme writes 58 animation styles, not 61. A file that already holds the three travel styles keeps them, untouched, because layers may play them, and the run's summary names them in one line as styles the brand no longer writes. No emitted artifact changes.
