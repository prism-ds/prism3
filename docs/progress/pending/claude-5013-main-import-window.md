## (2026-12-22) — Studio's `main.ts` loads without a `window` on the web host again (#5013)

**What changed.** The leave-page guard (#3982) is made on the first `syncLeaving` call instead of at module load, so `apps/studio/src/main.ts` again runs nothing while it loads (#896). `entry.ts` already makes that first call right after `initSession`, so the prompt arms at the same moment as before. `apps/studio/README.md`'s claim is true again and is unchanged.

**Why nothing caught it.** The Figma host skipped the read, and no Node suite imported `main.ts` on either host. `apps/studio/test-main-import.ts` now imports it in a fresh process per host with `PRISM3_HOST` as the only define, then drives the prompt's wiring against a recorder. Two processes, because the define and the module are both read once per process. The two source-reading arms in `test-leave-guard.ts` follow the new spelling. #1837 can proceed.
