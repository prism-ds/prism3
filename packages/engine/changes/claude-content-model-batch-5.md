---
engine: minor
---
Seven more component definitions carry a content model (#5072, batch 5): Pagination and its item, Slider, Nav item, Steps and its item, and Tooltip. A navigation label, a step name and a tooltip wrap, and a page number keeps one line. A navigation label's length is three words, from the definition's own "one to three words". Steps stacks into its vertical list where the row does not fit. Code input carries no model of its own: its cells do. The definitions still to model fall from 10 to two, Progress and Menu item, which each wait for an answer about long text. The model ships in `components.ai.json`, the component-defs export and each component's "What it holds" table. The component contract, the token contract and the executor are unchanged.
