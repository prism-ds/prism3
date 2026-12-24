/**
 * The Unreleased page (#5983, Q-DS5): every change merged since the newest engine version, from the change notes waiting in
 * `packages/engine/changes/`, which the next fold writes into a version's release notes. Each is shown as its author wrote
 * it: the first sentence, which opens to the rest. A class here is the note's own: `minor` is any change in behavior and
 * `patch` changes no generated file, so neither is a release note's "New" or "Fixes", which are read off the contracts.
 */
import { unreleased } from './docs-data/releases.mjs';
import { partsOf, renderMarkdown, shell } from './docs-markdown.mjs';

const AT = 'releases/unreleased.html';

/** A note's first sentence, and what follows it. */
const cut = (text) => { const m = /^([\s\S]*?[.!?:])(?=\s+[A-Z`"*(]|\s*\n|$)([\s\S]*)$/.exec(text); return m ? [m[1], m[2].trim()] : [text, '']; };

const draw = (docsDir) => {
  const part = partsOf(docsDir), word = (k, slots = {}) => part(`unreleased-${k}`, slots), { since, count, notes } = unreleased();
  const html = (md) => { const { lede, sections } = renderMarkdown(md, part); return { lede, rest: sections.map((s) => s.html).join('\n') }; };
  const entry = ({ text }) => {
    const [first, more] = cut(text), head = html(first).lede, body = more && html(more);
    return `<li>${body ? `<details><summary>${head}</summary>${body.lede ? `<p>${body.lede}</p>` : ''}${body.rest}</details>` : `<p>${head}</p>`}</li>`;
  };
  const sections = ['breaking', 'minor', 'patch'].map((id) => ({ id, list: notes.filter((n) => (n.breaking ? 'breaking' : n.engine) === id) })).filter((s) => s.list.length);
  return shell(docsDir, {
    at: AT, root: '../',
    slots: () => {
      const links = sections.map((s) => `<a href="#${s.id}">${word(s.id)}</a>`);
      return {
        title: part('title', { text: word('title') }),
        path: part('path-page', { root: '../', section: part('section-releases', {}), text: word('title') }),
        article: [part('head', { title: word('title'), plain: '', lede: `<p class="lede">${word('lede', { since })}</p>\n${word('facts', { since, count })}`, tabs: part('tabs', { links: links.join('') }), list: part('list', { links: links.map((l) => `<li>${l}</li>`).join('') }) }),
          ...sections.map((s) => `<section class="sec" aria-labelledby="${s.id}"><div class="sec-h"><h2 id="${s.id}">${word(s.id)}</h2><p class="sec-d">${word(`${s.id}-note`)}</p></div><div class="sec-b"><ul class="changes">${s.list.map(entry).join('')}</ul></div></section>`)].join('\n'),
        source: word('source'),
      };
    },
  });
};

/** The page, by its address below `/docs/`. */
export const UNRELEASED_PAGE = { [AT]: draw };
