/**
 * The component specs download survives a throwing exporter (#4561), no browser, no engine.
 *
 *   npx tsx apps/studio/test-component-specs-download.ts
 *
 * `exporter.files(...)` sat outside the `try`, and the click calls the export as `void …`, so a throw became an unhandled
 * rejection: no download, no trace. The expected counts and messages are typed below (docs/34).
 */
import type { BrandInput } from '@prism3/engine';
import { downloadComponentSpecs, provideComponentSpecsExporter, provideComponentSpecsLoader } from './src/state/component-specs-export';

let executed = 0, failed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) { console.log(`  ✓ ${label}`); return; }
  failed++;
  console.error(`  ✗ ${label}`);
};

const input = { id: 'sample' } as unknown as BrandInput;
const rig = () => {
  const downloads: string[] = [], logs: string[] = [];
  return { downloads, logs,
    download: (files: { name: string }[], name: string) => { downloads.push(`${name}: ${files.map((f) => f.name).join(',')}`); },
    log: (message: string) => { logs.push(message); } };
};
/** Settles with the rejection if there is one, so an unhandled throw fails an assertion rather than the process. */
let handed: boolean | null = null;
const run = async (r: ReturnType<typeof rig>): Promise<string | null> => {
  handed = null;
  try { handed = await downloadComponentSpecs(input, 'sample', r.download, r.log); return null; } catch (e) { return String(e); }
};

(async () => {
  console.log('\n1. A chunk that fails to load downloads nothing and is logged (#3429, kept)');
  provideComponentSpecsLoader({ fileNames: () => [], load: async () => { throw new Error('chunk 404'); } });
  let r = rig();
  ok(await run(r) === null, 'the download settles without throwing');
  ok(r.downloads.length === 0 && r.logs.join('|') === 'component specs: the chunk did not load', 'no file, one log line');
  ok(handed === false, '#5913: it answers false, so Export can say it failed');

  console.log('\n2. An exporter that throws downloads nothing and is logged (#4561)');
  provideComponentSpecsExporter({ fileNames: () => [], files: () => { throw new Error('exporter broke'); } });
  r = rig();
  ok(await run(r) === null, 'the download settles without throwing');
  ok(r.downloads.length === 0, 'no file is downloaded');
  ok(r.logs.join('|') === 'component specs: the exporter threw', 'one log line names the exporter');
  ok(handed === false, '#5913: it answers false, so Export can say it failed');

  console.log('\n3. A working exporter hands over every file, in order, as one download (#4303)');
  provideComponentSpecsExporter({ fileNames: () => [], files: (_i, slug) => [{ name: `${slug}.a.json`, text: '{}' }, { name: `${slug}.b.json`, text: '{}' }] });
  r = rig();
  ok(await run(r) === null && r.logs.length === 0, 'no error, nothing logged');
  ok(r.downloads.join('|') === 'sample: sample.a.json,sample.b.json', 'both files, in order, in one download');
  ok(handed === true, '#5913: it answers true');

  console.log(`\n${executed - failed}/${executed} component-specs-download assertions passed.`);
  if (failed) process.exit(1);
})();
