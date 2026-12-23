---
engine: minor
---
Four more component definitions carry a content model (#5072, batch 4): Progress, PageNav, Banner and Popover. Progress's label wraps beside its value text, which keeps one line. PageNav wraps whole items onto a second line. Banner's title and body wrap, and the body's length is two sentences, from the definition's own "one or two sentences". Popover's title wraps and only its body scrolls. The model ships in `components.ai.json`, the component-defs export and each component's "What it holds" table, and the definitions still to model fall from 13 to 9. The component contract, the token contract and the executor are unchanged.
