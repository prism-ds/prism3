---
engine: minor
---
The Tailwind theme and the shadcn/ui registry item now carry the exit half of each preset that has one (#4760, owner decision of 2026-12-02: the `-exit` suffix). `fade`, `reveal`, `surface`, `settle` and `pop` each add `--transition-duration-<preset>-exit` and `--ease-<preset>-exit`, so the utilities `duration-<preset>-exit` and `ease-<preset>-exit` hold the exit's duration and curve. A spring-eased exit writes the spring's `linear()` curve. No existing name moves. `TAILWIND_MAP_VERSION` is 1.2.0 (names added); `SHADCN_MAP_VERSION` stays 1.0.0.
