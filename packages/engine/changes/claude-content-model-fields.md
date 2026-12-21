---
engine: minor
---
Nine more component definitions carry a content model (#5072, batch 1, the fields): Field label, Field message, Text field, Textarea, Password field, Search field, Card number field, Select and Code input cell. Each says what its text props hold and what happens when the content does not fit, in the shape the six pilots set (#822). A length budget is set only where the definition's own prose states one: Field label's label (3 words) and Code input cell's digit (1 character). The rest leave it unset. The model ships in `components.ai.json`, the component-defs export and each component's "What it holds" table, and the 34 definitions still to model fall from 43. The component contract, the token contract and the executor are unchanged.
