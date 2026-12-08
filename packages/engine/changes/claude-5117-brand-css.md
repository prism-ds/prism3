---
engine: minor
---
Every brand gets the full token CSS that `@prism3/tokens` ships for the house brand (#5117, owner decision A on #4180): `cli.ts --css` and `export_theme` with `css` in `include` write `css/<id>.css`, every token as a CSS custom property under the brand's own root, the light defaults on `:root, [data-theme="light"]`, one block per mode, the system-dark rule and the reduced-motion rule. The file comes from `packages/tokens/sd.ship.mjs`, the stock Style Dictionary build, which now takes `--brand <id> --in <dir> [--out <dir>]`; the engine runs it as a process (`brand-css.ts`) and imports no dependency. The house package builds byte-identical. `prism3-build-ui` rule 3 points at the new output in place of #5105's stopgap. `CONTRACT_VERSION` is unchanged.
