## (2026-12-24) — The Add a color chrome check reads the pin list that is on the page (#6510)

`#5484 the primary says Add a color once` found `lever-primary-pins` with one call and read it with the next. The brand
color renames just above it build the Palettes levers again a task after each change, so the block could be replaced
in between. A replaced element still gives its `innerText`, but `checkVisibility()` is false, which read as
`{"said":1,"info":false}` and failed `chrome (1)` on changes that did not cause it.

The check now finds and reads the block in one `page.evaluate`, inside a 5 s `waitForFunction` for its info button to
be visible. A button that never shows fails the check by name with `{"said":null,"info":false}`; the words said twice
fail it with `{"said":2,"info":true}`.

The race is forced, not waited for, by holding the old block's handle across a rename: the old reading then gives the
CI failure exactly. The other reads beside it go through locators, which find their element on each call, or are
already one evaluate, so they are unchanged. Studio is unchanged.

The wait after the last of those renames is on the name field's value, which `fill` has just typed, so it can pass before
the rebuild lands. That is why a read just below it can meet the replacement; write such a read as one evaluate.
