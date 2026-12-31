---
engine: minor
---
A motion track's slide distance is a token, `distance.nudge` or a `space.<step>`, and no longer a number of px (#6777).
A brand file that holds a number is refused, and the message names the nearest space step to write instead. Studio's
track settings drop the px field. The agent file's format moves to `prism3-ai-metadata/0.12`; no example brand set a number, so only
that version line changes in committed output.
