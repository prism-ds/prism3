## (2026-12-30) — The build-ui skill says what a brand-colored band can hold (#6039)

**What changed.** `rules.md` says that no control goes on a band filled with `foreground.brand`, what the
band's words and icons bind, and what to fill a band with when it has to hold controls. `habits.md` no
longer offers `foreground.brand` for a brand moment without that limit.

**Why / what a diff cannot show.** #6096 fixed the words on the component pages. The skill still sent an
agent to the brand fill for a brand moment with no warning. Measured on the five committed brands
(aurora, harbor, prism3, ref-legacy and ref-standard) against `foreground.brand`, light and dark: `border.focus` 1.00 to 1.41 and `inverse.border.focus` 1.17
to 1.84; both link inks and both primary outline labels at most 1.83; `text.on-brand` and
`icon.on-brand` at least 4.56 in all four modes. In the high-contrast modes the inverse ring does clear
3:1 (3.00 to 4.14), so the rule names light and dark. A style made for brand bands is still #6039's
option B and is the owner's call.
