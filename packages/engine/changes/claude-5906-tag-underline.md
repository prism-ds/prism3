---
engine: minor
---
Under Tag style Underline, a Tag in Figma is as tall as in code and its docs: 20, 24 and 29px in most brands, where it
was 1px taller. The line under the tag is now drawn outside the layout, as code's inset shadow is, so it takes no
space, and a selected, hovered or pressed tag no longer holds 1px of padding for it. Update file applies both to a Tag
already in a file.
Pill tags don't change.

Reader summary:
- `tag`, `tag-group`: Under Tag style Underline, tags are 1px shorter in Figma, matching code.
