---
engine: minor
---
A brand file no longer holds motion numbers of its own beyond its curves: `motionPersonality.brandOnly`, the stored
spring, distance and gesture values, is removed, and with it the `motion.brand.*` tokens it emitted (#1756). A design.md
or an edit that holds the group is refused by name. A brand already saved in a file or a browser that holds it opens: the
group is dropped, one line names what went, and nothing is written over it until the next edit. Nothing read these values, and no example brand set one, so no committed
output changes.
