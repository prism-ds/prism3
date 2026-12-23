---
engine: minor
---
The token check (`score_consumption` and `cli.ts score-consumption`) reads a wrong name by what it means, not by its spelling (#5995). `--pds3-color-text-link-rest` now suggests `--pds3-color-text-link-default`, where it suggested the pressed color; `space.4` suggests `space.050`, the 4px step; `color.text.muted` suggests `color.text.secondary`. A number is matched by its size, common words from other systems are matched to Prism3's, and a role with a wrong last part lists that role's real states. When several tokens fit, none is picked: the result's new `alternatives` lists them, two to eight. A name that means nothing here gets neither. `suggestions` keeps its shape. `get_component` answers a mistyped id (`dailog`) or another name for a component (`modal`) with the component meant.

The check no longer reports the font roles as raw primitives (#5994): `core.font.weight-role.*`, `letter-spacing-role.*`, `line-height-role.*`, `family.*` and the underline are names the brand's `.ai.json` tells an agent to use.
