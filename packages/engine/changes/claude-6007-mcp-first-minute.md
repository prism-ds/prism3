---
engine: minor
---
The MCP server answers an agent that is building UI in one or two small calls (#6007, #5993).

- **`get_tokens`, a new tool.** It looks tokens up by name for a brand. A token (`color.text.secondary`, or its CSS name) returns its value in every mode, its CSS name, when to use it, when not and its contrast. A group (`radius`, `color.text`) returns each token in it with its value and one line of guidance. Several names fit one call. A name that isn't real returns the nearest.
- **`get_component` says which size or state each token is for.** Under a part, a property is one token when it never changes, or a map such as `{ "size=small|medium": "space.100", "size=large": "space.150" }`. It was a bare list, so a reader of the old shape needs a change. It also returns the accessibility rules, and the sizes no token holds, such as a button's minimum width, under `fixed`.
- **`variant`, a new argument of `get_component`.** `{ "size": "large", "state": "hover" }` returns that variant alone: each part with one token per property, in about a tenth of the length. What you leave out takes the component's default, or the nearest value that goes with the rest. A combination that doesn't exist is refused, with what does go together.
- **The first instructions start with building UI**, then authoring a brand, and send an agent holding a BrandInput to `theme_brand`.
- **`export_theme` answers with the absolute `directory`** it wrote to, beside the relative `outDir` it was given.

Every existing tool name and argument works as before. An answer that would pass 25,000 characters leaves out the WCAG list, then the values, and names them in `omitted`.
