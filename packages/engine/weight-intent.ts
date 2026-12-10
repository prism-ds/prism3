/**
 * Prism3 engine — the WEIGHT INTENT resolver (#1602), on its own so a pure reader can use it without the component
 * projector: `anatomy-figma.ts` re-exports it, and `resolve-preview.ts` binds the preview's headings by it (#5205).
 */
import { WEIGHT_ROLE_ORDER, type WeightRoleName } from './theme-type';
import { WEIGHT_INTENTS } from './component-schema';

/**
 * One weight INTENT → the concrete role a brand resolves it to, off `WEIGHT_ROLE_ORDER`
 * (`subtle < default < emphasis < strong < max`) and the roles the brand actually SHIPS for the
 * category (`avail`). Owner-locked (#1602, 2026-09-23):
 *
 *   · `regular` → the brand's `default` body role (the reading weight).
 *   · `bold`    → the brand's HEAVIEST available role AT OR ABOVE `default` — "the boldest the brand
 *                 offers", not "one step above default". Ref Legacy `[default, emphasis]` → `emphasis`; a
 *                 default brand `[default, strong]` → `strong`.
 *
 * Falls back to the lightest available role when `default` itself is not shipped (a category that omits
 * `default` is outside the corpus today; the fallback keeps the resolver total rather than throwing on a
 * shape no def exercises). THROWS on an unknown intent name — a `weight` axis value that is not a
 * declared intent is a def bug, and a silent identity would let it reach `figmaTextStyleName` as a bogus
 * style name.
 */
export const resolveWeightIntent = (intent: string, avail: readonly WeightRoleName[]): WeightRoleName => {
  const ordered = WEIGHT_ROLE_ORDER.filter((r) => avail.includes(r));
  if (!ordered.length) throw new Error(`weight intent '${intent}': the brand ships no weight roles for this category, so no role can resolve`);
  const defaultIdx = WEIGHT_ROLE_ORDER.indexOf('default');
  if (intent === 'regular') return ordered.includes('default') ? 'default' : ordered[0]!; // non-empty, checked above
  if (intent === 'bold') {
    const atOrAbove = ordered.filter((r) => WEIGHT_ROLE_ORDER.indexOf(r) >= defaultIdx);
    const pool = atOrAbove.length ? atOrAbove : ordered;
    return pool[pool.length - 1]!;
  }
  throw new Error(`unknown weight intent '${intent}' — the declared intents are [${WEIGHT_INTENTS.join(', ')}]`);
};

