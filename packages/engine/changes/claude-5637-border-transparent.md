---
engine: minor
---
A new guaranteed role, `color.border.transparent` (#5637): the border of a box that draws none in one variant or state while another draws one. It holds that border's width, so the box keeps one size. It is fully transparent in every mode, high contrast and added brands included, it has no inverse twin, and an override on it is refused, because every palette step is opaque. In Figma, the 20 component sets that drew an unbound black stroke at 0% on such a box now bind that stroke to this variable, so the panel names it. Nothing visible changes and no size moves. A file built before this needs Apply Theme before Update file, so the variable exists. `CONTRACT_VERSION` 18.2.0 → 18.3.0, one added path.
