---
engine: minor
---
The example brands state colors sRGB can show, so none opens with a warning (#6353). Aurora's `accent`, and Prism3's
`brand-b-accent`, which copies it, asked for more chroma than sRGB has and shipped as #007cbb. They now state #007cbb
itself. Harbor's `primary` states #006666 the same way. Both main buttons keep their rest color in light. The other steps of
those ramps are built from the stated color, so hover, pressed, links and focus rings turn a little bluer on Aurora and move
by a few digits on Harbor. Every checked pair stays above its floor in every mode.
