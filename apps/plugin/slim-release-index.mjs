/**
 * THE BUNDLED RELEASE INDEX IS BOUNDED BY WHAT THE PLUGIN READS (#5565, owner decision Q5565.4 A).
 *
 * `docs/public/releases/index.json` is the fold's record: every release, with its highlights and every Figma and
 * token item. The plugin main thread bundles it (`library-about.ts`, `release-summary.ts`) and reads far less. Each
 * fold adds a release's whole entry, so the file grew the main thread by about 28 KB per fold against a ceiling with
 * about 6 KB of headroom. This esbuild plugin slims the file on the way into the bundle and nothing else: the file on
 * disk, its docs page and the lint that checks it against git are untouched.
 *
 * WHAT THE CODE READS, which is the whole contract of the slim form:
 *   · The newest release (the one the plugin's engine builds at, since the fold writes the number and the entry
 *     together): `whatChanged` and `countsLine` (every item's class, area, kind, component and sentence, except that a
 *     new token's line reads only the FIRST backticked name of its sentence, so those items travel as `newTokens`, the
 *     names), and `release-summary`'s `md` and its highlights, which it reads off the items (they are the release's
 *     breaking and new Figma items, so the bundle does not carry them twice).
 *   · Every older release: only its Figma items' class, area, component and sentence (`lastChangedIn`,
 *     `publishDescription`), plus its version and date. Its token items, highlights, `kind`, `md` and `json` are never
 *     read, so they are not bundled.
 * `test-release-index-slim.ts` holds the slim form to that: every reader returns the same words on the slim index as
 * on the full one, and what is dropped cannot change the bytes.
 *
 * WRITTEN SHORT (#2875). Reader summaries are longer than "builds differently", and the main thread had about 300 B for
 * the next release. So the slim index is bundled packed (`packReleaseIndex`): an item's class, area and kind are an
 * index into a table, its set is written once instead of twice, and a sentence several sets share is written once. The
 * module unpacks it on load to exactly the slim form, so the readers see no difference.
 *
 * This keeps the per-release cost to the Figma items alone. It does not cap how many older releases are bundled: their
 * Figma items are what "Last changed in" and the publish description list for a file built long ago.
 */
import { readFile } from 'node:fs/promises';

const cmp = (a, b) => {
  const pa = a.split('.').map(Number), pb = b.split('.').map(Number);
  return pa[0] - pb[0] || pa[1] - pb[1] || pa[2] - pb[2];
};

/** The first backticked name of a sentence, as `whatChanged` reads a new token's line: "`color.x` is new." → "color.x". */
const firstName = (text) => /`([^`]+)`/.exec(text)?.[1] ?? null;

/** The index as the plugin bundles it. Pure: the same index in gives the same slim index out. */
export const slimReleaseIndex = (ix) => {
  const newest = ix.releases.reduce((a, r) => (a === null || cmp(r.version, a) > 0 ? r.version : a), null);
  return {
    ...ix,
    releases: ix.releases.map((r) => {
      if (r.version === newest) {
        const isNewToken = (i) => i.class === 'new' && i.area === 'tokens';
        const { highlights, ...rest } = r;
        return { ...rest, items: r.items.filter((i) => !isNewToken(i)), newTokens: r.items.filter(isNewToken).map((i) => firstName(i.text)).filter(Boolean) };
      }
      return {
        version: r.version, from: r.from, date: r.date, counts: r.counts,
        items: r.items.filter((i) => i.area === 'figma').map(({ class: c, area, component, text }) => ({ class: c, area, ...(component === undefined ? {} : { component }), text })),
      };
    }),
  };
};

/** What the packed module runs to restore one item: `[head, set, tail]`, where a numeric tail is a shared one. */
const UNPACK = '([h,s,t])=>({...H[h],component:s,text:`\\`${s}\\`${typeof t=="number"?T[t]:t}`})';

/** A slim index as the source of an ES module whose default export deep-equals it. An item that does not open with its
 *  own set's name (a token item) is written as it is. */
export const packReleaseIndex = (slim) => {
  const heads = [], tails = [], uses = new Map();
  const tailOf = (i) => (i.component && i.text.startsWith(`\`${i.component}\``) ? i.text.slice(i.component.length + 2) : null);
  for (const r of slim.releases) for (const i of r.items) { const t = tailOf(i); if (t !== null) uses.set(t, (uses.get(t) ?? 0) + 1); }
  const at = (list, x) => { const n = list.indexOf(x); return n < 0 ? list.push(x) - 1 : n; };
  const pack = (i) => {
    const t = tailOf(i);
    if (t === null) return i;
    const { component, text, ...head } = i;
    return [at(heads, JSON.stringify(head)), component, uses.get(t) > 1 ? at(tails, t) : t];
  };
  const releases = slim.releases.map((r) => ({ ...r, items: r.items.map(pack) }));
  return [
    `const H=[${heads.join(',')}],T=${JSON.stringify(tails)},u=${UNPACK};`,
    `const x=${JSON.stringify({ ...slim, releases })};`,
    'for(const r of x.releases)r.items=r.items.map(i=>Array.isArray(i)?u(i):i);',
    'export default x;',
  ].join('\n');
};

/** The esbuild plugin: the release index, slimmed and packed. */
export const slimReleaseIndexPlugin = {
  name: 'slim-release-index',
  setup(build) {
    build.onLoad({ filter: /[\\/]docs[\\/]public[\\/]releases[\\/]index\.json$/ }, async (args) => ({
      contents: packReleaseIndex(slimReleaseIndex(JSON.parse(await readFile(args.path, 'utf8')))),
      loader: 'js',
    }));
  },
};
