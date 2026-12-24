---
engine: minor
---
On a black dark page, menus, popovers and dialogs now sit one step lighter than the card (#5976). Only a brand that sets `surfaces.dark.base: black` changes, and only in dark: `foreground.raised` goes from neutral 950, the card's own color, to neutral 900. The success text and icon, a red brand's danger border, and a deep brand color's links and text buttons, go a step lighter so they stay readable there. Button fills don't move. The two track grays go a step lighter too, `foreground.secondary` to 850 and `foreground.tertiary` to 800, so a progress or tab track still shows in a dialog. Field and switch borders, and the danger, warning and success borders, step lighter to stay at 3:1 on those grays. A brand's own colors win. No token name moves.
