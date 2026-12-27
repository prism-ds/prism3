## (2026-12-27) — Buttons shows pictures in its details, with the specimen under them (#6749)

In the plugin, Buttons was the one family on Components whose details showed one sample and no pictures. It now has the
picture, sets, states and modes every other family has, and the specimen stays under them (owner, Q-PIC3 B, #6586,
#6598). The web shows no pictures yet, so it doesn't change. No engine file changes.

The change is one condition in `preview/components.ts`, plus marking each drawn picture a specimen in
`preview/picture.ts`. Without the mark the panel's legibility check reads a picture's words as the tool's own and fails
on "Button" at 3.22:1. The other families never tripped it because that check only visits Components with Buttons in
focus. The line that stands in for a picture that can't be drawn is the tool's own words, so it is not marked.
