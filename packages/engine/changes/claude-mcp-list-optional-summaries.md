---
engine: minor
---
The MCP's tool list is smaller, so new brand settings fit (#6203). The brand schema that `theme_brand` carries in the tool list no longer gives a one-line description for an optional field. It still gives every field's name, type, allowed values, range and default, and the required fields keep their descriptions. `list_levers` says what each field does, and `list_levers` with `describe` returns a field's full text. The list went from 54,989 characters to 48,879; its limit is unchanged.
