/**
 * A length as the plugin prints it, in pixels: a LEAF module, importing nothing (#5269).
 *
 * `style-guide.ts` and `doc-block.ts` both print lengths this way. It lives here, not in `style-guide.ts`, because
 * `style-guide.ts` reaches `doc-panel.ts` through its imports and `doc-panel.ts` imports `doc-block.ts`: importing
 * `style-guide.ts` from `doc-block.ts` closed that cycle, and `doc-panel.ts` threw on load ("Cannot access 'DO_ROWS'
 * before initialization").
 */

/** A number as the table prints it: up to `d` places, trailing zeros dropped. */
export const trimNum = (n: number, d: number): string => String(Math.round(n * 10 ** d) / 10 ** d);
/** A length in its BASE unit, pixels: what a value column prints. REM is never in the same cell (owner decision,
 *  2026-09-29: "REM is always an addition to the base value, never a replacement"); it has its own column. */
export const formatPx = (px: number): string => `${trimNum(px, 2)}px`;
