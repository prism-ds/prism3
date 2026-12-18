/**
 * THE CHROME SUITE'S SHARDS (#2898, #3216). `test-chrome.mjs` runs as one CI job per shard, side by side under the
 * `gates` aggregator, with `CHROME_SHARD=<n>`: shard n runs the sections listed here, by the ids its guards carry
 * (`if (runs('<id>'))`). `npm run verify` runs the same shards side by side by default, reading these keys (#3216).
 * `npm run verify -- --unsharded` and a bare `npm run test:chrome` run the whole suite once and read nothing here.
 *
 * Every section in exactly one shard. This file cannot check that, and is not trusted to: `test-chrome-shards.mjs`
 * holds the shards' RECORDS, what each shard actually ran, to the section list the unsharded suite reports
 * (`test-chrome.mjs --list`), and fails by name on a section in no shard or in two. So a new section added to the suite
 * and not here fails CI there.
 *
 * Balanced by measured time: #2898 timed each section in one whole local run (1969 s) and split them greedily, longest
 * first, so each shard holds about a third. To rebalance, read `sections[].ms` in the records a run writes
 * (`chrome-record/`, a whole run's or each CI shard's), and move whole sections; ids are listed in suite order.
 */
export const SHARDS = {
  // 657 s of the 1969 s whole run (#2898's local measure)
  1: ['8', '12', '13', '13c', '17', '18', '18-readonly', '18-s4d', '18-s4f', '19', '3115', '22', '30', '33', '40', '38', '41', '43', '47', 'ia2', '3149', '4810', '4889', '5095', '5095-fold', '4186', '5262', '4187', '3757', '5480'],
  // 657 s of the 1969 s whole run (#2898's local measure)
  2: ['4465', '5368', '1', '2', '3', '4', '5', '6', '7', '9', '13b', '14', '16', '20b', '20c', '21', '23', '26', '29', '29b', '29c', '27', '28', '28b', '29-pinned', '29d', '31', '39', '44', '3337', '3338', '3911', '3976', '3938', '3079', 'focus-audit', '4235', 'markup-audit', '3977'],
  // 655 s of the 1969 s whole run (#2898's local measure)
  3: ['6b', '10', '11', '15', '19b', '20', '20d', '25', '24', 'x4a', '30b', '3117', '3263', '3119', '2232', '2241', '4859', '35', '36', '37', '42', '45', '46', '47-menu', '3129', '3137', '3133', '3138', '3170', '3150', '3199', '3013', '3044', '3298', '3305', '3326', '3116', '3391', '3471', '1909', '2069', '3553-md', '3553-me', '3553-m1', '3553-mb', '3553-mc', '3553-export', '3553-q1', '3553-icons', '3553-shell', '4808-bar', '3553-cards', '3553-q2', '4571', '4693', '4813', '4872', '4864', '4992', '4992-S2', '4992-S3', '5190', '4992-S4', '4992-S5', '5134', '5185', '5198-S2', '5198-S3', '5198-S5', '5381', '5479', '2075'],
};
