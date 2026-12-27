---
engine: patch
---
In the Figma plugin, an edit made after Prism3 writes to the file is its own undo step (#6717). One undo takes back that edit, and the next takes back the whole write. Before, one undo took back both, and nothing said so. The same holds for a run that was stopped or that failed partway, for one cut short by closing Prism3, for the History row and the agent's result that are stored right after a run, and for the choices Prism3 keeps in the file without a run: the add queue and the Docs settings. No token, component or committed file changes.
