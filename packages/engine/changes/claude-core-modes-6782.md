---
engine: patch
---
In the Figma plugin and the agent paste, Theme no longer writes over the values a person set in a mode they added to `core`. It used to fill every mode there with the brand's colors and dimensions. It now fills only the modes it is known to have written, and a new `core` variable, fonts included, starts with the brand's value in a person's mode instead of Figma's blank. A mode from before Prism3 recorded its modes counts as a person's: it is not written over, and Clean up still offers it. A font weight the brand drops is kept when a person gave it their own value.
