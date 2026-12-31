## (2026-12-30) — The theme skill says an added brand color reaches no role by itself (#6359)

**What changed.** The `brandColors` row in `levers.md` says an entry only makes its palette, and names
settings that put it to use.

**Why / what a diff cannot show.** Checked by compiling the harbor example with an added orange: no token
outside the palette itself refers to it, under the name `orange` or `accent`, and with
`actionPalette: orange` the action roles do. Items 1 and 2 of #6359 (a detached component, a protected
page that did change) are new rules for the owner, so `prism3-rebind` is unchanged.
