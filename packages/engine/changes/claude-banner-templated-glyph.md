---
engine: minor
---
Banner draws its tone glyph from one part templated on the tone (`status-{tone}-solid`) in place of four parts, one per tone (#2797). The glyph per tone is unchanged; the layer is named `toneGlyph` in every member, and an update renames the old layers in place. A brand's icon map now follows a templated glyph: mapping or redrawing `status-danger-solid` reaches Banner's danger member, and a brand with no icons block builds byte-identical.
