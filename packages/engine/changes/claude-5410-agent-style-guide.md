---
engine: patch
---
Plugin: an agent's `style-guide` command draws only the tables Docs › Style guides keeps (#5410). If it asks for a table the
file leaves out, by key, collection or type, the whole command is refused before anything is written, and the answer gives
the request that adds the table. With none of those, it draws the kept ones. In a file set to None, it is refused.
The panel and Update file draw as before.
