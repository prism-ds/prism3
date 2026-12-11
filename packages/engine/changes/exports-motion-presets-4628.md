---
engine: minor
---
The shadcn/ui and Tailwind themes carry the brand's motion presets (#4628, owner decisions of 2026-11-30). Each of the twelve presets adds two `@theme` keys: `--transition-duration-<preset>`, which gives the `duration-<preset>` utility, and `--ease-<preset>`, which gives `ease-<preset>`. Both are literals at the preset's own duration and easing. The Tailwind theme writes them in its `@theme inline` block, and the registry item writes them in `cssVars.theme`. A preset a brand plays on a spring writes its curve as the spring's CSS `linear()` value, which the web-theme handoff now reads from the brand's CSS-only source. The reduced duration, the delay and the exit half stay out. `TAILWIND_MAP_VERSION` is now 1.1.0.
