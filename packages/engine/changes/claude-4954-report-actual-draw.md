---
engine: patch
---
Plugin: Update file's line for each set names the canvas labels, backdrops and usage panel its draw drew, not the ones the check listed (#4954). A draw that was skipped, because no single set had that name, Figma refused the write, or the set has no canvas labels, still read as drawn. Each part is now credited only from that set's own draw, and a part that was due and not drawn reads as still to draw, in the check's words. A run with a part still to draw is headed `⚠ N to draw`, or `⚠ Updated N sets · M to draw` beside sets written, never "up to date". No committed artifact moves.
