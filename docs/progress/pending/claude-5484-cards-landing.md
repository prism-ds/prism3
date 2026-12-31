## (2026-12-31) — "Not saved" brings back the message about it (#5484, Q-MS27, Q-MS38)

**What changed.** On the web, "Not saved" in the top bar is a button. Press it, and a dismissed message about saving is back: the browser refuses to keep the work, or another tab has a newer brand.

**Why / what a diff cannot show.**
- **The other-tab message had no way back.** Dismissed, it stayed away for as long as it was true, and with it the only two buttons that end it.
- **"Not saved" stays where "Saved" goes.** With no room in the bar the quiet word is dropped before the brand's name is cut; the button stays, and the name gives way.
- **This branch also lands #6935, #6942, #6944 and #6947 together,** as each touches the same lines. Their own records are beside this one.
