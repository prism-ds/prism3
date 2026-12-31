/**
 * The component pages' data (#5983): which components get a page on the docs site, and the text each page may show.
 * Read from the engine's committed output, `packages/engine/out/components/components.ai.json`, never typed here.
 * `docs-components.mjs` draws the pages.
 *
 * `FIELDS` is an allow-list, so a field the engine adds stays off the site until someone puts it here, and
 * `test-docs-components.ts` fails by name until that choice is made. Left out on purpose: `ai.triggerKeywords` and
 * `ai.generationPriority` (search metadata for agents), `composition.planned` (components that aren't built) and
 * `syncBoundary` (a maintainer record) and `rightToLeft` (for an agent going from a Figma set to its component, #6741).
 * A building block, an id that starts with `_`, gets no page of its own.
 */
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../packages/engine/out/components');

/** Each field a page may show. `true` takes the field whole; an object takes only the keys it names. */
export const FIELDS = {
  id: true, name: true, aliases: true, category: true, status: true, inherits: true,
  summary: true, description: true,
  props: true, states: true, variants: true,
  accessibility: true, motion: true, content: true, contentModel: true, docs: true,
  ai: { primaryPurpose: true, whenToUse: true, avoidWhen: true, commonPartners: true },
  composition: { composesWith: true, alternativeTo: true, supersedes: true, supersededBy: true, replacesPatterns: true },
};

const pick = (from, fields) => Object.fromEntries(Object.entries(fields)
  .filter(([k]) => from[k] !== undefined)
  .map(([k, take]) => [k, take === true ? from[k] : pick(from[k], take)]));

const registered = Object.values(JSON.parse(readFileSync(join(OUT, 'components.ai.json'), 'utf8')).components);
const hasPage = new Set(registered.map((c) => c.id).filter((id) => !id.startsWith('_')));

/** The page a component id has, relative to `/docs/`, or null: a building block, or an id that isn't registered. */
export const componentPath = (id) => (hasPage.has(id) ? `components/${id}.html` : null);

/** Every component page, in the engine's order: `{ path, markdown, component }`. `markdown` is the engine's own page for
 *  it, the file an agent reads, and `component` holds the allowed fields as the engine wrote them. */
export const componentPages = () => registered
  .filter((c) => hasPage.has(c.id))
  .map((c) => ({ path: componentPath(c.id), markdown: join(OUT, `${c.id}.md`), component: pick(c, FIELDS) }));
