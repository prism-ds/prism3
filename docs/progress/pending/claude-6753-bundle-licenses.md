## (2026-12-30) — TokenPress: the bundle carries the license texts of the packages inside it (#6753)

The texts are read from the installed packages and appended with esbuild's `footer`; `banner` is taken, and the build
checks that the `setImmediate` shim stays first.

`jszip` resolves to its prebuilt minified file, so esbuild sees one input and cannot name the four packages inside it.
The list in `build.mjs` is therefore written by hand, and the check holds its own hand-typed copyright lines. pako is
`MIT AND Zlib`: its zlib code's notice sits only in source headers, so it is lifted from `lib/zlib/deflate.js`. The
issue named the MIT text only.

The texts come from the installed versions, which need not be the ones `jszip` was minified with.
