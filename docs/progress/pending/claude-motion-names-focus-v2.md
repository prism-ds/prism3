## (2026-12-26) — Nine exports nothing used are deleted (#4275)

**What changed.** Nine of the 13 unused exports #4275 lists are deleted, six in the plugin and three in Studio. No behavior changes.

**What stays.** `scanFigma` is never called, but it makes the compiler prove that the real `figma` fits the file scan.
`naturalCompare` stays while #4488 is open. `specPanelStale` and `ContrastModel` are used now.

**What a diff cannot show.** The plugin's release bundle is unchanged apart from its build stamp. Studio's page is a little smaller:
the bundler had kept `NAME_REFS`, a list spread from three others that nothing read.
