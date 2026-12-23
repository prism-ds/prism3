---
engine: patch
---
The MCP server answers a line that is JSON but not an object, such as `null` or a list, with error -32600 and keeps running.
