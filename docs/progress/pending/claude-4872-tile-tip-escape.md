## (2026-12-22) — Escape closes Studio's hover and focus tooltips (#4872)

**What changed.** Escape closes a tooltip that shows on hover or keyboard focus, and moves neither (WCAG 1.4.13, "dismissible"). It covers every tile tooltip (Contrast, Reset, Help, Report a problem, Appearance, More, and the plugin's Minimize) and the value a token pill shows on hover on Brand's and Contrast's previews, in the web app and the plugin panel. The tooltip comes back when the pointer or keyboard focus next arrives.

**The press goes on (owner decision B, 2026-12-22).** One Escape closes the tooltip and also reaches an open menu, picker or search field, so each still closes on the first press. A hover tooltip can be showing only because the pointer was left there; the ⓘ's tip, which a person opens on purpose, still takes the press itself (#4225). With nothing else open, Escape closes only the tooltip. The listener is the window's, in capture, because a hovered tile rarely holds focus: a listener on the tile would miss the press. It must not call `preventDefault` either: the dialogs skip a press that is already prevented.

**Why the tip leaves the tile rather than taking a "closed" selector.** The tooltip is drawn by the stylesheet alone, and its one selector is typed in the hover exemption list and `live-css.json`. Taking the node out changes no rule. The rail's area tiles drop their tooltip on purpose (#3553 Q-UI13 A), so `escapeTip` puts back only a tooltip it took out itself.

**The trap.** A press focuses a tile as well as the pointer, so only `:focus-visible` brings a closed tooltip back; otherwise clicking a tile whose tooltip was just closed would draw it again. A test holds it.

**Not in this PR.** Neither kind of tooltip can be hovered (WCAG 1.4.13, "hoverable"), which has a design choice in it and its own issue. "Persistent" holds: a tooltip stays for as long as the pointer or focus does. The move of the tile tooltips onto the shared floating tip is still #4872's.
