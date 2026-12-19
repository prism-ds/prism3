/**
 * The error bar's line for an engine refusal (#2258, owner Q77 A on #2250).
 *
 * The engine writes each refusal as a full sentence, final period included. The bar appends its frame after an em dash,
 * which left ". —" in every refusal. The frame's wording is unchanged; only the sentence's closing period is dropped, so
 * the dash joins the two cleanly.
 */
export const refusalLine = (refusal: string): string =>
  `That change didn't apply: ${refusal.replace(/\.\s*$/, '')} — you are seeing the last theme that resolved.`;
