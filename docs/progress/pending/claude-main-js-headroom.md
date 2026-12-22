## (2026-12-22) — The provider marks' artwork is packed in the plugin's main thread, 50 KB (#5783)

**What changed.** `release/main.js` goes from 2,496,168 to 2,445,844 B, under a ceiling that doesn't move. `share-mark-shapes.mjs` already wrote a shape that several marks draw once. It now also packs each long shape, and shares the markup the documents repeat around them. All 86 documents are the same strings when they're read. The panel, the offline panel and Studio don't change.

**Why path data packs so well.** It uses about 20 characters, so most of printable ASCII is free, and each free character can stand for a run of digits the marks repeat. That takes 126 KB of shapes to about 74 KB with a five-line unpacker. A stronger packer would save about 10 KB more and needs a real decompressor. Quotes, the backslash, `$` and `/` are never codes, so packed text can't end a string or spell a path, a URL or a closing tag. Nor is `!`, which the voice check reads as shouting.

**Launch does less, not more.** Each document is a getter, so a mark is unpacked when something reads it. At launch that is only the payment tiles, because `provider-logo.ts` reads each one's first fill.

**What holds it.** `test-share-mark-shapes.ts` compares every document with the engine's own, and builds the main thread with the plugin list `build.mjs` names: a shape left whole, a piece written twice or a document built at launch each fails by name.

**What is left.** The component definitions' prose is the largest text in the file, and #5710 says why it can't be dropped: the as-built record hashes the whole definition. It could be packed the same way, since the definition would be equal once unpacked, but English uses nearly all of printable ASCII, so it needs a real decompressor.
