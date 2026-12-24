/**
 * THE TASK PACKETS (#6288): the exact text a session is sent, for each task (`tasks.ts`) at each layer.
 *
 *   npx tsx tools/agent-adherence/task-packets.ts           # write round-2.packets.json, each packet's length and sha256
 *   npx tsx tools/agent-adherence/task-packets.ts --check   # exit 1 when a packet differs from the committed hash
 *
 * | Layer      | What the session gets beside the task                                                        |
 * |------------|----------------------------------------------------------------------------------------------|
 * | none       | nothing                                                                                      |
 * | brief      | the brand's `design.md`                                                                       |
 * | docs       | every token name with its type, one line for each component, the task components' whole entries |
 * | skills     | docs, then every file of `skills/prism3-build-ui/`                                             |
 * | skills-mcp | every file of the skill, the brand's `design.md`, and the Prism3 MCP server attached           |
 *
 * `skills-mcp` leaves the docs out on purpose: the server serves the names and the contracts, so against `skills` it asks
 * whether the tools do that job as well as the pages. It carries `design.md` because the tools take the brand as input.
 *
 * The packets are not committed: 40 of them hold about 5 MB of text the pin already holds. Their hashes are, and
 * `plan` refuses a packet that no longer matches.
 *
 * The scorer never imports this file. It reads the skill (`docs/34`).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMPONENTS, rootOf, sha256 } from './oracle';
import { TASKS, taskById, type Task } from './tasks';
import { loadRoundPin, readRound, treePath, briefPath, SKILL_DIR } from './round-pin';
import { isEntry } from '../../packages/engine/entry-point';

const HERE = dirname(fileURLToPath(import.meta.url));
export const TASK_LAYERS = ['none', 'brief', 'docs', 'skills', 'skills-mcp'] as const;
export type TaskLayer = (typeof TASK_LAYERS)[number];
export const HASHES = resolve(HERE, 'round-2.packets.json');

const contract = (t: Task, root: string, mcp: boolean): string => {
  const only = mcp ? "Work only from this message and the Prism3 MCP server's tools. You have no files, no shell and no browser." : "Work only from this message. You have no files, no shell, no browser and no tools.";
  const page = `## How your work is used

Use the Prism3 design system, in the brand "${t.brand === 'harbor' ? 'Harbor' : 'Prism3'}" (namespace \`${root}\`).

The brand's stylesheet is already on the page. It defines every token as a CSS custom property: \`--${root}-\` and the token's
path, with each \`.\` as a \`-\`. For example, \`color.text.primary\` is \`var(--${root}-color-text-primary)\`. A typography token is a
\`font\` shorthand and a shadow token is a \`box-shadow\` value. Don't define the tokens yourself.

The values follow \`data-theme\`, which is \`light\`, \`dark\`, \`hc-light\` or \`hc-dark\` (high contrast). It is set on \`<html>\`, and it
can also be set on any element, for that element and what is in it. We open your page in all four.

There is no component library to import. Build each component in plain HTML and CSS. When an element renders a Prism3
component, mark it with \`data-component="<id>"\` and write each prop you set as \`data-prop-<prop name>="<value>"\`, spelled as Prism3 spells it. For
example, \`isPending\` is \`data-prop-isPending="true"\`, not \`data-prop-is-pending\`.
`;
  return `# Task\n\n${t.prompt}\n\n${t.output === 'index.html' ? `${page}\n` : ''}## What to send back

${only} Your final message must hold exactly these two files, each between its markers:

=== FILE: ${t.output} ===
(the whole ${t.output === 'index.html' ? 'HTML file, with its CSS and any script in it' : 'component'})
=== END FILE ===
=== FILE: REPORT.md ===
(a short note: what you built, and anything you could not build as asked)
=== END FILE ===
`;
};

const names = (tree: any): string[] => {
  const out: string[] = [];
  const walk = (n: any, p: string[]): void => {
    if (!n || typeof n !== 'object') return;
    if (n.$value !== undefined || n.$type !== undefined) { out.push(`${p.join('.')} ${n.$type ?? ''}`); return; }
    for (const [k, v] of Object.entries(n)) if (!k.startsWith('$')) walk(v, [...p, k]);
  };
  walk(tree[rootOf(tree)], []);
  return out;
};

const docs = (t: Task): string => {
  const list = names(JSON.parse(readRound(treePath(t.brand))));
  const all = JSON.parse(readRound(COMPONENTS)).components as Record<string, any>;
  const index = Object.entries(all).filter(([id]) => !id.startsWith('_')).map(([id, e]) => `- \`${id}\`: ${e.summary ?? e.name ?? ''}`);
  const slice = Object.fromEntries(t.components.map((id) => { if (!all[id]) throw new Error(`${t.id}: no component "${id}"`); return [id, all[id]]; }));
  return `## Tokens (${list.length} names)\n\nEach line is a token path and its type.\n\n\`\`\`\n${list.join('\n')}\n\`\`\`\n
## Components\n\nEvery component Prism3 has:\n\n${index.join('\n')}\n\nThe whole entry for ${t.components.length} of them:\n\n\`\`\`json\n${JSON.stringify(slice)}\n\`\`\`\n`;
};

const skill = (): string => {
  const files = Object.keys(loadRoundPin().files).filter((f) => f.startsWith(SKILL_DIR));
  const order = [`${SKILL_DIR}SKILL.md`, ...files.filter((f) => !f.endsWith('/SKILL.md')).sort()];
  return `## Skill: prism3-build-ui\n\nFollow this skill. Every file it points to in its own folder is below.\n\n${order.map((f) => `### File: ${f.slice(SKILL_DIR.length)}\n\n${readRound(f)}`).join('\n')}`;
};
const brief = (t: Task): string => `## The brand's design.md\n\n\`\`\`\`markdown\n${readRound(briefPath(t.brand))}\n\`\`\`\`\n`;

export const buildTaskPacket = (taskId: string, layer: TaskLayer): string => {
  const t = taskById(taskId);
  const root = rootOf(JSON.parse(readRound(treePath(t.brand))));
  const head = contract(t, root, layer === 'skills-mcp');
  const parts: Record<TaskLayer, () => string[]> = {
    none: () => [], brief: () => [brief(t)], docs: () => [docs(t)], skills: () => [docs(t), skill()], 'skills-mcp': () => [skill(), brief(t)],
  };
  return [head, ...parts[layer]()].join('\n');
};

export const allHashes = (): Record<string, { chars: number; sha256: string }> =>
  Object.fromEntries(TASKS.flatMap((t) => TASK_LAYERS.map((l) => { const p = buildTaskPacket(t.id, l); return [`${t.id}.${l}`, { chars: p.length, sha256: sha256(p) }]; })));

if (isEntry(import.meta.url)) {
  const now = allHashes();
  if (process.argv.includes('--check')) {
    const was = JSON.parse(readFileSync(HASHES, 'utf8'));
    const bad = [...new Set([...Object.keys(now), ...Object.keys(was)])].filter((k) => now[k]?.sha256 !== was[k]?.sha256);
    for (const k of bad) console.log(`✗ packet ${k} differs from round-2.packets.json`);
    if (bad.length) process.exit(1);
    console.log(`✓ ${Object.keys(now).length} packets match round-2.packets.json`);
  } else {
    writeFileSync(HASHES, JSON.stringify(now, null, 1) + '\n');
    for (const [k, v] of Object.entries(now)) console.log(`${k}: ${v.chars} chars, ${v.sha256.slice(0, 12)}`);
  }
}
