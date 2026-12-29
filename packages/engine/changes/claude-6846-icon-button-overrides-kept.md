---
engine: patch
---
Figma plugin: Update file keeps everything set on a placed Flush icon button when it moves the button off the old primary component (#6846). Colors, prototype links, opacity, pinned modes and notes are compared by value and written back where Figma dropped them, and a link to an old variant goes to the new one. A button Figma won't take a change on stays on the old component as it was, with its copies in placed components, is named in the result, and no longer stops the update. In Clean up, an empty page a move left behind starts unticked, and an agent's `prune` never removes one.
