/**
 * #4154: the file-level records cross between the two plugin builds.
 *
 *   npx tsx apps/plugin/test-file-records.ts
 *
 * Prism3 ships two plugins with different ids ("Prism3 Studio", `prism3-theming-plugin`; "Prism3 Studio Offline",
 * `prism3-theming-plugin-offline`). Figma keeps `setPluginData` per plugin id and `setSharedPluginData` per namespace,
 * so a record written privately by one build is not there for the other.
 *
 * INDEPENDENCE (docs/34). EXPECTED is Figma's documented storage rule, modelled here by hand: one shared map per file,
 * and one private map per plugin id. It is not `file-shim.ts` (whose root models shared data only) and not
 * `file-record.ts` (the subject). ACTUAL is what `readDocSettings` returns in one build after `writeDocSettings` ran in
 * the other. The register below is read from the source as text, so a new private read or write fails by file name.
 *
 * BY-NAME MUTATIONS: make `writeRecord` write `setPluginData` only → `#4154: the offline build reads the doc settings
 * the online build wrote` fails; drop the private fallback from `readRecord` → `#4154: a file saved before keeps its
 * doc settings` fails; set `RECORD_NS` to any other value → `#4154: the record is kept in shared data under the prism3
 * namespace` fails; the ledger back to `root.getPluginData` → `#4154: the offline build reads the as-built record` and the
 * register fail; `readLedger` reading the shared copy alone → `#4154: a set only this build's private record holds`; no `MOVED_KEY` → `#4154: a set an older version of this plugin rebuilt`; `writeRecord` clearing the shared copy only → `#4154: a cleared record stays cleared`; put `figma.root.getPluginData(FILE_ID_KEY)` back in main.ts → the register arm names main.ts.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readDocSettings, writeDocSettings, DOC_SETTINGS_KEY } from './src/doc-settings';
import { readLedger, recordSets } from './src/as-built-ledger';
import { readRecord, writeRecord } from './src/file-record';

let pass = 0; const fails: string[] = [];
const ok = (cond: boolean, msg: string): void => { if (cond) { pass++; console.log(`  ✓ ${msg}`); } else fails.push(msg); };

const ONLINE = 'prism3-theming-plugin';
const OFFLINE = 'prism3-theming-plugin-offline';
/** One file's root, as Figma stores plugin data on it. */
const fileRoot = () => {
  const shared = new Map<string, string>();
  const priv = new Map<string, Map<string, string>>();
  const mine = (id: string) => { if (!priv.has(id)) priv.set(id, new Map()); return priv.get(id)!; };
  return {
    shared, priv: mine,
    /** The root as plugin `id` sees it. */
    as: (id: string) => ({
      getSharedPluginData: (ns: string, k: string) => shared.get(`${ns}/${k}`) ?? '',
      setSharedPluginData: (ns: string, k: string, v: string) => { if (v === '') shared.delete(`${ns}/${k}`); else shared.set(`${ns}/${k}`, v); },
      getPluginData: (k: string) => mine(id).get(k) ?? '',
      setPluginData: (k: string, v: string) => { if (v === '') mine(id).delete(k); else mine(id).set(k, v); },
    }),
  };
};

console.log('Plugin records both builds read (#4154)\n');
{
  const file = fileRoot();
  writeDocSettings(file.as(ONLINE), { panels: false, cover: true, styleGuide: { colors: true } });
  const off = readDocSettings(file.as(OFFLINE));
  ok(off.panels === false && JSON.stringify(off.styleGuide) === '{"colors":true}',
    `#4154: the offline build reads the doc settings the online build wrote (${JSON.stringify(off)})`);
  writeDocSettings(file.as(OFFLINE), { panels: true, cover: false, styleGuide: null });
  const on = readDocSettings(file.as(ONLINE));
  ok(on.cover === false && on.panels === true, `#4154: and the online build reads the offline build's change (${JSON.stringify(on)})`);
  // The namespace is pinned here, not read from file-record.ts: a record under any other namespace is one the
  // ownership marks and the brand input (provenance.ts, persist-figma.ts) do not share.
  ok(file.shared.has(`prism3/${DOC_SETTINGS_KEY}`), `#4154: the record is kept in shared data under the prism3 namespace (keys: ${[...file.shared.keys()].join(', ')})`);
}
{
  // A file saved before #4154: the online build kept the record privately.
  const file = fileRoot();
  file.priv(ONLINE).set(DOC_SETTINGS_KEY, JSON.stringify({ panels: false, cover: false, styleGuide: null }));
  const old = readDocSettings(file.as(ONLINE));
  ok(old.panels === false && old.cover === false, `#4154: a file saved before keeps its doc settings for the build that wrote them (${JSON.stringify(old)})`);
  writeDocSettings(file.as(OFFLINE), { panels: true, cover: true, styleGuide: null });
  ok(readDocSettings(file.as(ONLINE)).panels === true, '#4154: once either build writes, the shared record wins over the old private copy');
}

{
  // The as-built record: which sets this file holds, and what each was built from. Typed here, not built with `entryFor`.
  const file = fileRoot();
  const E = { def: 'd1', rev: 88, engine: '0.244.0' };
  recordSets(file.as(ONLINE), { button: E });
  ok(JSON.stringify(readLedger(file.as(OFFLINE))) === JSON.stringify({ button: E }), `#4154: the offline build reads the as-built record the online build wrote (${JSON.stringify(readLedger(file.as(OFFLINE)))})`);
  recordSets(file.as(OFFLINE), { tag: E });
  ok(JSON.stringify(Object.keys(readLedger(file.as(ONLINE)))) === '["button","tag"]', `#4154: and adds to it, for the online build to read (${Object.keys(readLedger(file.as(ONLINE))).join(', ')})`);
  // A record past one key's room is kept in parts (#4162): every part crosses too.
  const big = fileRoot();
  const many = Object.fromEntries(Array.from({ length: 1200 }, (_, i) => [`set-${i}`, { ...E, def: 'x'.repeat(80) }]));
  recordSets(big.as(ONLINE), many);
  ok(big.shared.size > 1 && Object.keys(readLedger(big.as(OFFLINE))).length === 1200, `#4154: a record in ${big.shared.size} parts is read whole by the other build (${Object.keys(readLedger(big.as(OFFLINE))).length} sets)`);
  // A file saved before: the private record is read by the build that wrote it, and its next write shares all of it.
  const old = fileRoot();
  old.priv(ONLINE).set('prism3:asBuilt', JSON.stringify({ v: 1, sets: { button: E } }));
  recordSets(old.as(ONLINE), { tag: E });
  ok(JSON.stringify(Object.keys(readLedger(old.as(OFFLINE)))) === '["button","tag"]', `#4154: a file saved before keeps its as-built record, and the next write shares it (${Object.keys(readLedger(old.as(OFFLINE))).join(', ')})`);
}
{
  // BOTH BUILDS KEPT THEIR OWN RECORD before #4154: the first to write must not hide the other's entries.
  const E = (def: string, engine = '0.244.0') => ({ def, rev: 88, engine });
  const priv = (sets: unknown): string => JSON.stringify({ v: 1, sets });
  const file = fileRoot();
  file.priv(ONLINE).set('prism3:asBuilt', priv({ button: E('old') }));
  file.priv(OFFLINE).set('prism3:asBuilt', priv({ button: E('new'), tag: E('t') }));
  recordSets(file.as(ONLINE), { badge: E('b') });
  const off = readLedger(file.as(OFFLINE));
  ok(off.tag?.def === 't' && off.badge?.def === 'b', `#4154: a set only this build's private record holds is still read once the other build writes (${Object.keys(off).join(', ')})`);
  ok(off.button?.def === 'old', `#4154: a set both records hold, before this build has written, reads as the shared one (${off.button?.def})`);
  recordSets(file.as(OFFLINE), { chip: E('c') });
  ok(readLedger(file.as(ONLINE)).tag?.def === 't', `#4154: and this build's next write shares it (${Object.keys(readLedger(file.as(ONLINE))).join(', ')})`);

  // AN OLDER VERSION OF THE SAME PLUGIN, run after this one: it writes its private record only.
  const mixed = fileRoot();
  mixed.priv(ONLINE).set('prism3:asBuilt', JSON.stringify({ v: 1, parts: 3, sets: { button: E('first') } }));
  mixed.priv(ONLINE).set('prism3:asBuilt:1', JSON.stringify({ sets: { tag: E('t') } }));
  mixed.priv(ONLINE).set('prism3:asBuilt:2', JSON.stringify({ sets: { chip: E('c') } }));
  recordSets(mixed.as(ONLINE), { button: E('now') });
  const left = [...mixed.priv(ONLINE).keys()].filter((k) => /^prism3:asBuilt(:\d+)?$/.test(k));
  ok(!left.length && Object.keys(readLedger(mixed.as(OFFLINE))).length === 3, `#4154: a write moves the private record, every part, to shared data (left: ${left.join(', ') || 'none'})`);
  mixed.priv(ONLINE).set('prism3:asBuilt', priv({ button: E('older', '0.200.0') }));
  const on = readLedger(mixed.as(ONLINE));
  ok(on.button?.def === 'older' && on.tag?.def === 't', `#4154: a set an older version of this plugin rebuilt since reads as that build, not as current (${on.button?.def})`);
  recordSets(mixed.as(ONLINE), { button: E('now') });
  ok(readLedger(mixed.as(ONLINE)).button?.def === 'now', `#4154: and reads current again once this version updates it (${readLedger(mixed.as(ONLINE)).button?.def})`);
}
{
  // Clearing: a read falls back to the private copy, so a clear that left it there would bring the record back.
  const file = fileRoot();
  file.priv(ONLINE).set('mark', 'old');
  writeRecord(file.as(ONLINE), 'mark', '');
  ok(readRecord(file.as(ONLINE), 'mark') === '', `#4154: a cleared record stays cleared in a file saved before (${JSON.stringify(readRecord(file.as(ONLINE), 'mark'))})`);
}

// THE REGISTER: every private plugin-data read or write left in apps/plugin/src, by file, with the reason it stays.
// A file not listed fails by name, so a new record cannot go private unnoticed; a listed file with no calls left fails
// too, so the list shrinks as the follow-ups land.
const PRIVATE_DATA: Record<string, string> = {
  'style-guide.ts': '#4154: finding the tables and groups a file saved before marked privately, to share their marks',
  'file-record.ts': 'the fallback read for a file saved before #4154, and the write for a node with no shared-data methods',
};
{
  const src = join(dirname(fileURLToPath(import.meta.url)), 'src');
  const found = new Map<string, number>();
  const walk = (d: string): void => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) { walk(p); continue; }
      if (!/\.ts$/.test(e.name)) continue;
      const code = readFileSync(p, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
      const n = (code.match(/\.(get|set)PluginData\b/g) ?? []).length;
      if (n) found.set(p.slice(src.length + 1), n);
    }
  };
  walk(src);
  const unlisted = [...found.keys()].filter((f) => !(f in PRIVATE_DATA));
  ok(found.size > 0 && unlisted.length === 0,
    `#4154: every private plugin-data read or write in apps/plugin/src is in the register (${found.size} files; unlisted: ${unlisted.map((f) => `${f} (${found.get(f)})`).join(', ') || 'none'})`);
  const stale = Object.keys(PRIVATE_DATA).filter((f) => !found.has(f));
  ok(stale.length === 0, `#4154: every file in the register still has a private read or write (stale: ${stale.join(', ') || 'none'})`);
}

// The count goes last, in the form run-suites.ts reads, so the runner can hold this suite to its floor.
fails.forEach((f) => console.log(`  ❌ ${f}`));
console.log(fails.length ? `\n❌ ${fails.length} FAILED — ${pass + fails.length} assertions executed` : `\n✅ ALL PASS — ${pass} assertions executed`);
if (fails.length) process.exitCode = 1;
