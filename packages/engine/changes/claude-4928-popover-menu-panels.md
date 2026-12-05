---
engine: patch
---
Plugin: Update file draws the usage panels for Popover and Menu (#4928). Each is a set of one member, so neither has canvas labels, and Update file checked and drew a usage panel only as part of a set's canvas labels. So the file's read listed both panels as missing, the check read both sets as up to date, and the run drew neither. The check now reads the usage panel of every set that carries one, and the run draws it on its own when the set has no labels. The run's lines name each panel under its own set. No committed artifact moves.
