## (2026-12-23) — Clean up lists only styles Prism3 made, and keeps the ones layers use (#6010)

**What changed.** A stale style is offered only with a sign Prism3 made it: the ownership mark (#1884) or a description Prism3 wrote. Sitting in a folder Prism3 uses is no longer one. A stale Prism3 style that layers still use is kept and named with its layers, as a pinned mode is (#5360). So is one whose use Figma can't say. "The brand no longer writes" in Apply Theme's result reads the same rule.

**Why the folder rule had to go.** It dates from #1521, before styles carried a mark. Every style Prism3 has written since #1884 has one, so the folder was only ever wrong about a designer's own style.

**Styles from before the mark.** `isEngineDescription` reads a text style's words against the words the plan uses now, so a dropped rung (`display/2xl`) stops matching when no style says `2xl` any more. The folder rule hid that. A text style whose description opens with its own name's words, which is how Prism3 writes it, now counts too (`describesOwnName`).

**Two styles with one name.** The delete finds styles by name, and Figma allows a duplicate. A stale name is not offered while a style with no sign shares it.

**The clean file's line.** It said every style in the file is one the brand writes, which a designer's own style makes false. It now says the brand still writes everything Prism3 made.

**Trap for tests.** `file-shim.ts` styles answer `getStyleConsumersAsync`. A stand-in without it reads as "couldn't say", so every stale style is kept.

**Needs a check in Figma.** Whether a duplicated style keeps the mark. If it does, an unused copy of a stale style would still be listed.
