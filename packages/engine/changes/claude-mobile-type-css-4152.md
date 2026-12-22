---
engine: minor
---
The token CSS gives a phone the phone type sizes (#4152). Every brand emits `out/<brand>.mobile.media.tokens.json`: each fluid type style at its phone size, with the letter spacing that size gives. A mode whose phone values differ from the base's, such as one with italic headings, also emits `out/<brand>.mobile.<mode>.media.tokens.json`. The shippable token CSS builds them as `prism3/mobile.css`, under `@media (max-width: 767.98px)`, and joins it into `prism3.css` after every theme block. From 768px up, every value is what it was. No token is added and no name moves.
