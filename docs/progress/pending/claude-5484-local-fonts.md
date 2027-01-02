## (2027-01-02) — The web can list this computer's fonts (#5484)

Q-CT27 A. On the web, "Show fonts on this computer" under the font families asks the browser (the Local Font
Access API, Chrome and Edge on a computer) and then "Add font family" and the Arabic font field search that
list, as the plugin's search Figma's.

- **Held in memory only.** Not saved, and nothing sends it.
- **Not the plugin's list.** `HostFonts` says what Figma can load and decides a name's mark; this one only fills
  the search list, so the web's "Installed" mark is still the drawing probe's.
- **No press** where the browser has no such call, and none in the plugin.
- **Refused** (or an empty answer) says so, keeps the press, and leaves the field a plain one.
- **Tests** stand in for the browser's call: Chromium here answers with no fonts.
- **Headings and Body** arrive with #7198; their fields take the list with `comboFonts` once both are on `main`.
- **Draft words:** the button, the two lines and the list's name.
- **Size:** Studio's script grows 415 B gzip; the chrome CSS 4 B. The script was already over its warning size.
- **Pictures:** `docs/superpowers/notes/5484-local-fonts/`.
- **After the review.** The browser's answer is announced ("Waiting for the browser to share its fonts.", then the
  count or the refusal). The press stays focusable while it waits; once the fonts are listed, focus moves to "Add
  font family". A redraw from the font list keeps what is typed there. The waiting words are DRAFT.
