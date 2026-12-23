---
engine: patch
---
Font names with digits first, or with `&`, `+`, `*` and other marks and no space, are now valid in the token CSS: "3270" and "Jost*" were written without quotes. A name holding a double quote, a backslash, a brace, a semicolon, an angle bracket, a comment mark or a line break is refused, by the engine and by the published schema. A gradient's `kind`, `shape` and `interpolation` are held to their listed values in the engine too, as the schema already does.
