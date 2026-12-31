---
engine: patch
---
In the Figma plugin, an icon that Update file switches in a component is no longer read as somebody's edit. Before, a new default icon for Search field left all 84 variants as "changed while the update was running", and the rest of the update wasn't written. An icon somebody chose for a component now stays when hand edits are kept: the update used to put Prism3's icon back. So does one accepted as the baseline. An icon component somebody renamed is no longer read as swapped, while no other component has its old name. The check and the result name each icon replaced for that reason, since one swapped in after the original was deleted looks the same.
