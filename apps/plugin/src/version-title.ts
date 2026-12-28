/**
 * THE NAMED VERSION EVERY COMMAND SAVES BEFORE IT CHANGES THE FILE (#2828, owner decision Q442 A).
 *
 * Update, Build, Style guide, Draw specs, Apply theme, a confirmed prune (#3697 R6) and Clean up's panels each save one Figma version before their first write, so every run that
 * changes the file has a restore point. The title says what ran and how much, in a verb phrase after a common marker
 * ("Saved before Prism3 updated 47 sets"); the engine version and the details go in the description, where length
 * costs nothing. The wording is the owner's.
 *
 * THE ONE PLACE A VERSION IS SAVED. `saveVersion` is the only caller of `saveVersionHistoryAsync` in the plugin's
 * source, so the title and description cannot drift between commands. `test-version-title.ts` scans for a second
 * caller and fails by name.
 */
import { ENGINE_VERSION } from '@prism3/engine';
import type { ComponentDef, AnatomyPlan } from '@prism3/engine/components';
import { missingDependencies, presentNames, type DepHost } from './build-deps';

/** A set the run touches: `set` is the id the list in the description uses, `name` the display name a one-set title uses. */
export type NamedSet = { set: string; name?: string };

export type VersionRun =
  | { run: 'update'; sets: readonly NamedSet[]; /** #6801: only usage sheets are drawn; no component changes. */ usage?: boolean; pageOrder?: boolean; canvas?: boolean; about?: boolean; cover?: boolean; pageMoves?: boolean; headers?: boolean }
  | { run: 'setup'; sets: readonly NamedSet[] }
  | { run: 'build'; sets: readonly NamedSet[] }
  | { run: 'style-guide'; tables: number }
  | { run: 'apply-theme' }
  | { run: 'prune' }
  | { run: 'specs'; sets: readonly NamedSet[] }
  /** Clean up's usage panels, or its specs. */
  | { run: 'panels'; specs: boolean; tables?: true; cover?: true }
  /** #6421: the style-guide tables a person ticked in Clean up, edited ones among them. */
  | { run: 'tables' }
  /** #5563: Remap's matches, onto the frame or page `name` says. */
  | { run: 'remap'; name: string; matches: number }
  /** #5316 (Q3147.12 A): an agent's node write. The title is the agent's own `version` arg, as sent. */
  | { run: 'agent-write'; title: string; cmd: string; layers: number };

export const MARKER = 'Saved before Prism3';

const plural = (n: number, one: string): string => `${n} ${one}${n === 1 ? '' : 's'}`;

/** The title and the description for a run. Pure: the text the owner approved, by case. */
export const versionOf = (r: VersionRun): { title: string; description: string } => {
  const engine = `Engine ${ENGINE_VERSION}.`;
  if (r.run === 'style-guide') return { title: `${MARKER} drew style guides`, description: `${engine} ${plural(r.tables, 'table')}.` };
  // Owner-approved wording (#5316, 2026-12-13): the description. The title is the agent's, verbatim.
  if (r.run === 'agent-write') return { title: r.title, description: `${engine} Agent link: ${r.cmd}, ${plural(r.layers, 'layer')} listed.` };
  if (r.run === 'apply-theme') return { title: `${MARKER} applied the theme`, description: `${engine} Variables and styles.` };
  // Owner-approved wording (D3709.1, 2026-11-12): a confirmed prune saves one before its first removal.
  if (r.run === 'prune') return { title: `${MARKER} removed stale items`, description: `${engine} Variables, modes, collections and styles the brand no longer emits.` };
  // DRAFT for the owner (#5897): Draw specs, and Clean up's usage panels and specs. #4994: and an agent's removal of the style-guide tables.
  if (r.run === 'specs') return { title: `${MARKER} drew specs`, description: `${engine} Sets: ${r.sets.map((s) => s.set).join(', ')}.` };
  if (r.run === 'tables') return { title: `${MARKER} removed style guides`, description: `${engine} The tables ticked in Clean up.` };
  if (r.run === 'panels') return { title: `${MARKER} removed ${r.cover ? 'the cover' : r.tables ? 'style guides' : r.specs ? 'specs' : 'usage sheets'}`, description: `${engine} Only those nobody edited.` };
  // DRAFT for the owner (#5563): Remap.
  if (r.run === 'remap') return { title: `${MARKER} remapped ${r.name}`, description: `${engine} ${r.matches} ${r.matches === 1 ? 'match' : 'matches'}.` };
  // Owner-approved wording (#2989, Q3 A, 2026-10-24): Set up file saves one only when it moves sets to their pages.
  if (r.run === 'setup') return { title: `${MARKER} set up the file`, description: `${engine} Sets moved to their pages: ${r.sets.map((s) => s.set).join(', ')}.` };
  const n = r.sets.length;
  const usage = r.run === 'update' && !!r.usage;
  const verb = usage ? 'drew usage for' : r.run === 'update' ? 'updated' : 'added';   // the usage verb DRAFT (#6801)
  const what = n === 1 ? (r.sets[0].name ?? r.sets[0].set) : n > 1 ? `${n} ${usage ? 'components' : 'sets'}` : r.run === 'update' && r.pageOrder ? 'the page order' : r.run === 'update' && r.canvas ? 'the page canvas' : 'the file';   // the canvas DRAFT (#6692)
  const list = n > 1 ? ` Sets: ${r.sets.map((s) => s.set).join(', ')} (${n}).` : '';
  const pages = r.run === 'update' && r.pageOrder && n > 0 ? ' Page order.' : '';
  // The About frame (#2858) and the library cover (#2859) ride the description, never the title. An Update that is
  // only either saves no version (Q498 B), so neither is ever all a title has to name.
  const page = r.run === 'update' ? `${r.about ? ' About this library.' : ''}${r.cover ? ' Cover.' : ''}${r.pageMoves ? ' Sets moved to their pages.' : ''}${r.headers ? ' Section headers placed.' : ''}${r.canvas && (n > 0 || r.pageOrder) ? ' Page canvas.' : ''}` : '';
  return { title: `${MARKER} ${verb} ${what}`, description: `${engine}${list}${pages}${page}` };
};

export type VersionHost = { saveVersionHistoryAsync?(title: string, description?: string): Promise<unknown> };

/** #6801: ONE PRESS OF UPDATE FILE SAVES ONE VERSION. The panel posts a run's parts one by one and each part saves before its
 *  first write, so one press saved up to four. The first holds the file as it was before the press, which is the way back; the
 *  later ones are dropped. A press is what one undo takes back (#6722, `undo-step.ts`), so whatever ends that step (an
 *  agent's write between two parts, a run gone silent) starts another press, which saves again. `steps` are the run's parts, as
 *  the panel names them; `docs` marks Docs' own Update file, which changes no component. The words are DRAFT. */
export type Press = { readonly steps: readonly string[]; readonly docs: boolean; saved?: { title: string; description: string; id: string | null } };
const PART: Readonly<Record<string, string>> = { setup: 'set up', theme: 'theme', update: 'components', sets: 'new sets', guides: 'style guides', specs: 'specs', cover: 'cover' };
/** The version a run of several parts saves, named for the run and not for the part that happens to save it. */
const pressVersion = (p: Press): { title: string; description: string } => ({
  title: `${MARKER} ${p.docs ? 'drew docs' : 'updated the file'}`,
  description: `Engine ${ENGINE_VERSION}. One Update file: ${p.steps.map((s) => (s === 'update' && p.docs ? 'usage' : PART[s] ?? s)).join(', ')}.`,
});

/** #6419: told each version's title once Figma has saved it, so the panel can name the way back. `main.ts` sets it. An agent's
 *  node write names its own to the agent. */
export const onVersion: { say: ((title: string) => void) | null; press: (() => Press | null) | null } = { say: null, press: null };

/** Save the version for `run`, or throw: a host that cannot save one, or refuses, leaves the caller to write nothing. */
export const saveVersion = async (host: VersionHost, run: VersionRun): Promise<{ title: string; description: string; id: string | null }> => {
  if (!host.saveVersionHistoryAsync) throw new Error('this host cannot save a version');
  // An agent's node write names its own version and returns its id, so it always saves.
  const press = run.run === 'agent-write' ? null : onVersion.press?.() ?? null;
  if (press?.saved) return press.saved;
  const v = press && press.steps.length > 1 ? pressVersion(press) : versionOf(run);
  const saved = await host.saveVersionHistoryAsync(v.title, v.description);
  // #5316: the host's `VersionHistoryResult` carries the version's id; an agent's node write returns it.
  const id = saved && typeof saved === 'object' && typeof (saved as { id?: unknown }).id === 'string' ? (saved as { id: string }).id : null;
  if (run.run !== 'agent-write') onVersion.say?.(v.title);
  if (press) press.saved = { ...v, id };
  return { ...v, id };
};

/** Build: the def and every missing set it nests, which the build adds first (#1633), read before anything is written. */
export const saveBeforeBuild = (
  host: VersionHost & DepHost,
  root: ComponentDef,
  ctx: { defs: readonly ComponentDef[]; project: (def: ComponentDef) => AnatomyPlan[] },
): Promise<{ title: string; description: string }> => {
  const present = presentNames(host);
  const deps = missingDependencies(root, { defs: ctx.defs, project: ctx.project, present: (n) => present.has(n) });
  return saveVersion(host, { run: 'build', sets: [...deps.map((d) => d.def), root].map((d) => ({ set: d.id, name: d.name })) });
};
