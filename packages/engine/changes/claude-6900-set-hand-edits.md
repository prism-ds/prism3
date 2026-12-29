---
engine: patch
---
In the Figma plugin, Update file keeps what somebody set on a part inside a set, such as a number typed on a step in the Steps set or its line turned back on, an icon recolored inside a part, or a button swapped in Dialog's footer, and names it. Before, the check counted no edit there and the update put Prism3's own value back without a word. In a file from before this, a part whose values moved since the last update and aren't the ones Prism3 sets is kept and named too, since nobody can say whose they are. An update also no longer says a placed Steps lost its line when the line is still on, and its count holds every copy that shows it.
