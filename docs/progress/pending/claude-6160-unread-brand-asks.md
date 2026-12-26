## (2026-12-24) — Start asks before it replaces a saved brand it couldn't read (#6160)

**What changed.** When a file's saved brand can't be read, starting from a color, a blank, an example, a design.md or a scan now asks first, and says that the next Update file would write the new brand over the saved one (owner decision A). It loaded at once and turned Update file back on.

**What a diff cannot show.** The brand on screen in that state is the demo, which is nobody's work, so `replaceAsks` had nothing to protect. Every source on Start goes through `guardFor`, so one condition there covers them all. A brand that loads but doesn't resolve already asked, since it is on screen as the file's own, and Undo load can return it. The words are DRAFT.
