/**
 * #4538 (owner decision 2026-12-22): a stored brand's minimum viewport of 0 or below, which the build now refuses
 * (`theme-type.ts`), is raised to 1. Studio's own field saved a 0, and an imported design.md could bring a negative one.
 *
 * Here beside the rule, as `migrateIconNames` is (#5729), because two bundles read it: Studio (`legacy-input.ts`), which
 * says what changed, and the plugin's main thread (`persist-figma.ts`), which reads the file's brand with no panel and
 * has no `structuredClone` in its sandbox. The build never calls it, so a brand written by hand is still refused.
 */
type Loose = Record<string, unknown>;
const obj = (v: unknown): Loose | null => (typeof v === 'object' && v !== null ? v as Loose : null);

/** Raises it in place in the stored brand `b` and returns what moved, or null when nothing did. Under a maximum of 1 or
 *  below, which the field also took, 1 is no minimum, so it is half the maximum; a maximum of 0 or below has no minimum
 *  that fits, and is left for the build to refuse. */
export const raiseMinViewport = (b: unknown): { from: number; to: number } | null => {
  const r = obj(obj(obj(b)?.typography)?.responsive);
  const from = r?.minViewport;
  if (!r || typeof from !== 'number' || from > 0) return null;
  const max = typeof r.maxViewport === 'number' ? r.maxViewport : 1280;
  if (max <= 0) return null;
  const to = max > 1 ? 1 : max / 2;
  r.minViewport = to;
  return { from, to };
};
