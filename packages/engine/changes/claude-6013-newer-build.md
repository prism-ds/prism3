---
engine: patch
---
Plugin: an older Prism3 no longer writes to a file a newer one wrote (#6013). Theme, each component set and the Docs settings record the build that wrote them. When the file names a newer build, nothing is listed as due, every write is refused with the reason and how to update, and the file still opens and reads. Files with no such record work as before. An agent's write is answered `newer-file`. A Docs save also keeps the fields it doesn't know.
