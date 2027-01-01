---
engine: patch
---
A slide whose distance is a space step is now linked to that step's variable in its Figma animation style, as a `distance.*` token already is. Before, Apply theme wrote the pixel number, so changing the space step didn't move the slide. A file without the variable still gets the number, and the report names it (#6777). A file with such a slide is told once that Theme is due.
