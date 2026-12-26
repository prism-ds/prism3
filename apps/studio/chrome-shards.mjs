/**
 * THE CHROME SUITE'S SHARDS (#2898, #3216). `test-chrome.mjs` runs as one CI job per shard, side by side under the
 * `gates` aggregator, with `CHROME_SHARD=<n>`: shard n runs the sections `laneOf` gives it, by the ids its guards carry
 * (`if (runs('<id>'))`).
 *
 * A NEW SECTION IS NOT ADDED HERE (#6148). A section `LANES` does not list gets its lane from a hash of its id, so adding
 * one edits no line another PR edits. `LANES` holds the sections placed by hand, and changes only in a PR that
 * rebalances, which may list any section.
 *
 * `npm run verify` runs the same shards side by side by default, reading these keys (#3216).
 * `npm run verify -- --unsharded` and a bare `npm run test:chrome` run the whole suite once and read nothing here.
 *
 * Every section in exactly one shard. This file cannot check that, and is not trusted to: `test-chrome-shards.mjs`
 * holds the shards' RECORDS, what each shard actually ran, to the section list the unsharded suite reports
 * (`test-chrome.mjs --list`), and fails by name on a section in no shard or in two.
 *
 * Balanced by measured time: #5232 averaged each section over three green merge-queue runs (2026-12-21; 2908 s in
 * all) and moved whole sections out of shard 3, so each shard holds about a third. To rebalance, read
 * `sections[].ms` in the records a run writes (`chrome-record/`, a whole run's or each CI shard's), and move whole
 * sections; ids are listed in suite order.
 *
 * TWO LANES A SHARD (#4520). The suite keeps about one CPU busy and CI's runner has four, so CI runs each shard as two
 * processes side by side in its one job: `CHROME_LANES=both` makes the suite start itself once per lane (`chrome-lanes.mjs`),
 * with `CHROME_LANE=a` and `CHROME_LANE=b`. Each lane writes its own record (`shard-1a.json`), so the exactly-once
 * check above holds the lanes as it holds the shards. Without `CHROME_LANES` a shard is one process, both lanes'
 * sections in suite order, as `npm run verify` runs it.
 * The lanes were split longest-first by each section's average over four CI runs on 2026-12-22.
 */
// ON A CONFLICT IN THE LISTS BELOW, KEEP MAIN'S LINES. A section left out of them still runs, in the lane its id gives it (#6148).
export const LANES = {
  // about 519 s and 519 s in sections (#4520)
  1: {
    a: ['8', '12', '13', '13c', '18', '18-readonly', '18-s4d', '19', '20', '22', '30b', '38', '47', 'ia2', '3149', '5095', '4187', '6057'],
    b: ['17', '18-s4f', '3115', '24', '30', '33', '40', '41', '43', '45', '4810', '4889', '5095-fold', '4186', '5262', '3757', '5480', '6065'],
  },
  // about 476 s and 477 s in sections (#4520)
  2: {
    a: ['1', '3', '5', '7', '9', '13b', '14', '16', '19b', '21', '29', '29b', '29-pinned', '44', '3129', '3337', '3911', '3938', '3079', '5823', 'focus-audit', '6064', '5484-bar'],
    b: ['4465', '5368', '2', '4', '6', '10', '20b', '20c', '23', '26', '27', '29d', '31', '35', '39', '3338', '3976', '4235', 'markup-audit', '3977', '6014', '5866-ends', '5484-card', '5484-small'],
  },
  // about 427 s and 427 s in sections (#4520)
  3: {
    a: ['6b', '11', '20d', '25', 'x4a', '3263', '2232', '42', '46', '3138', '3150', '3044', '3298', '3305', '3326', '3116', '3391', '3471', '1909', '2069', '3553-icons', '4571', '4693', '4813', '4872', '4992', '4992-S3', '5190', '4992-S5', '5198-S3', '5866', '5479', '2075', '5827', '5484-rest', '5484-row', '5484', '6313'],
    b: ['15', '3117', '3119', '2241', '4859', '36', '37', '47-menu', '3137', '3133', '3170', '3199', '3013', '3553-md', '3553-me', '3553-m1', '3553-mb', '3553-mc', '3553-export', '3553-q1', '3553-shell', '4808-bar', '3553-cards', '3553-q2', '4864', '4872-esc', '4992-S2', '4992-S4', '5866-button', '5866-agent', '5866-reset', '5825', '5134', '5867', '5185', '5198-S2', '5198-S5', '5381', '4100', '5556', '5913', '5913-draft'],
  },
};

const NAMES = Object.entries(LANES).flatMap(([shard, lanes]) => Object.keys(lanes).map((lane) => shard + lane));

/** The one lane that runs section `id`, as shard and lane (`3a`): where `LANES` lists it, else by a hash of the id (FNV-1a). */
export const laneOf = (id) => {
  const listed = NAMES.find((n) => LANES[n[0]][n[1]].includes(id));
  if (listed) return listed;
  let h = 0x811c9dc5;
  for (const c of id) h = Math.imul(h ^ c.codePointAt(0), 0x01000193) >>> 0;
  return NAMES[((h ^ (h >>> 16)) >>> 0) % NAMES.length];
};
