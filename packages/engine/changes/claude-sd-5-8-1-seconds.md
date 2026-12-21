---
engine: minor
---
The token CSS (`@prism3/tokens`, `cli.ts --css` and `export_theme` with `css`) is now built with Style Dictionary 5.8.1, and two kinds of value are written differently. Names don't change, and neither does the DTCG.

- **Durations are in seconds.** `--pds3-motion-duration-ms-200` holds `0.2s`, where it held `200ms`. CSS reads the two as the same time. A script that reads the property and assumes ms needs to read the unit.
- **A translucent color keeps its exact alpha.** `--pds3-core-palette-black-alpha-10` is `rgba(0, 0, 0, 0.102)`, the value the DTCG states, where it was rounded to `0.1`.
