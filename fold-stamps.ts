/**
 * The fold's RENAME STAMPS step (#1816), split out of `fold.ts` only so `test.ts` can drive it: `fold.ts`
 * runs on import, this does not.
 *
 * A rename rule's `since` names the `ENGINE_VERSION` whose code made the rename. Since #1807 a PR cannot
 * know that number, so it writes the quoted placeholder as the stamp, in the rule's table and in
 * `test.ts`'s literal table for it, and the fold replaces every quoted placeholder in these three files
 * with the version it assigns. Only the QUOTED form, a whole string literal, is replaced: the bare
 * placeholder in a comment explaining the convention stays as written.
 *
 * `lint-emission-version.ts` checks the result through `packages/engine/rename-stamp-audit.ts`, which
 * restates the file list, the placeholder and the parse rather than importing them from here (docs/34
 * shape 2). Do not route one through the other.
 */
export const STAMP_FILES = [
  'packages/engine/materialization-renames.ts',
  'packages/engine/rename-map.ts',
  'packages/engine/test.ts',
] as const;

const QUOTED_PLACEHOLDER = /'\{\{ENGINE_VERSION\}\}'/g;

/** Replace every quoted placeholder in `src` with `version`, quoted. Returns the count it replaced. */
export const fillStamps = (src: string, version: string): { out: string; count: number } => {
  let count = 0;
  const out = src.replace(QUOTED_PLACEHOLDER, () => {
    count++;
    return `'${version}'`;
  });
  return { out, count };
};

/**
 * The CONTRACT stamps (#5976, choice 2 B). A token deprecation's or reassignment's `since` is the `CONTRACT_VERSION` that
 * retired the name, and only the fold knows it. A PR writes `PENDING_CONTRACT` there, in `version.ts`, and
 * `token-contract.ts --accept` carries it into the baseline. The fold fills both. `lint-contract-version.ts` checks the
 * result with its own reading.
 */
export const CONTRACT_STAMP_FILES = ['packages/engine/version.ts', 'packages/engine/schema/token-contract.json'] as const;

/** Replace every pending `since` in `src` with `version`. Only a `since` counts, so the constant that names the
 *  placeholder and any prose about it stay as written. */
export const fillContractStamps = (src: string, version: string): { out: string; count: number } => {
  let count = 0;
  const out = src.replace(/("?since"?: ?)(['"])\{\{CONTRACT_VERSION\}\}\2/g, (_, key: string, q: string) => {
    count++;
    return `${key}${q}${version}${q}`;
  });
  return { out, count };
};
