# multi-pin-spike-5534

Throwaway spike for #5534 (more than one pin per palette). Scratch branch only, never merged.

It answers: where each Univers L* target falls on Prism3's 20 steps; what an extra pin does to a
ramp when it is pinned exactly at its step (reading A) or only suggests it (reading B); which ramp
contracts hold with 0 to 3 extra pins on three sets; and which failure cases a validator must refuse.

Run from the repo root:

    npx tsx tools/multi-pin-spike-5534/spike.ts > tools/multi-pin-spike-5534/report.md

No gate: it is research, and its multi-pin ramp is a copy of `generateRamp`'s math, not the engine.
The script checks that copy is byte-identical to `generateRamp` for a single anchor on every set.
Every message string in it is DRAFT (#5534).
