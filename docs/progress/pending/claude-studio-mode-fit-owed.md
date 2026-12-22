## (2026-12-22) — The preview's mode control says its fit is owed as soon as it is placed (#4610)

**What changed.** The control sets `data-fit-pending` in the microtask that starts observing its header, not first in the
observer's callback a frame later. A script waiting for the flag to clear can no longer pass inside that first frame.
Nothing users see changes: no style reads the attribute.

**What a diff cannot show.**
- **The line comes after that microtask's own `fit()`,** because `fit` clears the flag.
- **It is set for a hidden header too, on purpose.** The web places the control at boot, before a page is open, so its header
  is not drawn. A first cut raised the flag only for a drawn header, on the belief that the observer stays silent for a
  zero-size box. Measured in Chromium, the first callback does come, and that guard left the web's gap open.
- **The arm picks no moment.** It wraps `ResizeObserver` and reads the flag just before the app's own first callback runs,
  which is where the gap ended. It holds both cases, the web's header not drawn and the plugin's drawn, and that the flag
  then clears.

**Not covered.** The same frame-long gap exists when a page opens later and the header changes size: only the observer
raises the flag there (#5722). `settleModes` waits two frames first for that reason, so keep that wait.

**Mutation.** The new line dropped → `#4610 web 1280, header not drawn: the mode control says its fit is owed before the
observer's first callback …` and the same check for `figma 1280, header drawn`, and no other check in section 24.
