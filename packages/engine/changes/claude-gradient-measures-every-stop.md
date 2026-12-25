---
engine: minor
---
A gradient's worst text contrast is now measured at every color stop you place, and along the blend between them (#6099). It was measured at five even points, so a light stop between two of them was missed: a gradient could say white text clears 4.5:1 while it drops to 1.23:1 on one stop. The numbers in the token file, the agent metadata and the Figma styles file follow. The brand schema now refuses what it always described: `samples` is a whole number of 2 or more, `center` is two numbers from 0 to 1, and a gradient has at least two stops. No example brand's output changes, and no token name moves.
