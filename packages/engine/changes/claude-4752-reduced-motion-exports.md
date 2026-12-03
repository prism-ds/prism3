---
engine: minor
---
The Tailwind theme and the shadcn/ui registry item now honor reduced motion (#4752, owner decisions of 2026-12-03). Each motion preset's duration, and each exit half's, lives in a variable on `:root`, `--motion-duration-<preset>` or `--motion-duration-<preset>-exit`. A `@media (prefers-reduced-motion: reduce)` rule sets it to the preset's reduced duration. The `@theme` key stays `--transition-duration-<preset>` and now reads that variable, so `duration-<preset>` and `duration-<preset>-exit` slow down for a user who asks for reduced motion, and no class name changes. In the registry item, `cssVars.light` carries the variables and `css` carries the rule. `TAILWIND_MAP_VERSION` is 1.3.0 (names added); `SHADCN_MAP_VERSION` and `CONTRACT_VERSION` don't move.
