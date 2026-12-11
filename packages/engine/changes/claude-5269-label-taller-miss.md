---
engine: patch
---
A Field label line taller than its description's is named (#5269). The usage-panel template pads a Field's label down to the description's first line, and the padding stops at 0, so a label style with a taller line than the body style left the description's first line sitting high, and nothing said so. The template build and its repair now name it: `a label line no taller than the description's (<label style> is <L>px, <body style> <D>px)`. The layout is unchanged; the description is not padded down (owner decision A on #5269). Plugin only; no committed artifact moves.
