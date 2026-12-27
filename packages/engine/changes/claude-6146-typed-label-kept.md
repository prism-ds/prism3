---
engine: patch
---
In the plugin, a build no longer replaces words somebody typed on a label that was missing its property link (#6146). The label stays as it is, the next check names it as edited by hand, and choosing Overwrite puts Prism3's words and link back. A label nobody typed on still gets its link. No set is redrawn for this, and no emitted artifact changes.
