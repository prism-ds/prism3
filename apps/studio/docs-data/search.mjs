/**
 * The docs site's search index (#5983, Q-DS7), served at `/docs/search.json` and fetched when a reader opens search. Every
 * page of the site is in it, read off the page as it is served, so a page the site gains is searchable with nothing to add
 * here; and every token of the Prism3 example brand, which lands on its row. No dependency: `docs.js` matches in the page.
 *
 *   · `pages` and `components`: `{ p, t, s, h }`, the address below `/docs/`, the title, the first paragraph, and its
 *     headings as `[id, text]`, so a result can land on the section it matched.
 *   · `tokens`: `[path, value, address]`.
 *
 * Kept small, because a phone fetches it whole: the names are short, a summary is cut, body text is left out, and so are the
 * `###` headings of a report or a release note and every heading of a component's page, which are the same words on every one.
 */
import { tokenPages } from './tokens.mjs';
import { tokenPage } from '../docs-tokens.mjs';

const text = (html = '') => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
/** A line's worth: whole words, up to 140 letters. */
const short = (s) => (s.length <= 140 ? s : `${s.slice(0, 140).replace(/\s+\S*$/, '')}…`);

/** One page's entry. Its title is the browser tab's, which tells two brands' pages apart. */
export const searchEntry = ({ path, html }) => {
  const body = /<main[\s\S]*?<\/main>/.exec(html)?.[0] ?? '';
  const levels = path.startsWith('components/') ? '(?!)' : /^(reports|releases)\//.test(path) ? '2' : '[23]';
  const h = [...body.matchAll(new RegExp(`<h(${levels})\\b[^>]*? id="([^"]+)"[^>]*>([\\s\\S]*?)</h\\1>`, 'g'))].map((m) => [m[2], text(m[3])]);
  return {
    p: path, t: text(/<title>([\s\S]*?)<\/title>/.exec(html)?.[1]).replace(/ · Prism3 docs$/, ''),
    s: short(text(/<p[^>]*>([\s\S]*?)<\/p>/.exec(body)?.[1])), ...(h.length ? { h } : {}),
  };
};

/** The index over the site's pages, `{ path, html }` each. */
export const searchIndex = (pages) => {
  const entries = pages.map(searchEntry), component = (e) => /^components\/(?!index\.html)/.test(e.p);
  return {
    pages: entries.filter((e) => !component(e)), components: entries.filter(component),
    tokens: tokenPages('prism3').rows.map((r) => {
      const v = r.values, value = (m) => (typeof v[m].literal === 'object' ? '' : String(v[m].literal));
      return [r.path, r.tier === 'color' && v.dark ? `${value('light')}, dark ${value('dark')}` : value('light'), tokenPage(r.path)];
    }),
  };
};
