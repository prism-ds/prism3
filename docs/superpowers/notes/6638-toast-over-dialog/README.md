# A toast over an open dialog (#6638)

`page.html` is a test page built from the build rules on the Toast and Dialog pages, on the default brand's token CSS. `run.cjs` opens it in Chromium and checks, at 375×667 and 1280×800 and once at 375×400, that a toast covers no button in a pinned footer, that its region, message and buttons are in the accessibility tree, that the keyboard and a press reach them, and that a control with focus is never under it. It isn't a gate, and Prism3 doesn't ship this code.

```bash
npm run -w @prism3/tokens build
node docs/superpowers/notes/6638-toast-over-dialog/run.cjs
```

`page.html?clears=0` is the page before the rule, `?nopad` leaves the body's padding out, and `?outside=1` puts the toast's region outside the dialog, where it is silent and can't be pressed.
