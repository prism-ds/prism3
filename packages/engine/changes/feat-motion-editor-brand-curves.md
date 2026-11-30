---
engine: patch
---
The motion editor can ask the engine about a brand's motion before it writes it. `motionRefusal` runs the checks a theme build runs on motion (each brand curve, the easing roles, every preset slot and track override, and each mode's easing re-points) and returns the engine's own refusal, or nothing when the motion is valid. Studio's brand curve editor uses it to refuse an edit in the engine's words before any write. The modes' easing check moved into its own function, `modeEasings`, unchanged, so a theme build and the editor run the same code. No emitted file changes.
