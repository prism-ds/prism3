/**
 * THE VERSION A BUILD SAVES, COUNTING THE WHOLE RUN (#7206). A run adding several sets posts them one at a time, and the first
 * saves the one version (#6801), so by itself it counts only itself and what it nests: "added 4 sets" for 12 components. Here
 * and not in `version-title.ts`, which the component executor reaches.
 */
import type { AnatomyPlan, ComponentDef } from '@prism3/engine/components';
import { defForTarget, missingDependencies, presentNames, type DepHost } from './build-deps';
import { saveBeforeBuild, saveVersion, type Press, type VersionHost } from './version-title';

/** A press that says which sets its run adds. */
export type RunPress = Press & { readonly adds?: readonly string[] };

export const saveBeforeRunBuild = (
  host: VersionHost & DepHost,
  root: ComponentDef,
  ctx: { defs: readonly ComponentDef[]; project: (def: ComponentDef) => AnatomyPlan[] },
  adds: readonly string[] = [],
): Promise<{ title: string; description: string }> => {
  const later = ctx.defs.filter((d) => d.id !== root.id && adds.includes(d.id));
  if (!later.length) return saveBeforeBuild(host, root, ctx);
  const present = presentNames(host);
  const nested = (r: ComponentDef): ComponentDef[] => missingDependencies(r, { defs: ctx.defs, project: ctx.project, present: (n) => present.has(n) }).map((d) => d.def);
  const all = new Map([...nested(root), root, ...later.flatMap((r) => [...nested(r), ...([...present].some((n) => defForTarget(n, [r])) ? [] : [r])])].map((d) => [d.id, d.name] as const));
  return saveVersion(host, { run: 'build', sets: [...all].map(([set, name]) => ({ set, name })) });
};
