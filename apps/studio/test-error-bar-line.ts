/**
 * The error bar's join between an engine refusal and its frame (#2258), no browser, no engine.
 *
 *   npx tsx apps/studio/test-error-bar-line.ts
 *
 * The bar read "…or return to Auto. — you are seeing the last theme that resolved." for every refusal: a period, then
 * an em dash. The expected lines are typed below, never built with `refusalLine` (docs/34).
 */
import { lineOf, message } from './src/state/messages';

const refusalLine = (refusal: string): string => lineOf(message('change-refused', [refusal]));

let executed = 0, failed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) { console.log(`  ✓ ${label}`); return; }
  failed++;
  console.error(`  ✗ ${label}`);
};

const SAMPLE = 'The first breakpoint starts above 0px; set it to 0 or return to Auto.';
const line = refusalLine(SAMPLE);

console.log('\n1. No ". —" in the bar for a sampled refusal (#2258)');
ok(!line.includes('. —'), `no ". —" sequence: ${line}`);
ok(line === "That change didn't apply: The first breakpoint starts above 0px; set it to 0 or return to Auto — you are seeing the last theme that resolved.",
  'the line is the frame, the sentence without its final period, the dash, the frame');
ok(line.endsWith('— you are seeing the last theme that resolved.'), 'the frame is unchanged');

console.log('\n2. Only the final period goes');
ok(refusalLine('Rejected. Try again.').includes('Rejected. Try again —'), 'an inner period stays');
ok(refusalLine('Unreadable file').includes('Unreadable file —'), 'a sentence with no final period is left alone');
ok(!refusalLine('Too dark.  ').includes('. —'), 'trailing space after the period does not hide it');

console.log(`\n${executed - failed}/${executed} error-bar-line assertions passed.`);
if (failed) process.exit(1);
