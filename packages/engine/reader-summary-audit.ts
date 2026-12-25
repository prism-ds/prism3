/**
 * READER SUMMARIES (#2875, owner decision Q479.4 B) — the checking half of a change note's optional
 * `Reader summary:` block, which puts an author's one-line sentence where the release notes would say only
 * that a set "builds differently".
 *
 *   Reader summary:
 *   - `button`, `button-neutral`: Icons are 16, 18 and 20px at small, medium and large.
 *
 * Three gates read notes through this file: `lint-emission-version.ts` (NOTE SHAPE: the block parses, and an
 * added note names sets that exist), `lint-release-notes.ts` (READER SUMMARY: every folded line reached the
 * release) and `lint-component-surface.ts` (which prints, and never fails, when a moved set has no line).
 *
 * IT DOES NOT IMPORT `release-notes.ts`, AND MUST NOT (docs/34 shape 2). The generator's own parse is these
 * gates' subject: a gate reading the lines through it would agree with it when it drops one. So the format is
 * restated here. Pure, so `test.ts` drives it with literals.
 */
export type ReaderLine = { ids: string[]; text: string };

export const READER_MARKER = 'Reader summary:';
/** The longest sentence a line may carry. The plugin bundles every line, and a usage panel shows it in one block. */
export const READER_MAX = 160;

const ID = '`[a-z0-9_-]+`';
const LINE = new RegExp(`^- (${ID}(?:, ${ID})*): (\\S.*)$`);
/** A line meant as the marker and spelled another way, which would otherwise be read as prose and say nothing. */
const NEAR = /^[\s#*_-]*reader summar(?:y|ies)\b[\s:*_]*$/i;

export const readReaderSummary = (prose: string): { lines: ReaderLine[]; problems: string[] } => {
  const all = prose.replace(/\r\n/g, '\n').split('\n').map((l) => l.trimEnd());
  const lines: ReaderLine[] = [];
  const problems: string[] = [];
  const at = all.indexOf(READER_MARKER);
  all.forEach((l, i) => {
    if (i !== at && NEAR.test(l)) problems.push(l === READER_MARKER ? `a second \`${READER_MARKER}\` block; a note has one` : `\`${l.trim()}\` is not the marker; write \`${READER_MARKER}\` on a line of its own`);
  });
  if (at < 0) return { lines, problems };
  const seen = new Set<string>();
  const body = all.slice(at + 1).filter((l) => l !== '');
  if (!body.length) problems.push(`\`${READER_MARKER}\` has no lines under it`);
  for (const l of body) {
    if (NEAR.test(l)) continue; // named above
    const m = LINE.exec(l);
    if (!m) { problems.push(`\`${l.slice(0, 70)}\` is not a reader line; each is - \`set-id\`: One sentence. on one line, and the block ends the note`); continue; }
    const ids = m[1].split(', ').map((x) => x.slice(1, -1));
    const text = m[2];
    for (const id of ids) { if (seen.has(id)) problems.push(`\`${id}\` has two reader lines; give it one`); seen.add(id); }
    if (!/^[A-Z0-9]/.test(text) || !text.endsWith('.')) problems.push(`\`${text.slice(0, 50)}\` is not a sentence; start with a capital or a number and end with a period`);
    if (text.length > READER_MAX) problems.push(`the line for ${ids.join(', ')} is ${text.length} characters; ${READER_MAX} is the most`);
    if (/\bbuilds? differently\b/i.test(text)) problems.push(`the line for ${ids.join(', ')} says "builds differently", which is what it replaces; say what changed`);
    lines.push({ ids, text });
  }
  return { lines, problems };
};
