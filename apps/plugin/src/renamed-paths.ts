/**
 * WHERE A LAYER IS ONCE AN UPDATE HAS RENAMED IT (#6652). A variant's record and its hand edits name each layer by its path as the
 * file has it. An update renames the ledger's layers (`partRenames`) before it writes anything on them, so a path kept from before names nothing after it,
 * and the edit there was written over. The apply moves the paths it keeps, and the record they are held against, in the turn
 * the layers take their names.
 */
import { NS } from './persist-figma';
import { BASELINE_KEY, readBaseline, type Baseline } from './member-baseline';

type Renames = ReadonlyMap<string, string>;
/** `path` with each layer under its new name. The `#2` of a second layer of one name stays. */
export const renamedPath = (path: string, renames: Renames): string => (renames.size ? path.split('/').map((x) => {
  const [, name, nth] = /^(.*?)(#\d+)?$/.exec(x)!, to = renames.get(name);
  return to === undefined ? x : `${to}${nth ?? ''}`;
}).join('/') : path);

/** A record with every path under its new name. The hashes stay as they are. */
const renamedRecord = (b: Baseline, renames: Renames): Baseline => Object.fromEntries(Object.entries(b).map(([k, v]) => [k,
  k === 'accepted' || k === 'unproven' ? (v as string[]).map((p) => renamedPath(p, renames))
    : v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).map(([p, x]) => [renamedPath(p, renames), x])) : v])) as Baseline;

/** Move a variant's record to its layers' new names. Nothing is written where it holds none of the old ones. A write the host refuses throws. */
export const renameRecord = (node: unknown, renames: Renames): void => {
  const was = readBaseline(node);
  if (was && Object.keys(was.nodes).some((p) => renamedPath(p, renames) !== p)) (node as { setSharedPluginData?(ns: string, k: string, v: string): void }).setSharedPluginData?.(NS, BASELINE_KEY, JSON.stringify(renamedRecord(was, renames)));
};
