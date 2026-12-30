---
engine: patch
---
In the Figma plugin, an update no longer draws over an edit you accepted as baseline (#6969). Accepting an edit records it as built, so when a later version changed the same variant, the update put Prism3's value back and the check didn't mention it. The check now names such an edit as edited by hand, and the update keeps it unless you choose Overwrite. That covers edits accepted from now on, and those already in a file where another variant that is up to date holds the same value, or where the value is a plain number or color Prism3 would have linked to a variable. An edit on a layer whose color was out of step with its variable is also named and kept now; it was drawn over too.
