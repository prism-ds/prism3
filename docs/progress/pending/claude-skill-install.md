## (2026-12-23) — The build-screens skill installs the token CSS from its tarball

**What changed.** Step 3 of `prism3-build-screens` gives the two commands that install the house brand's token CSS: pack `@prism3/tokens` in a checkout, then install the file. It named the package alone before.

**Why / what a diff cannot show.** The package isn't on a registry, and only its README said so, which someone who has the skill without the repository never sees. Both commands were run as written: the tarball installs in an empty project and `dist/prism3.css` is there.
