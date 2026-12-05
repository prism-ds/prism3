---
engine: minor
---
The spinner's exit now names `motion.delay.min-show`: once shown, the host keeps it at least that long, so a fast result doesn't flash it (#4973). The `prism3-motion` skill's spinner recipe binds the same token, as the Progress recipe already does. Before, the spinner's exit was "none". No token is added and no name moves.
