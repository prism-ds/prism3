---
engine: minor
---
SignInButton hugs its height above a minimum (#1758, owner decision Q2 A). It binds `size.<size>.height` as its Figma frame's minimum height where it bound the same variable as a fixed height, so a label that wraps or is enlarged grows the button. A one-line button keeps its height for every provider at every size at the brand's own density. Google's top and bottom padding now follows density, as Apple's and Facebook's do, and is `space.050` at small where it was `space.075`; its sides and gap stay fixed. Updating an existing file rebinds the height in place. No token name or prop changes.
