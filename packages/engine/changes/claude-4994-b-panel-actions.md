---
engine: patch
---
Plugin: four new agent-link commands do what were panel-only actions, through the same code the panel uses (#4994). `add-queue` adds sets to the file's add queue or takes them out, as Components' boxes and Update file's Remove do. `updates-off` turns a set's updates off or back on, as Update file does. `panels-add` adds usage panels to the file, as Docs › Usage panels does, with the same add notice. `style-guide-select` chooses the style-guide tables, and with `add` queues them for Update file, as Docs › Style guides does. `apply-theme` also takes Apply's Skip or Rename choices for collisions, as the panel's Apply sends them. Each answers with the message the panel gets, and the panel updates as it does after its own click. No committed artifact moves.
