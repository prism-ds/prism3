---
engine: patch
---
A brand with a right-to-left script now gets a second, mirrored animation style for the end-side dialog panel, named `rtl/Dialog/end/…`, whose slide comes from and leaves to the left. The existing styles don't change, and a brand without such a script gets none. A file already themed with such a script is told once that Theme is due (#4823).
