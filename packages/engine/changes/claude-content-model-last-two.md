---
engine: minor
---
Every component definition with content props now says what they hold (#5072). Progress and Menu item were the last two. A long Progress value wraps, as its label does. A long Menu item shortcut keeps one line, and the label wraps beside it. In Pagination, long previous and next words now wrap in code; a page number still keeps one line. Each component's page states the rule under what to do in code. The design file still holds a Progress value and Pagination's previous and next words on one line. The model ships in `components.ai.json`, the component-defs export and each component's "What it holds" table. The component contract, the token contract and the executor are unchanged.
