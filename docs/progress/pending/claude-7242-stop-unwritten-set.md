## (2027-01-02) — After Stop, a set Update file never wrote reads Not run (#7242)

A Stop that reaches the plugin after it announced the next set leaves that set unwritten, and the panel counted every
announced set as updated. Its `finish` counts the sets written, so one that counts the same as the announcement drops
that set (`status-strip.ts`). The drawer and History read it. An agent's answer already listed it as not updated.
