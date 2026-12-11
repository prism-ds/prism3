---
engine: minor
---
Figma animation styles: the Tabs panel is a true cross-fade (#4761). Its one style is now two, "Tabs/select/panel/outgoing" and "Tabs/select/panel/incoming", each with a reduced sibling. The outgoing panel fades from 100% to 0% while the incoming panel fades from 0% to 100%, each as a custom Opacity entry on the crossfade preset. A file that already holds "Tabs/select/panel/default" has it renamed in place to the incoming side, so every frame that played it still does.
