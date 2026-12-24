---
engine: minor
---
The token check pairs a solid accent with the text made for it (#6356). `score_consumption` and `cli.ts score-consumption` answered `color.accent.solid` with `foreground.brand`, and `color.accent.solid.foreground` with the button's label, which can be hard to read on that fill: 3.77:1 on a light teal brand. The text name is now answered with `text.on-brand`, which holds 4.5:1 there in every mode. `accent.strong` and `accent.bold` change the same way. No token changes.
