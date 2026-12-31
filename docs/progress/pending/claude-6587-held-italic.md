## (2026-12-30) — The held italic control shows an added brand's choice in its generated modes (#6587)

`addedBrandItalics` looked a mode up in the input's `customModes`. A mode the engine generates (an added brand's high
contrast, or the light or dark it wasn't given) is only in the resolved theme, so the control read the main brand's
choice while the preview drew the added brand's. It now finds the brand's stored mode through the resolved theme's
record. The control stays held there, and nothing is written.
