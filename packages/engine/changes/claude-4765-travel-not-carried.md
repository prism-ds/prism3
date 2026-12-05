---
engine: patch
---
In the plugin, the Tabs underline, the Switch thumb and the Segmented pill each say their travel is not carried yet (#4765). Their animation styles still write no Position type, so each plays Figma's default. The style guide's row reads "Position (not carried yet: where it travels from and to)", and Apply Theme names each one as a value not written, because how Figma plays a travel is not settled.
