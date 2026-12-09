---
engine: patch
---
The token contract names the tinted outline wash (#5208). A new corpus member, `minimal-solid-tint`, is the sparse input with `outlineInteraction: 'solid-tint'`, so the 17 `interactive.<color>.subtle-fill.<state>` paths that only a brand on the tinted wash emits, and their `inverse.` twins, are brand-dependent contract names now. Until now no brand set the lever, so those paths were in no corpus member's emission and the contract did not name them. Nothing is emitted differently. `CONTRACT_VERSION` is unchanged at 17.0.0: no guaranteed path moved, and a brand-dependent name never forces a bump.
