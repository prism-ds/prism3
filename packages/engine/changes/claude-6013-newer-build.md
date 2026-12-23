---
engine: patch
---
Plugin: an older Prism3 no longer writes to a file a newer published release wrote (#6013). Theme, each component set and the Docs settings record the release that wrote them; a build from a folder records nothing, so it locks nobody out. When the file names a newer release, nothing is listed as due, every write is refused with the reason and how to update, and the file still opens and reads. Files with no such record work as before. An agent's write is answered `newer-file`. A Docs save also keeps the fields it doesn't know.
