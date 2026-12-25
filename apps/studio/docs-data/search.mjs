/**
 * The docs site's search index (#5983): one entry per page of the site, read off the page as it is served, so a page the
 * site gains is searchable with nothing to add here. No dependency. Data only: nothing loads it yet.
 *
 * An entry is `{ path, title, summary, headings }`: `path` relative to `/docs/`, `summary` the page's first paragraph,
 * and each heading `{ id, text }`, so a result can land on the section it matched. Body text is left out, which keeps the
 * file small enough to fetch on the first keystroke.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DOCS_DIR, docsFiles, drawnPages } from '../docs-route.mjs';

const text = (html = '') => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

/** Every page the site serves, as `{ path, html }`, in the words it is served with: the ones drawn, then the hand-written
 *  ones no drawing replaces. */
export const sitePages = () => {
  const drawn = drawnPages();
  const paths = new Set(drawn.map((p) => p.path));
  return [...drawn, ...docsFiles().filter((f) => f.endsWith('.html') && !paths.has(f)).map((path) => ({ path, html: readFileSync(join(DOCS_DIR, path), 'utf8') }))];
};

/** One page's entry. A page with no `<h1>` in its HTML (the ecosystem map draws its own) takes its `<title>`. */
export const searchEntry = ({ path, html }) => {
  const body = /<main[\s\S]*?<\/main>/.exec(html)?.[0] ?? '';
  return {
    path,
    title: text(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(body)?.[1]) || text(/<title>([\s\S]*?)<\/title>/.exec(html)?.[1]),
    summary: text(/<p[^>]*>([\s\S]*?)<\/p>/.exec(body)?.[1]),
    headings: [...body.matchAll(/<h[23]\b[^>]*? id="([^"]+)"[^>]*>([\s\S]*?)<\/h[23]>/g)].map((m) => ({ id: m[1], text: text(m[2]) })),
  };
};

/** The whole site's index. */
export const searchIndex = () => sitePages().map(searchEntry);
