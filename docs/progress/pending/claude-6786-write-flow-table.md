## (2027-01-01) — One table takes every listed write flow through each situation alone (#6786)

Most plugin bugs of one week were one family: a write flow saying or doing the wrong thing after a Stop, an undo, a set
that waits, or a second window. This is the first half of the table for it: the flows on the issue, each situation alone.
Pairs come after.

### How it runs
The built `ui.html` in an iframe posts to the built `main.js`, over a fresh stand-in file for every row. Words are read
off the panel a person sees: the drawer's title and rows, History's word, and the bar's line with the drawer closed. The
next check is a second panel opened on the same file. Undo is read off the whole file (`UndoFile`).

### What it found
- #7207: an agent's `update-components` is filed in History as "Build set", its preview included.
- #7208: a newer release's refusal reads Failed for Theme, a brand change, adding a set and Docs' Update file.
- #7242: a Stop that arrives just after the next set is announced leaves it unwritten, and its row can read Updated. It
  showed first as a flake in CI.

### Traps for whoever extends it
- A Stop click returns before the plugin has the message. A row that lets the run go on has to wait for it, or it
  passes only when the machine is quick.
- A panel closed part way is a held host call that is never released: Figma ends the plugin. Closing only the page left
  `main.js` running to the end.
- A newer release's stamp has to be written as the write's own message arrives. Written earlier, the panel sometimes
  finds it first and greys the button, and the row differs from run to run.
- A second window has to send `ui-ready` before its Theme will write.
- Reading the drawer before it is open waits the full timeout. It cost 15 s a row until measured.
- With two windows writing at once Figma has one history, so those rows ask only that undoing step by step still gets
  back to the start.
