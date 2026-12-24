---
engine: patch
---
Three fixes to Apply Theme in the plugin. A font family whose normal weight is called Book or Roman now gets that weight, where it got Medium or Light (#6018). Roman is used when a family has both, and Regular still comes first. Theme no longer reads "Up to date" after a run that left something out (#6017): after a refused value it stays due, and after a missing font its row names the font, then becomes due once the font is installed. A brand too large for Figma to store, usually one with a very large icon set, is refused with its size before anything is written (#6020). Before, its variables were written and the brand was not kept. No emitted artifact changes.
