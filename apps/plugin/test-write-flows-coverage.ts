/**
 * EVERY WAY INTO THE PLUGIN IS ONE OF THE WRITE-FLOW TABLE'S, OR SAYS WHY NOT (#6786).
 *
 *   npx tsx apps/plugin/test-write-flows-coverage.ts
 *
 * A flow that writes to the file and has no rows is how the same fault is found again by hand. So each message the panel can
 * send (`main.ts`'s `onUiMessage` cases, read from the source) and each command an agent can (`AGENT_COMMANDS`) is listed here: the
 * table that holds its rows, why it writes nothing of the file's, or that it writes and has no rows yet, with the issue.
 * One that is listed nowhere fails, and so does a listing for one that is gone.
 */
import { readFileSync } from 'node:fs';
import { AGENT_COMMANDS as COMMANDS } from './src/agent-protocol';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (!cond) failed++; console.log(`  ${cond ? '✓' : '✗'} ${label}`); };

const ROWS = (table: string): string => `rows:${table}`;
const READS = 'writes nothing to the file';
const LATER = 'writes, and has no rows yet (#6786)';

const PANEL: Record<string, string> = {
  'apply-theme': ROWS('brand'), 'update-sets': ROWS('update'), 'build-components': ROWS('panel'), prune: ROWS('panel'), 'draw-sheet': ROWS('panel'),
  'style-guide': ROWS('panel'), 'agent-command': ROWS('agent'),
  'update-run': 'part of every Update file row: where its undo step starts and ends', 'update-stop': 'the Stop of the Update file rows',
  'add-queue': 'part of adding a set: the queue, kept in the file', 'history-keep': 'part of every row: the run’s History record',
  'step-answer': 'part of every row that writes: the panel’s answer before the write’s undo step closes (#7256)',
  'doc-settings-save': 'part of Docs’ Update file: what is chosen, kept in the file',
  'ui-ready': READS, 'set-preview-lists': READS, 'set-theme-pref': READS, 'file-sets-request': READS, 'due-request': READS, 'docs-state-request': READS,
  'show-set': READS, 'activity-note': READS, 'activity-running': READS, 'run-ended': READS, 'hand-edits-request': READS, 'update-check-request': READS,
  'manifest-export': READS, 'docs-leads-request': READS, 'keep-edits': READS, 'saved-input-request': READS, 'brand-taken': READS, 'sheet-watch': READS,
  'sheet-plan': READS, 'open-docs': READS, 'open-issue': READS, 'open-agent-apps': READS, 'style-guide-catalog-request': READS, 'scan-file': READS, 'layer-scan': READS,
  'remap-saved-read': READS, 'remap-keep': READS, 'remap-stop': READS, 'scan-stop': READS, 'scan-scope-watch': READS, 'select-frame': READS,
  'select-layers': READS, 'agent-stop': 'the Stop of the agent rows', 'style-guide-cancel': 'the Stop of a style guide run', 'agent-link': READS,
  'agent-bridge': READS, 'agent-bridge-paired': READS, 'agent-bridge-unpaired': READS, 'resize-ui': READS, 'minimize-ui': READS,
  'updates-off': LATER, 'draw-specs': LATER, 'file-setup': LATER, 'style-guide-cleanup': LATER, 'panels-clean': LATER, 'remap-apply': LATER,
};
const AGENT: Record<string, string> = {
  'apply-theme': ROWS('agent'), 'set-override': ROWS('agent'), 'update-components': ROWS('agent'),
  ...Object.fromEntries(['activity', 'audit-frames', 'component-keys', 'context', 'inspect', 'size-usage', 'snapshot', 'status', 'readback'].map((c) => [c, READS])),
  'stop-run': 'the Stop of the agent rows',
  ...Object.fromEntries(['add-queue', 'adopt-members', 'annotate', 'build-components', 'capture-baseline', 'docs-select', 'draw-specs', 'file-setup', 'panels-add', 'panels-clean',
    'prune', 'rename-layers', 'restyle-text', 'set-layout', 'set-properties', 'set-text', 'style-guide', 'style-guide-select', 'swap-instances', 'update-file', 'updates-off'].map((c) => [c, LATER])),
};

const main = readFileSync(new URL('./src/main.ts', import.meta.url), 'utf8');
const at = main.indexOf('onUiMessage((msg: UiToMain)');
const cases = [...new Set([...main.slice(at).matchAll(/^ {4}case '([a-z-]+)':/gm)].map((m) => m[1]))];
ok(at > 0 && cases.length > 40, `premise: the panel's messages were read from main.ts (${cases.length})`);
const unlisted = (have: readonly string[], list: Record<string, string>) => have.filter((x) => !list[x]);
const gone = (have: readonly string[], list: Record<string, string>) => Object.keys(list).filter((x) => !have.includes(x));
ok(!unlisted(cases, PANEL).length, `every message the panel sends is listed (unlisted: ${unlisted(cases, PANEL).join(', ') || 'none'})`);
ok(!gone(cases, PANEL).length, `and nothing is listed that the plugin no longer takes (${gone(cases, PANEL).join(', ') || 'none'})`);
ok(!unlisted(COMMANDS, AGENT).length, `every command an agent sends is listed (unlisted: ${unlisted(COMMANDS, AGENT).join(', ') || 'none'})`);
ok(!gone(COMMANDS, AGENT).length, `and nothing is listed that is no command (${gone(COMMANDS, AGENT).join(', ') || 'none'})`);
for (const table of ['update', 'brand', 'panel', 'agent']) ok([...Object.values(PANEL), ...Object.values(AGENT)].includes(ROWS(table)) && readFileSync(new URL(`./test-write-flows-${table}.ts`, import.meta.url), 'utf8').includes('runFlow('), `the ${table} table exists and runs its rows`);

console.log(failed ? `\n❌ ${failed} FAILED — ${executed} assertions executed` : `\n✅ ALL PASS — ${executed} assertions executed`);
if (failed) process.exit(1);
