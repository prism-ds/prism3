---
engine: minor
---
Scrim joins the catalog (#5436): the dim backdrop behind a dialog or sheet, one box bound to `color.scrim.default`, category `overlay`. It is the first def with no variant axes: `figmaProperties.emitAsComponents` with an empty `variantAxes` now builds one standalone component named for the def (`scrim`), with no component set, and the schema, projector, build, Update file and round-trip all read it (Q5436.6 A). Scrim replaces the `_scrim-backdrop` furniture template: Set up file no longer builds it, and Dialog's examples draw Scrim instances, so a file without Scrim draws no scrims and says so. A file that already holds `_scrim-backdrop` keeps it until a designer deletes it. `COMPONENT_CONTRACT_VERSION` goes to 5.4.0; `CONTRACT_VERSION` is unchanged.
