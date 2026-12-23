---
engine: minor
---
Two tokens can no longer share one CSS custom property (#6102). A property is its token's path joined with hyphens, so an interactive palette named `primary-subtle` and Prism3's own `interactive.primary.subtle-fill` both wrote `--prism-color-interactive-primary-subtle-fill-selected`, and the stylesheet kept the later value while the build said it was clean. A brand whose names do that is now refused, and the message gives the property and both tokens. Figma's code syntax also writes a doubled hyphen once and drops a last one, as the stylesheet does, so a namespace such as `my--ds` names properties that exist. No example brand's output moves, and no token is renamed.
