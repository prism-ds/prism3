---
engine: minor
component-contract: additive
token-contract: additive
---
Card row is a new component: cards of any kind in equal columns, under an optional title and a View all link (#2934). It is two, three or four across on a desktop, two on a tablet and one or two on a phone, measured on the row's own space, and the cards grow with the page. In Figma the slot holds a real grid: set Columns on it, and swap or duplicate a placeholder card, which keeps filling its column.

A brand can set the space between cards (`layout.cardGap`, "Space between cards"): the page gutter, which is where it starts, or one step of the spacing scale. It is a new token at each breakpoint, `grid.<breakpoint>.card-gap`, and one new Figma variable, `grid/card-gap`. The component export's format is 2.1: a part's spacing may carry `columnGap`, a grid's space across. No component that shipped before changes.
