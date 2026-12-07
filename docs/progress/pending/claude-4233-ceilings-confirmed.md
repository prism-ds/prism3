## (2026-12-07) — Every size ceiling in the plugin's budget is owner-confirmed (#4233)

The owner confirmed on 2026-12-07 that every ceiling in `apps/plugin/size-budget.json` stands as written:
`studio-site-main` at 470,000 B gzip, `plugin-release-main` at 2,500,000 B raw (first confirmed on 2026-12-06),
`plugin-release-ui` and `plugin-offline-ui` at 2,650,000 B raw, and `chrome-css` at 290,000 B raw. No number moves.
The file's `"status"` goes from `"draft"` to `"confirmed"`, its `$comment` says who confirmed the ceilings and when, and
the `plugin-release-main` `why` no longer says the rest of the file is a draft. The header of `test-size-budget.ts`
now says the same. The gate only prints `status`; nothing reads `"draft"` specially, so its behavior is unchanged.

The file's other rules stay: raw or gzip -9 bytes per artifact, raising one is a reviewed diff with its reason in the
PR, and `test-size-budget.ts` reads the file but never writes it.

### The gate still bites

Lowering `chrome-css` to 200,000 B, below its measured size, fails
`chrome-css: the chrome CSS is within its ceiling` by name.

### Also fixed

#4992's body said `release/main.js` had about 2.8 KB of headroom. It now has about 192 KB (2,308,037 of 2,500,000 B
on `main`), and the body says so.
