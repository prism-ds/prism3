## (2026-12-02) — The shadcn/ui and Tailwind themes carry the motion presets' exit halves (#4760)

#4756 (#4628) gave the two web themes each preset's enter half and held the exits for an owner naming call. The owner
chose the `-exit` suffix (comment 7334552164, 2026-12-02).

### The change

- **`projections/tailwind.ts`** adds `TAILWIND_MOTION_EXIT_PRESETS` (`fade`, `reveal`, `surface`, `settle`, `pop`) and,
  for each, two rows after the preset's enter pair: `transition-duration-<preset>-exit` →
  `motion.preset.<preset>.exit.duration` and `ease-<preset>-exit` → `motion.preset.<preset>.exit.easing`.
  `TAILWIND_MAP_VERSION` is 1.2.0 (names added). The registry item follows through `SHADCN_THEME_VARS`, which spreads
  `TAILWIND_MOTION`, so both files carry the same keys and every surface still runs the one projector
  (`test:export-parity` holds the bytes).
- Additive: no enter name moves, and the exit roles were already in the guaranteed set, so `CONTRACT_VERSION` does not
  move. `SHADCN_MAP_VERSION` stays 1.0.0 for #4628's reason (it versions the per-mode set).
- **`apps/studio/README.md`**: the **Motion.** paragraph names the exit pair. Draft copy, the owner's to settle.

### What holds it

`check:shadcn` (`packages/tokens`, no engine import) extends `[MOTION]` and `[MOTION-UTILITY]`. The exit presets and
the per-file key count (10) are typed in the gate from the owner decision, never read from the map:

- a premise that each brand's tree has exit halves on exactly those five presets, and that at least one exit differs
  from its enter (otherwise a row that reads the enter half could not fail);
- each file carries exactly 10 `-exit` keys, none on a preset without an exit half, each at
  `motion.preset.<preset>.exit.*` read with the gate's own alias walk;
- the pinned `@tailwindcss/cli` 4.3.3 compiles `duration-<preset>-exit` and `ease-<preset>-exit` at those values.

`test.ts` adds `#4760`: an exit half eased on a spring projects `--ease-<preset>-exit` as the spring's `linear()`
curve in both files, while the enter row keeps its cubic-bezier.

### Traps

- **#4752 (reduced-motion durations) follows this and touches the same files.** The exit rows sit right after their
  preset's enter pair, so a reduced row added per half has an obvious place.
