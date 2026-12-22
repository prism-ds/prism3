## (2026-12-22) — The agent link counts how many instances each size has (#5556)

**What changed.** A read-only agent command, `size-usage`, counts the instances of every size of every component set in the open file, and says where the ones a person placed are.

**Why / what a diff cannot show.** It is the plan's first step, its own PR so it can be used before Update file deletes anything: the owner picks which sizes to turn off from counts, not from memory. Every instance falls in one of three groups by what would have to change before its size could go: placed by a person (a designer's own component counts, because Prism3 will not rewrite it), a layer of something Prism3 draws, or a layer of another instance. A usage panel's specimen is an instance inside a block instance, so the panel is tested before the enclosing instance; the other order files it under other instances. A variant Figma does not list instances for is `uncounted`, never zero. Instances in files that use the library cannot be read by any plugin call, so the answer always says they are not counted.

**Not measured:** how long it takes on a real file with thousands of variants. The shim answers at once. The first run on the Mac should record it.
