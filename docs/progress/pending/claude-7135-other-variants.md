## (2027-01-01) — The Variants sheet shows every property and optional part, by rule (#7135, step 3)

**What changed.** Under Sizes and States, a component's Variants sheet has Optional parts, and a table for each property no table above shows. What
to draw is read off the set in the file (`other-variants.ts`), never from a list, so a property added to a component shows by itself.

- **Two rules.** A part that is switched on and off is shown the other way from its default, by itself, and then all of them on. Any other property has each value
  once, with the rest at its default. The name of a part that is off by default is tinted, and its example keeps
  the usual ground (Q2 B, owner): a tint under it showed through a see-through piece such as Banner.
- **A piece that is nothing but a see-through fill stands on a checkerboard** (Q3, owner), Veil today. The rule is `see-through.ts`, read off the piece, so Scrim
  would have it too if it had a sheet: it is a single component, and those get none. All its squares are one imported shape, two layers for each example.
  The squares are the field border's gray. The line color the tables use was too faint under a dark Veil in dark mode.
- **A value the default can't show moves the whole row.** Button's flush inset is for text buttons only, so Inset is shown on text, and the line says so.
- **Where no place has every value**, each is at its nearest and its name says what else differs. Only Sign-in button and Wallet button need it.
- **A part the default variant doesn't have** is switched on the nearest one that has it, and its row says so. Banner's neutral icon, Tag's check and Progress's
  message are like that: on the default nothing changed, and the row looked broken. Found by looking at the pictures; no test had asked whether a layer was there.
- **Very tall pieces are drawn smaller**, one scale for the table, so none is over 320 tall. The line says the scale.
- **The line "Not shown here" goes away by itself**, as it is read off what the tables show. It stays for a component whose set gains something no rule covers.
- **Trap: a part switched on makes an example taller than its variant**, and its height is known only once Figma has laid it out. So the rows are evened at the end, with the anatomy's numbers.
- **Not measured:** how long it takes in real Figma.
