---
engine: minor
---
A gradient writes at most 32 color stops for Figma (#6262). `samples` had no upper limit, so 10,000,000 was accepted. A brand file, a command or an agent that asks for more is now refused, with "it takes a whole number from 2 to 32". A brand already saved with more still opens, and 32 are written. The default is still 5. The agent metadata now says "at its worst point" and "everywhere on the gradient" where it said "sampled point", because the contrast is measured along the whole blend. No ratio and no token value changes.
