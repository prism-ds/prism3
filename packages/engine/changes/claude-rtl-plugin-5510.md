---
engine: minor
---
The plugin builds a brand's right-to-left sets (#5510). For a brand that lists components in `rtlComponents`, `build-components` takes `rtl/<component>`, builds the hidden parts it nests first, and puts each on its component's page, in a row of its own under a "Right to left" header. Update file checks and updates them like any other set. One taken off the list stays in the file and is no longer updated. In a file with no Arabic type yet, a set waits for Theme and says so. A set of your own under one of these names is left alone: it is never added to, updated or moved. When a usage panel or a larger set needs the room, the row moves down. A usage panel names its component's right-to-left set in one sentence. A brand that lists none sees no change.
