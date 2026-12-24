/**
 * THE NAME SOMEONE MOST LIKELY MEANT, for "did you mean" on a misspelled setting (#6059). Pure, so the check that reads the
 * published schema (`emit-dtcg.ts`) and the one the browser holds (`brand-shape.ts`) suggest the same name.
 */
/** Levenshtein distance, one row at a time. */
const editDistance = (a: string, b: string): number => {
  let above = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (const [i, x] of [...a].entries()) {
    const row = [i + 1];
    for (const [j, y] of [...b].entries()) row.push(Math.min(above[j + 1]! + 1, row[j]! + 1, above[j]! + (x === y ? 0 : 1)));
    above = row;
  }
  return above[b.length]!;
};
/** The closest of `known` to `k`, or undefined when none is within two letters (one, for a short name). */
export const nearest = (k: string, known: string[]): string | undefined => {
  let best: string | undefined, bestD = Infinity;
  for (const c of known) { const dd = editDistance(k.toLowerCase(), c.toLowerCase()); if (dd < bestD) { bestD = dd; best = c; } }
  return best !== undefined && bestD <= (k.length < 5 ? 1 : 2) ? best : undefined;
};
