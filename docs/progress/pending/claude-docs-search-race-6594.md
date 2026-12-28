## (2026-12-28) — The docs search test blocks the index before its page loads (#6594)

"It says so when the index can't be fetched" failed at random because the block was sometimes not in force, not because
the check read too early. `page.route` was added to a page already loaded. Under load the page's next fetch of
`search.json` could still reach the server after `await page.route(…)` had returned: the handler saw no request, the
server answered one, and the panel rightly showed its opening line. The 5-second wait then ran out on a message that was
never going to be drawn.

Measured on the one scenario, six browsers at once on four cores: 36 failures in 900 with the route added after the load
in the first batch and 24 in 900 in the second; 0 in 900 with it added before the load, and 0 in 900 on the context.
The rate was the same with and without the suite's `boundEvaluates` and `watchStalls`. Why Chromium lets the request
through was not traced further.

`open` now takes a `before` step that runs ahead of the first load, and the check, its wait and its limit are unchanged.
The page is not at fault. The other `route` calls in the Studio suites are each followed by a load or a reload before the
request they catch, or are made before one.
