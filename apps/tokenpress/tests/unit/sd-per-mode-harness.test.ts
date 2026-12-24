/**
 * prism3 #5780 — the per-mode Style Dictionary harness (`tests/sd-per-mode`) read `dark`, `light` and `wireframe` after
 * the committed export moved to `desktop` and `mobile`. Its first build failed on references to files no config read,
 * and nothing said so, because CI doesn't install Style Dictionary 3.
 *
 * This holds what the harness needs from the two sides, with no Style Dictionary: one config per mode folder, and in
 * each config's own sources, every reference found and no token defined twice.
 *
 * The modes and the count of tokens the naive glob defines twice are TYPED BY HAND from the export's folders (docs/34).
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, test, expect } from '../../test-harness';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const harness = join(root, 'tests/sd-per-mode');
const tokens = join(root, 'test-examples/tokens/tokens');
const read = (path: string): any => JSON.parse(readFileSync(path, 'utf8'));

const MODES = ['desktop', 'mobile'];

/** The export files a config's sources match. A source names one folder of `tokens/`, or takes every folder. */
function sourceFiles(config: string): string[] {
  return (read(join(harness, config)).source as string[]).flatMap(source => {
    const folder = source.match(/^tokens\/(?:([a-z-]+)\/)?\*\*\/\*\.json$/);
    if (!folder) throw new Error(`${config}: a source this test can't read: ${source}`);
    const dir = folder[1] ? join(tokens, folder[1]) : tokens;
    if (!existsSync(dir)) return []; // a glob that matches nothing, as Style Dictionary reads it
    return (readdirSync(dir, { recursive: true }) as string[]).filter(f => f.endsWith('.json')).map(f => join(dir, f));
  });
}

/** Every token path the files define, once per definition, and every `{reference}` their values hold. */
function scan(files: string[]): { defined: string[]; references: string[] } {
  const defined: string[] = [];
  const references: string[] = [];
  const walk = (node: any, path: string[]): void => {
    if (!node || typeof node !== 'object') return;
    if ('$value' in node) {
      defined.push(path.join('.'));
      references.push(...(JSON.stringify(node.$value).match(/\{[^{}":]+\}/g) || []).map(r => r.slice(1, -1)));
      return;
    }
    Object.keys(node).filter(k => k[0] !== '$').forEach(k => walk(node[k], path.concat(k)));
  };
  files.forEach(f => walk(read(f), []));
  return { defined, references };
}

const twice = (paths: string[]): string[] => paths.filter((p, i) => paths.indexOf(p) !== i);

describe('the per-mode Style Dictionary harness reads the committed export (#5780)', () => {
  test('there is one config and one build step for each mode folder', () => {
    expect(readdirSync(tokens).filter(f => f !== 'shared').sort()).toEqual(MODES);
    const configs = readdirSync(harness).filter(f => /^sd\..*\.json$/.test(f) && f !== 'sd.naive-glob.json');
    expect(configs.sort()).toEqual(['sd.desktop.json', 'sd.mobile.json']);
    expect(read(join(harness, 'package.json')).scripts['build:all']).toBe('npm run build:desktop && npm run build:mobile');
  });

  MODES.forEach(mode => {
    test(`${mode}: every reference is in the files it reads, and no token is defined twice`, () => {
      const { defined, references } = scan(sourceFiles(`sd.${mode}.json`));
      expect(references.length).toBeGreaterThan(0);
      expect(references.filter(r => defined.indexOf(r) === -1)).toEqual([]);
      expect(twice(defined)).toEqual([]);
    });
  });

  test('the naive glob defines the ten fluid sizes twice, which is what the harness shows', () => {
    expect(twice(scan(sourceFiles('sd.naive-glob.json')).defined)).toHaveLength(10);
  });
});
