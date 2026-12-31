/**
 * WHICH FILE IS NEW TO A PERSON (#5484, Q-FR4 A): `file-first-seen` is sent once for a file that already holds a brand, never
 * again on that computer, and never to whoever wrote the brand there. Kept in `clientStorage`; the file is not written.
 *
 *   npx tsx apps/plugin/test-first-seen.ts
 *
 * Mutations this fails by name (`src/main.ts`): the flag not set in `pointAtSummary` → `once`; `markFileSeen` not called →
 * `the writer`; `pointAtSummary` called for a file with no brand → `no brand`.
 */
import { emptyFile } from './empty-file';

let failed = 0, executed = 0;
const say = console.log;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) say(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };

const { figma, ui, kept } = await emptyFile();
const g = globalThis as Record<string, unknown>;
const stored = new Map<string, unknown>();
(figma as any).clientStorage = { getAsync: async (k: string) => stored.get(k), setAsync: async (k: string, v: unknown) => { stored.set(k, v); }, deleteAsync: async (k: string) => { stored.delete(k); }, keysAsync: async () => [...stored.keys()] };
Object.assign(g, { figma, __html__: '', PRISM3_BUILD: '2026-12-31T00:00:00Z tree-test0000', PRISM3_BUILD_AT: 1_798_675_200, PRISM3_RELEASE: true, PRISM3_DEV: false, PRISM3_NETWORK: false });
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) return; say(...a); };
let sent: any[] = [];
ui.postMessage = (m: any) => { sent.push(m); };
const wait = (ms = 150): Promise<void> => new Promise((res) => setTimeout(res, ms));
let n = 0;
/** Prism3 opened on the file: a fresh `main.ts`, and what it sends its panel. */
const open = async (): Promise<number> => {
  sent = [];
  const fresh = `./src/main?open ${n++}`;
  await import(fresh);
  (ui as any).onmessage({ type: 'ui-ready' }, {});
  await wait(400);
  return sent.filter((m) => m.type === 'file-first-seen').length;
};
const seen = (): string[] => [...stored.keys()].filter((k) => k.startsWith('prism3:seen-file:'));
const BRAND = { id: 'Acme', primary: '#5b3df5', neutral: { hue: 'cool', chroma: 'subtle' }, modes: ['light'] };

ok(await open() === 0 && seen().length === 0, 'no brand: a file with none is not pointed at, and nothing is remembered');
(ui as any).onmessage({ type: 'apply-theme', input: BRAND }, {});
for (let i = 0; i < 100 && !sent.some((m) => m.type === 'apply-result'); i++) await wait(100);
ok(sent.some((m) => m.type === 'apply-result' && m.ok) && !!kept.get('prism3:brandInput'), 'premise: the brand is written');
ok(seen().length === 1 && await open() === 0, `the writer: whoever wrote the brand here is shown no card (${seen().join()})`);
stored.clear();   // a teammate: the same file, another person's storage
ok(await open() === 1, 'a teammate: the first time, the panel is told');
ok(await open() === 0, 'once: not the second time');

console.log = say;
say(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed || executed < 5 ? 1 : 0);
