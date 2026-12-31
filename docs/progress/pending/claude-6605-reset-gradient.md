## (2026-12-30) — Reset leaves another brand's set-aside gradients with that brand (#6605)

`resetToSaved` carried the gradients kept aside to the brand it put back, taking that to be the brand on screen. After a
load that was never written to the file, it isn't, so the loaded brand's gradient came back inside the file's brand. They
are now carried only when the brand on screen is the file's: it came from the file, or Update file has written it. With no
saved brand (the web), Reset goes back to the same load, so they carry as before.

One `#6058` check set up a plugin Reset without ever posting an update. The panel can't reach that, so the check now posts
one first.
