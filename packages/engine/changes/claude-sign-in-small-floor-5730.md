---
engine: minor
---
**Sign-in button's accessibility line states its real heights** (#5730). It said every size is at least 36px high, which is false on a compact brand, where a small button is 28px. It now says small is 36px tall, 28px at compact density, and that every size is at least 140px wide. This is a wording correction in the component's docs: no height moves, no set comes due, and a placed button is unchanged.
