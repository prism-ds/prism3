## (2026-12-05) — The Tailwind compile arm compiles a spring-eased preset (#4757)

Found in the #4756 review. `check:shadcn`'s `[MOTION-UTILITY]` arm (`packages/tokens/check-shadcn.mjs`) runs stock Tailwind over every committed brand's presets. No committed brand plays a preset on a spring, so the arm never compiled an `ease-<preset>` whose value is a `linear()` curve. If a Tailwind release stopped accepting `linear()`, or the projector mangled a spring's curve, no gate would fail.

### The sample

The gate now builds one synthetic brand at run time and runs it through the same loop as the committed ones. It takes the canonical example, `examples/prism3.design.md`, and makes two typed edits: the id becomes `spring-sample`, and `motionPersonality` gains `presets: { press: { easing: spring.bouncy } }`. The engine CLI compiles it (`--tailwind --shadcn`) into its own handoff under the gate's temp dir, the same path a brand author's export takes. Nothing is committed and no committed brand changes. No motion token, preset or spring is added: `press` and `spring.bouncy` are both already on the shared scale, per the owner's rule of 2026-11-28 (no new motion primitives). Each edit must hit exactly once, or the gate fails `[MOTION-UTILITY] premise: … cannot be built`. If the example is reworded, the sample fails loudly rather than quietly turning into a copy of the example.

`bouncy` is the one shared spring that overshoots, so its curve carries stops above 1. Those are the values a lossy Tailwind or projector would most likely clamp.

### The expectation (docs/34)

The expectation is typed in the gate and never read from the emitter. `SPRING_SAMPLE` types ζ = 0.6 and k = 800, and the synthetic tree's `motion.spring.bouncy` must carry exactly those values (premise). The gate then computes the spring's position x(t) with its own copy of the underdamped formula. It does not import `spring.ts`. The compiled `ease-press` must be a `linear()` that:

- runs from 0 to 1;
- peaks at 1.09–1.10, the band around 1 + e^(−ζπ/√(1−ζ²)) = 1.0948;
- has every stop but the last within 0.0055 of x(t), with the stops evenly spaced over the compiled `duration-press` (the engine's 0.005 bound plus 3-decimal rounding).

The last stop is held to 1 rather than to x(T), because the CSS steps the final 0.1% at once (`spring.ts`). The check reads both the easing and the duration from Tailwind's output, so a spring played over the wrong duration also fails. A run that compiles no spring-eased preset fails `no spring-eased preset was compiled`. The existing `[MOTION]` and `[MOTION-UTILITY]` checks against the tree also cover the sample, as they cover every brand.

### Mutations, each failing by name

Each was committed `wip:` first and restored with `git reset --hard`.

- **`motionValue` (`web-themes.ts`) returns `ease` for a spring's curve.** Fails with `[MOTION-UTILITY] spring-sample: ease-press computes ease, not a linear() spring curve`, plus the tree-comparison lines in the theme, the registry item and the compiled CSS.
- **The synthetic spring dropped** (the `motionPersonality` edit leaves the line unchanged). Fails with `[MOTION-UTILITY] spring-sample: ease-press computes cubic-bezier(0.2, 0, 0, 1), not a linear() spring curve` and `no spring-eased preset was compiled, so a broken linear() easing could pass`.
- **One stop corrupted** (`0.527` → `0.627`). Among its four failures is `[MOTION-UTILITY] spring-sample: ease-press stop 10 of 72 is 0.627, but the bouncy spring is at 0.5274 at 50.0ms of 360ms`.

### Cost

The gate now makes one more CLI compile and one more Tailwind run, a few seconds on `check:shadcn`.
