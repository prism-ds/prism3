---
engine: patch
---
Drawing the style guides reads the file far less. Recording a table took a number of reads that grew with the square of
its cells, and planning the tables looked up each variable's role again for every cell. Both now grow with the table. The
drawn tables and the record of them are unchanged.
