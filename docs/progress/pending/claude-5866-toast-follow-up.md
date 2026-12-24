## (2026-12-24) — A run's toast always goes by itself, and its test no longer races it (#5866)

**What changed.** Two follow-ups from the second review of #6354. A toast pointed at as its page's foot goes no longer stays for good. Section 5866-ends measures the toast's text while focus holds it, so a slow machine can't run out its six seconds.

**Why / what a diff cannot show.**
- The toast moves out of a foot that goes, and Chromium can fail to say the pointer left a node moved from under it. A bare page shows that every time. In the panel here the leaving was heard in every way tried, though the reviewer saw the toast stay. So the test withholds the event, rather than depend on which happens.
