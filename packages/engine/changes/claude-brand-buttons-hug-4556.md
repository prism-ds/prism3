---
engine: minor
component-contract: additive
---
**Wallet button hugs by default and gains `fullWidth`, as Sign-in button has** (#4556). Wallet button used to fill its column in code, with no way to turn that off. Its code guidance now has it hug the provider's button, never under the provider's smallest width, and `fullWidth` makes it fill its column. A developer who relied on it filling adds `fullWidth`. Google Pay's own minimums are now stated: 240px for its plain, buy and pay buttons and 160px for the rest. In Figma the button was always drawn hugging, so nothing changes size: the Wallet button members come due because their code notes changed, and a placed button keeps its width, provider, style and size. Sign-in button already hugs and is unchanged. No token is added or renamed.
