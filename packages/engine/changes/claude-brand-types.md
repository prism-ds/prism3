---
engine: patch
---
`brandTheme` refuses a brand field whose value is the wrong type, naming the field and what it takes: "name: 2026 is invalid — must be text". The CLI and the MCP server already refused these through the published schema. A setting left blank (`linkPalette:`) reads as one not set, as before. A number written in quotes, or a gradient stop with no position, was taken and is now refused, as the schema always said. A brand that passes the schema builds as before.
