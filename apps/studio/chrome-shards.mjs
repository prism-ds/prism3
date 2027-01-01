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
 * Balanced by measured time (#7215, 2027-01-01): each section's median over the records of ten CI runs that day, placed
 * longest first into the emptiest of the six lanes, about 108 minutes of lane time in all. To rebalance, read
 * `sections[].ms` in the records a run writes (`chrome-record/`, a whole run's or each CI shard's), and move whole
 * sections; ids are listed in suite order.
 *
 * TWO LANES A SHARD (#4520). The suite keeps about one CPU busy and CI's runner has four, so CI runs each shard as two
 * processes side by side in its one job: `CHROME_LANES=both` makes the suite start itself once per lane (`chrome-lanes.mjs`),
 * with `CHROME_LANE=a` and `CHROME_LANE=b`. Each lane writes its own record (`shard-1a.json`), so the exactly-once
 * check above holds the lanes as it holds the shards. Without `CHROME_LANES` a shard is one process, both lanes'
 * sections in suite order, as `npm run verify` runs it.
 */
// ON A CONFLICT IN THE LISTS BELOW, KEEP MAIN'S LINES. A section left out of them still runs, in the lane its id gives it (#6148).
export const LANES = {
  // about 1077 s and 1078 s in sections (#7215)
  1: {
    a: ['3', '8', '10', '13b', '29b', '27', '3119', '6333', '38', '43', 'ia2', '3129', '3133', '3150', '3149', '2069', '3553-cards', '4810', '5095-fold', '5484-rest', '5484-start', '5484-steps', '5484-status-tiles', '6425', '6014', '6758', '6349', '4187', '6502', '6722', '5484-card', '5866-ends', '5484-settings-web-color', '5484-settings-figma-color', '5484-edits', '7098-unchecked'],
    b: ['6b', '13', '13c', '25', '2075', '30b', '4813', '45', '3137', '3338', '3391', '3553-m1', '3553-q2', '3938', '4235', '3977', '5198-S3', '6631-hand', '5381', '5866', '4992-S3', '5190', '5825', '5866-button', '5866-agent', '5134', '5867', '5484-blue', '5484-weights', '5484-hex', '5484-folds', '5484-changed', '5484-mode', '5484-switch', '5484-press', '6057', '6712', '5913'],
  },
  // about 1077 s and 1077 s in sections (#7215)
  2: {
    a: ['5', '11', '15', '16', '24', '29', '31', '2232', '2241', '4859', '36', '40', '41', '46', '3013', '3337', '3553-shell', '3079', '4872', '4872-esc', '6631-sent', '6631-edits', '4465', '6328', '6477', '5484', '5484-specimens', '5484-names', '5484-ramp-marks', '5484-bar', '6348', '6118', '5484-small', '5913-draft', '5484-settings-web-interactive', '5484-settings-figma-interactive', '6636'],
    b: ['9', '12', '14', '18', '20', '20b', '4571', '33', '3117', '37', '39', '47-menu', '3199', '3116', '1909', '3553-me', 'markup-audit', '4889', '4992', '6631', '6788', '6631-close', '5556', '5095', '4992-S4', '5823', '5185', '5484-tiles', '5484-fix', '5484-scope', '6351', '6647', '5484-sample', '5827', '6065', '5761', '6064', '5484-settings-figma-type'],
  },
  // about 1078 s and 1078 s in sections (#7215)
  3: {
    a: ['1', '4', '7', '17', '18-readonly', '19', '18-s4f', '20c', '20d', '22', '23', '26', '29-pinned', '30', '42', '44', '47', '3305', '3044', '3298', 'focus-audit', '5198-S2', '6631-rtl', '6631-any', '6631-brand', '4100', '5479', '4992-S2', '5368', '5828', '5866-reset', '4472-meet', '6352', '3757', '6646', '6212', '5950', '6313'],
    b: ['2', '6', '18-s4d', '19b', '3115', '21', '4693', 'x4a', '29d', '35', '3138', '3170', '3326', '3471', '3553-md', '4808-bar', '3553-mc', '3553-mb', '3553-export', '3553-q1', '3553-icons', '3911', '4864', '5198-S5', '4992-S5', '5484-row', '5484-options', '5484-sweep', '5484-starter', '4186', '5262', '6350', '5480', '5484-type-sample', '5831', '6236', '6258', '5484-settings-web-type'],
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
