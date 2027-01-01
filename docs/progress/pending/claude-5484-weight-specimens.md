## (2026-12-31) — The five weight numbers are on Type's first view (#5484, Q-CT16 A)

The number behind each weight name was five rows behind Show advanced, under Every text type. It is now
its own section on Type's first view, five specimens side by side, each "Ag" drawn at its number. The
name, the button, the value picker and what a pick writes are unchanged; the open picker sits under all
five.

- **The engine's lever list still says `advanced: true`** for `typography.weightRoles`. Changing it is an
  engine change, so `test-pages.ts` names the one key the owner moved (`FIRST_VIEW`).
- **The sample draws as the picker's samples do:** the face of the type that uses the name, the nearest
  weight it has, synthesis off.
- **Type has one fewer name-and-value row pair**, so the #3337 rhythm sweep's floor for it is 3.
- **Size:** Studio's script grows 217 B gzip and the chrome CSS 568 B; the row rules the tiles replace are gone.
- **After review:** the tiles have class names of their own. The first version reused `p3-tweight`, which
  Motion's easing rows and preset slots also carry, so their layout changed too. The shared rules are as
  `main` has them; chrome CSS is 14 B larger than the reviewed head. The `5484-specimens` section now
  checks that each Motion row is one line and that a weight edit scrolls the preview.
