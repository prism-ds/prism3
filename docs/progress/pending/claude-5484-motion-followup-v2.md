## (2026-12-24) — Motion's All details: a cancelled drag ends, and focus stays in its track (#5484)

**What changed.** From the review of #6468. A curve drag the browser cancels, such as a touch it turns into a gesture, puts the handle back,
writes nothing and stops the dot. It used to leave the dot looping until the next release. After a track's "only", "everywhere" or
Reset, focus stays on that track's preset, where it used to fall to the page. And a drag that starts within a second of the last one moves
the dot, which used to finish its single run and stop.

**What a diff cannot show.** The page's own `keepFocus` finds a control again by its place among those with the same hook. With two tracks set, the
first one's Reset leaves the second's in its place, so focus would have landed on another track's Reset. Motion's settings look inside the
track first.
