---
engine: minor
---
Dialog states an end panel's width cap in its prop text and its phone story in its usage (#4976). The `size` and `placement` descriptions now say an end panel is 480px wide and at most the viewport width less 48px, which only the 1.4.10 Reflow line said before. The usage now prefers full for a form and bottom for a short list below 768px, and tells a design file, which has no viewport unit, to resize an end panel on a small frame to the frame width less 48px (327px on a 375px frame). No variant, property or token name changes; Dialog keeps 16 variants.
