## (2026-12-27) — Captions follow the body font and eyebrows the label font (#5997)

**Engine {{ENGINE_VERSION}}. What changed.** A brand that names its body and label fonts and not the other two got Inter for captions, error messages and
eyebrows. They now follow body and label (owner decision A). `followedGroup` in `theme-type.ts` holds the rule, and `deriveFamilies` applies it for the
brand and for every mode.

**No example brand moves.** Each names all of its fonts or none of them, so no picture or token file of theirs shows the change.
A brand started from a Figma file does move: the seed names body, label and caption, and leaves out eyebrow.

**A mode follows its own body font.** The rule reads the brand's fonts with the mode's laid over them. Filling in the brand's caption
first would have pinned every mode, and an added brand, to the file's body font.

**Two saved brands would have stopped opening.** One lists its caption weights, and its body font lacks one of them. A listed weight the font lacks is refused by
name (#5224), but here the author never chose that font for captions, so the weight moves to the nearest and is noted. The other pins a caption style in
Inter. The pin names the font, so that caption keeps Inter.

**Studio.** In Light, a named font had no way back to Auto. Caption and eyebrow now have one, and it names the text type it follows.
