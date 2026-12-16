## (2026-12-15) — The agent link's `activity` reads the History the file keeps (#5343)

**What changed.** Since #5176, History keeps the file's last 20 runs in the file, each with who ran it. The agent link's read-only `activity` command answered only from this session's memory (`activity-log.ts`), so after a reopen an agent saw no runs while the person saw the kept History. `activity` now also returns `kept`: the record as `readHistory` hands it to the panel, newest first, each run with `by` (who ran it) and `engine`. It is read on every call, so a run another person kept since is there, and it is not filtered by `since` or `limit`, since a kept run has no seq. A record that does not parse reads as none, and the read still answers. `runs`, `total`, `latest` and `running` are unchanged, and the protocol version stays 1: the change adds a field and changes no existing field's meaning or any command's args.

**Owner decision (2026-12-14, on #5343):** yes, Activity shows who ran each run.

**Tested by** `test-agent-link.ts`: `activity/kept` (a History stored as an earlier session left it is read whole, each run with who ran it and its engine, a limit of 1 notwithstanding), `activity/kept-since` and `activity/kept-corrupt`. The shared `envelope/activity` arm in both agent suites now expects `kept: []`.
