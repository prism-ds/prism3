/**
 * THE AGENT'S PAGE, `docs/public/agent-connect.md` (#6310): the scripts and the lists it holds, written from the code.
 *
 *   npx tsx apps/plugin/agent-connect.ts            # write them into the page
 *   npx tsx apps/plugin/agent-connect.ts --check    # exit 1 if the page's differ
 *
 * The page is hand-written. Four of its code blocks are not: each is named in its fence (```js write), which no reader sees
 * once it is drawn, and this fills it. The scripts are `agent-snippets.ts`'s own `send` and `read`, the ones
 * `test-agent-link.ts` runs, made with stand-in values that are then turned into the names their first line sets, so one
 * copy serves every request. `test-agent-connect.ts` holds the page to this in CI, and runs what the page says.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { isEntry } from '@prism3/engine/harness';
import { envelope, readSnippet, sendSnippet } from './agent-snippets';
import { STARTER_SET } from '../studio/src/state/starter-set';

export const PAGE = fileURLToPath(new URL('../../docs/public/agent-connect.md', import.meta.url));

/** `js` with each stand-in, as a quoted string, turned into the expression it stands for. A stand-in the snippet no longer
 *  holds is refused, so a changed snippet can't leave one behind in the page. */
const named = (js: string, names: Record<string, string>): string => Object.entries(names).reduce((s, [standIn, expr]) => {
  if (!s.includes(`"${standIn}"`)) throw new Error(`agent-connect: the snippet no longer holds ${standIn}`);
  return s.replaceAll(`"${standIn}"`, () => expr);
}, js);

/** The id is made here, not typed: one used twice in a file is never run. */
const write = (): string => `const cmd="status", args={};
const id="a"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,6);
${named(sendSnippet({ ...envelope('@cmd', '@args', '@id'), issuedAt: '@at' }), { '@cmd': 'cmd', '@args': 'args', '@id': 'id', '@at': 'new Date().toISOString()' })}`;

/** The build report, the logs and the progress readings are left out of what it returns: Button's are 60,000 characters, more
 *  than an agent's Figma tool hands back. The read is still whole, so Prism3 is told that it was read. */
const read = (): string => `const ID="the sent id";
const read=()=>{${named(readSnippet('@id'), { '@id': 'ID' })}};
const r=read();
if(r.result){delete r.result.logs;if(r.result.data)delete r.result.data.build}
delete r.progress;return r;`;

/** What each named block holds. */
export const BLOCKS: Record<string, () => string> = {
  'js write': write,
  'js read': read,
  'json brand': () => '{"id": "Acme", "primary": "#5b3df5", "neutral": {"hue": "cool", "chroma": "subtle"}}',
  'json starter': () => JSON.stringify(STARTER_SET.map(([id]) => id)).replaceAll(',', ', '),
};

/** `md` with every named block filled. A block the page has lost, or holds twice, is refused by name. */
export const filled = (md: string): string => Object.entries(BLOCKS).reduce((page, [name, body]) => {
  const at = new RegExp(`(^\`\`\`${name}\\n)[\\s\\S]*?(^\`\`\`$)`, 'gm');
  if ((page.match(at) ?? []).length !== 1) throw new Error(`agent-connect: the page needs one \`\`\`${name} block`);
  return page.replace(at, (_all, open: string, close: string) => `${open}${body()}\n${close}`);
}, md);

if (isEntry(import.meta.url)) {
  const now = readFileSync(PAGE, 'utf8'), want = filled(now);
  if (!process.argv.includes('--check')) { writeFileSync(PAGE, want); console.log('wrote docs/public/agent-connect.md'); }
  else if (now !== want) { console.error('✗ docs/public/agent-connect.md is behind the code. Run: npx tsx apps/plugin/agent-connect.ts'); process.exit(1); }
  else console.log('✓ docs/public/agent-connect.md matches the code');
}
