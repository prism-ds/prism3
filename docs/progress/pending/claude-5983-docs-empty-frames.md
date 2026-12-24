## (2026-12-24) — The guides carry no empty picture frames (#5983)

**What changed.** Eight guides each drew a dashed box reading "Screenshot to come". The boxes, the `[Screenshot placeholder: …]` lines they came from and the code that drew them are gone. `test-docs-route.ts` now reads every page the site build writes and fails, naming the file, if one says a screenshot is coming.

**What a diff cannot show.** This replaces Q3176.5 A, which kept a captioned frame until a picture landed; no picture landed in two months. The lines left the markdown too, because agents read those files and `llms-full.txt` carries them whole. The captions are the shot list for the pictures PR; they are in this commit's diff. A placeholder typed into a guide again fails the same check, since the renderer no longer knows the shape and prints it as text.
