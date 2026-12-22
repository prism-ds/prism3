/**
 * #4538 (owner decision 2026-12-22): a stored brand's minimum viewport of 0 or below, which the engine now refuses, is
 * raised to 1. Studio's own field saved a 0, and an imported design.md could bring a negative one.
 *
 * Its own file because two bundles read it: the panel and the web app through `legacy-input.ts`, which shows the note,
 * and the plugin's main thread (`persist-figma.ts`), which reads the file's brand with no panel to raise it and has no
 * `structuredClone` in its sandbox. Pure, no DOM.
 */
type Loose = Record<string, unknown>;
const obj = (v: unknown): Loose | null => (typeof v === 'object' && v !== null ? v as Loose : null);

/** Raises it in place in the stored brand `b` and returns the note, DRAFT wording, or null when nothing changed. Under a
 *  maximum of 1 or below, which the field also took, 1 is no minimum, so it is half the maximum; a maximum of 0 or below
 *  has no minimum that fits, and is left for the engine to refuse. */
export const raiseMinViewport = (b: unknown): string | null => {
  const r = obj(obj(obj(b)?.typography)?.responsive);
  const from = r?.minViewport;
  if (!r || typeof from !== 'number' || from > 0) return null;
  const max = typeof r.maxViewport === 'number' ? r.maxViewport : 1280;
  if (max <= 0) return null;
  const to = max > 1 ? 1 : max / 2;
  r.minViewport = to;
  return `The minimum viewport moved from ${from}px to ${to}px, because it must be above 0px.`;
};
