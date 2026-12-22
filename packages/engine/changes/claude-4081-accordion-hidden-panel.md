---
engine: minor
---
Accordion's reports say that its panel is hidden while the section is closed (#4081). The component page's anatomy table and the token usage report listed the panel as "every member", which read as shown on every member; both now say "hidden at expansion=collapsed". The token usage JSON carries the same fact as `hiddenAt`, an added optional field. The component is unchanged.
