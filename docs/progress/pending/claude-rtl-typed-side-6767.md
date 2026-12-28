## (2026-12-28) — Three fields say how to keep typed text at the right on an Arabic page (#6767)

Text field, Textarea and Search field now ask for `text-align: match-parent` (with `-webkit-match-parent` before it) and `dir="auto"` where a developer reads it: `accessibility.aria`, which the component page and `components.ai.json` carry, Password field included. The right-to-left entries under `anatomy.codeOnly` say it too, but those are maintainer-only (#1623): review caught that the first version reached no shipped page. The public right-to-left guide says the same. {{ENGINE_VERSION}}.

Measured in Chromium 151 first, for all three, in a `dir="rtl"` page with `dir="auto"` on the field: an empty field, English text and digits sat at the left without the two lines, and at the right with them. Arabic text, and a line that starts with the right-to-left mark, sat at the right either way. The same lines also move Arabic text typed on an English page to the left, with its label.

When measuring a textarea's ink, set `resize: none`: the grip paints at the far corner and reads as text. Safari and Firefox were not checked.
