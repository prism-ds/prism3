---
engine: minor
---
A brand file no longer holds motion numbers of its own beyond its curves: `motionPersonality.brandOnly`, the stored
spring, distance and gesture values, is removed, and with it the `motion.brand.*` tokens it emitted (#1756). A file
that still holds the group is refused by name. Nothing read these values, and no example brand set one, so no committed
output changes.
