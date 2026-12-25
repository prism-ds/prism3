## (2026-12-25) — Scrim is built as `scrim`, so Dialog finds it (#6201)

**What changed.** Building Scrim leaves a component named `scrim`. A file built before this holds `scrim/Component`:
building Scrim again or running Update file renames that one in place, and Dialog draws its scrims from it either way.
`EXECUTOR_REVISION` 98, reach `scrim`.

**Why / what a diff cannot show.**

- **The cause.** Scrim is the only def with no variant axes, so its planned member name is empty. The executor wrote that
  name and read it back to form the final one. Figma does not keep an empty name: it answers `Component`. So the build left
  `scrim/Component`, a second build found no `scrim` and added another, and Update file found none.
- **Why no test saw it.** The stand-in kept the empty name. It now answers `Component`, as Figma does. That Figma does is
  inferred from the name the audit found in a real file; nobody has watched the write.
- **The other components others look up are not reached.** Icon, Provider logo and Spinner have an axis, and Page nav and
  Popover are sets whose one member has a coordinate, so none is ever given an empty name.
- **Ownership is the stamp, never the name.** A designer's own `scrim/Component` keeps its name.
- **Each rebuild before this added another.** One takes the name. The rest stay, because an instance may be placed from
  them, and nothing is deleted.
- **#6142's check for a component somebody else added meanwhile read the name back too.** It merged with no conflict. With a
  designer's `scrim/Component` on the page it would have taken the new Scrim for a second copy and removed it. Both now use
  the planned name, kept by node.
- **An update never makes the build's rename.** Its own check plans it. So a `scrim` deleted while an update runs isn't
  replaced by a leftover (#5890).
- **`test-roundtrip` built Scrim as a set,** which the plugin never does. It now builds a def with no axes as the plugin
  does.
