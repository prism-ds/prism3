---
engine: patch
---
Apply Theme looks up the `space` variable a motion distance aliases only in the collections it writes (#4948), as its other bindings do since #1904. A file that still holds a stranded collection with its own `space/100` no longer leaves `motion/distance/nudge` unbound with a "the file holds two" miss on every Apply: the distance binds the `space/100` Apply wrote. The paste path still looks in the whole file, as the passes around it do. No committed artifact moves.
