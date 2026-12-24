## (2026-12-24) — Studio's website leaves out styles only the plugin can use, about 4 KB gzip

**What changed.** #5589 took the plugin's own views off the website: the Updates drawer, its runs and History. Their styles
stayed. The web build now leaves out the rules only those views can match, so the page has room under its ceiling again. The
ceiling doesn't change, and the plugin ships every rule.

**What a diff cannot show.** A rule goes only when every selector in its list needs a plugin-only class. A rule inside an
at-rule stays, which costs a few bytes and keeps the step simple. `PLUGIN_ONLY` in `chrome/esbuild-plugin.mjs` lists the class
families, and `test-shipped-css.mjs` doesn't trust that list: it bundles the website's code with both stylesheets blanked, and
fails if that code names a class whose rules were left out, whole or as the start of a name built at run time.

**For the next lane.** A new plugin-only view adds its class family to `PLUGIN_ONLY`. A website view that starts using one of
those families fails the check by name, and the fix is to take it off the list. Section 3305 used to mount a pretend History
drawer on the website to read its styles; it now checks that the website draws none and ships none of its rules.
