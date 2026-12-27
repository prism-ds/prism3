---
engine: patch
---
In the Figma plugin, Theme writes only what differs (#6595). It used to write every variable and text style again each time, 19,357 writes for the Prism3 brand, whatever had changed, and on a file holding every component that took minutes. Now it reads each value first, in the step it would be written in, and leaves alone one the file holds already. With nothing changed it makes 107 writes, and with one color changed, 126. A value somebody changed by hand is still put back, as before. A variable that links to another keeps its link while Theme runs, where it used to hold a plain value for a moment. Shadow, gradient, grid and animation styles are still written every time. The emitted tokens are unchanged.
