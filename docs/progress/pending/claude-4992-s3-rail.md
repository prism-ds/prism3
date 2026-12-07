## (2026-12-07) — Update file's run collapses to a right rail, and the minimized strip shows it (#4992 S3)

The third step of arc #4992 (boards B3 and B11). While a run goes, the Updates drawer's foot holds **Collapse** beside Stop (board B2's two buttons). Collapse shrinks the drawer to a rail on the same right edge, the left rail's width (60), and the page takes back the rest. The rail shows, top to bottom, Expand ("Show updates"), a ring filled by the rows done with the count in it ("1/3"), the row running now and the run's clock written down the rail ("Tag · 0:41"), and the run's own Stop. Expand, or the top bar's button, opens the drawer again. The run's end takes the rail away (the Done receipt is S4). Hide updates, Escape and the button still close the drawer outright, as S1 and S2 approved. Minimized, the plugin's strip shows what the button shows plus the row running now ("Updating · 1 of 3 · Tag"), in the link's place (a link error still shows first). Its five new strings and the ten calls the boards left open are owner-approved 2026-12-07.

### Accessibility

The rail is a region named "Updates". The ring is one image named as the drawer's head names it ("1 of 3 done"). Expand and Stop are buttons named "Show updates" and "Stop after Tag", reached by Tab. The rail has its own polite line (`update-rail-live`), which names each row as it starts; the drawer's line (`update-run-live`) exists only while the drawer is open, so only one of them exists at a time. Neither repeats a row the other already said: the rail starts from the drawer's last row, and the drawer starts from the rail's. Collapse moves focus to Expand, and Expand moves it to Collapse. A repaint keeps focus on the same rail control, and the run's end moves focus in the rail to the Updates button. Stop, once pressed, is `aria-disabled`, as the foot's Stop is.

### How it is built

`paintRail` in `shell/update-file.ts` draws the rail from the same rows (`RunRows`) the drawer and the button read, so the three never disagree. The clock ticks in place while the drawer or the rail shows. The strip watches the drawer through `watchUpdateRun`; the drawer calls it whenever the line changes. No main-thread change: `release/main.js` is unchanged except for its build stamp. Two Tabler icons were vendored through `vendor-icons.mjs`: layout-sidebar-right-expand (Expand) and player-stop (Stop). The rail's foot keeps clear of the plugin's resize grip.

### Tests

New `test:chrome` section `4992-S3` (light and dark at 1280, light at 380, shard 3). Every expectation is typed from the boards and the fixture.
