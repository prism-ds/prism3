---
engine: patch
---
A release now moves each contract number once (#5976, owner decision of 2026-12-23). A pull request that changes the token
contract or the component contract declares the change in its note as a fix, additive or breaking, and the fold assigns the
number by the highest class in the release. A rename made since the last release is read as the newest one. The changelog
names both numbers and what moved them.
