---
engine: patch
---
In the Figma plugin, a copy of a usage panel or a spec is now yours: when Prism3 redraws a panel or Clean up removes one, a copy you placed on another page stays as it is. Each panel now records which frame it is. For one drawn before this, Prism3 removes it only when it sits beside its component set and can't be mistaken for a copy, so an old panel you moved to another page also stays. Drawing specs and removing usage panels or specs in Clean up now save a named version first, and change nothing if Figma refuses the save.
