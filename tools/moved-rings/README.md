# `tools/moved-rings/`

**Which focus rings in this Figma file look moved by hand?** (#6294)

Update file puts a moved layer back, and in a variant built before #6965 nothing recorded where the layer was, so the check can't
list it. Run this on a copy of the file before the first update, and look at what it lists.

`moved-rings.js` only reads. It sets nothing, makes nothing and deletes nothing. `selftest.ts` runs it on a stand-in that throws on
any write.

## Run it

**In the console.** This needs the Figma desktop app, or Figma in a browser, and edit access to the file.

1. Duplicate the file, and open the copy.
2. Open the console: in the desktop app, Plugins › Development › Show/Hide console. In a browser, its developer tools.
3. Paste the whole of `moved-rings.js` and press Enter. If it says `figma is not defined`, open and close any plugin, then paste again.

**Through the Prism3 bridge.** This needs a dev build of the plugin, since a release build has no `run-code`. Send `run-code` with
`args.code` set to `return ` followed by the whole file, and `args.timeoutMs` set to `300000`. `codeFile` alone won't do: without the `return`, the
command ends before the script does. The script writes nothing, but the plugin keeps its own Agent link notes in the file while it is connected.

## Read it

- **The first line** counts the rings it read. If it found none, the result says nothing about the file.
- **LOOK MOVED:** the ring isn't as far from the left edge as from the top, or is no longer out of the flow. Prism3 has always placed it
  the same distance from both. Select it by its set, variant and page, and compare it with the same ring in another variant.
- **MAY BE RESIZED:** left and top match, but right or bottom doesn't. This is a weaker sign: it assumes Figma stretched the ring each time its
  component changed size, which hasn't been checked in a real file.

A long list, or a whole set in it, points to Figma or an older Prism3 rather than a person.

## What it misses

A ring moved equally both ways, or by a pixel or less, and every other kind of layer: spinners, badges, pinned icons and bars.

## Gate

None. It answers a question about a person's file. Run `npx tsx tools/moved-rings/selftest.ts` after changing it.
