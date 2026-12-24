/**
 * THE LAYER LADDER (#5162 slice 2): what a run is handed, rung by rung. A rung is a layer of the agent surface added on top
 * of the one before: nothing, the generated docs, the MCP server, the skills, a check hook.
 *
 * A rung with an `arm` has a packet (`packets.ts`) and can be planned today. A rung with `needs` has no packet yet: it takes
 * a session wired to something this tool does not build (an MCP server, a hook), so `plan` refuses it by name rather than
 * planning a run that measures a different layer. `skills` is C1, which is the docs rung plus the skill and skips the MCP
 * rung until that one exists, so read its step from `docs` as "the skill", not "the skill and MCP".
 *
 * Pure data, no I/O. A tool, not a gate (`tools/CLAUDE.md`).
 */
import { ARMS, NONE_ARM, type AnyArm } from './packets';

export type Layer = { layer: string; arm: AnyArm | null; adds: string; needs?: string };
export const LAYERS: Layer[] = [
  { layer: 'none', arm: NONE_ARM, adds: 'the task alone' },
  { layer: 'docs', arm: ARMS[0], adds: 'the token names and the task components\' entries from components.ai.json' },
  { layer: 'mcp', arm: null, adds: 'the MCP server', needs: 'a round with --tasks, where the layer is skills-mcp (task-packets.ts); the sign-in task has no such packet' },
  { layer: 'skills', arm: ARMS[1], adds: 'the prism3-build-ui skill' },
  { layer: 'hook', arm: null, adds: 'a check hook', needs: 'a run session with files and a check hook installed; no packet builds that' },
];
export const LAYER_NAMES = LAYERS.map((l) => l.layer);

/** The task every run in this tool builds. A later task adds its own id here and a packet that states it. */
export const DEFAULT_TASK = 'signin';

/** The layer an arm measures, or null for an arm that is on no rung. */
export const layerOfArm = (arm: string): string | null => LAYERS.find((l) => l.arm === arm)?.layer ?? null;

/** Resolve `--layers a,b`: each must be a rung with a packet. A rung without one throws by name. */
export const resolveLayers = (spec: string): Layer[] => {
  const out: Layer[] = [];
  for (const name of spec.split(',').map((s) => s.trim()).filter(Boolean)) {
    const l = LAYERS.find((x) => x.layer === name);
    if (!l) throw new Error(`layer "${name}" is not on the ladder (${LAYER_NAMES.join(', ')})`);
    if (!l.arm) throw new Error(`layer "${name}" cannot be planned yet: ${l.needs}`);
    if (!out.includes(l)) out.push(l);
  }
  if (!out.length) throw new Error('--layers named no layer');
  return out;
};
