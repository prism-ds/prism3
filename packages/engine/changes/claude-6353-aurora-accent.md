---
engine: minor
---
The example brands state colors sRGB can show, so none opens with a warning (#6353). Aurora's `accent`, and Prism3's
`brand-b-accent`, which copies it, asked for more chroma than sRGB has and shipped as #007cbb. They now state #007cbb
itself. Harbor's `primary` states #006666 the same way. The colors on buttons and links stay as they were on Aurora. The
other steps of those ramps are built from the stated color, so they move a little, and Aurora's focus ring with them.
