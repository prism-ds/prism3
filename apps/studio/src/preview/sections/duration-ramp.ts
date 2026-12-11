/** The durations, read-only: what Tempo actually scales (UI redesign S9.1 lifted the legacy `renderDurationRamp` here;
 *  S9.2 drew it in the Depth & motion preview's Motion section, owner decisions D7 A and T9).
 *
 *  Three parts. **Durations**: the six semantic steps at the mode's tempo, each with a bar to scale, its token, and its
 *  reduced-motion value; then the stagger between items. **The spinner's turn** (`motion.duration.spin`, #1670) apart
 *  from the steps (T9): it is a loop period, the same at every tempo, and under reduced motion a slower turn rather
 *  than a shorter one, so it is never a row of the table. **The progress sweep** (`motion.duration.sweep`, #2670) on a
 *  line of the same shape beside it (#2790, owner decision A). **Building blocks**: every millisecond value the durations
 *  alias, the union across the brand's tempo and every mode's (tree.ts builds it that way, so an alias always lands on
 *  a real leaf).
 *
 *  Reads the GIVEN MODE's re-derived durations (`motionByMode[mode]`), never `motion.duration` alone: a mode can run its
 *  own tempo, and reading the brand's would print Light's numbers under a Dark preview (the #158 lesson).
 *
 *  Stamps its root with the shared-section marker (`data-sg-section="duration-ramp"`, `kit.ts`'s header).
 *  WHAT IT IS HANDED. The resolved motion axis, the mode in view and the blocks' copy. Nothing here reads the session. */
import { SPIN_ROLE, SWEEP_ROLE, LOOP_ROLES, type Theme } from '@prism3/engine';
import { el, hook, scrollBox, subHead, tokenPillBadged, tokenPillWrapping } from './kit';

export type DurationsCopy = {
  readonly title: string; readonly desc: string;
  readonly head: readonly [string, string, string];
  readonly eliminated: string;
  readonly stagger: string;
  readonly spinTitle: string; readonly spinNote: string; readonly perTurn: (ms: number) => string; readonly reducedTurn: (ms: number) => string;
  /** #2790 (owner decision A, 2026-12-04): the progress sweep's line, mirroring the spin's. */
  readonly sweepTitle: string; readonly sweepNote: string; readonly perSweep: (ms: number) => string;
  readonly blocksTitle: string; readonly blocksDesc: string;
};

export const durationRampSection = (mo: Theme['motion'], mode: string, copy: DurationsCopy): HTMLElement => {
  const byMode = mo.motionByMode?.[mode];
  const dur = byMode?.duration ?? mo.duration;
  const reduced = byMode?.durationReduced ?? mo.durationReduced;
  const stagger = byMode?.stagger ?? mo.stagger;
  const wrap = hook(el('div', 'dm-block'), 'section-duration-ramp');
  wrap.dataset.sgSection = 'duration-ramp';   // the shared-section marker (`kit.ts`'s header)
  wrap.dataset.tempo = byMode?.tempo ?? mo.tempo;
  wrap.append(subHead(copy.title), el('p', 'dm-desc', copy.desc));
  // Every loop period (the spin, and the progress sweep, #2670) stays out of the steps: none is a step of the ramp.
  const steps = Object.keys(dur).filter((n) => !LOOP_ROLES.includes(n));
  const longest = Math.max(1, ...steps.map((n) => dur[n]));
  const table = el('table', 'ctable mo-ramp');
  const head = el('tr');
  for (const x of copy.head) head.append(el('th', undefined, x));
  table.append(head);
  for (const name of steps) {
    const ms = dur[name], rms = reduced[name];
    const tr = hook(el('tr'), 'duration-row');
    tr.dataset.step = name;
    const nameCell = el('td'); nameCell.append(el('span', 'mo-ramp-name', name), tokenPillBadged(`motion.duration.${name}`));
    const msCell = el('td', 'mo-ramp-dur');
    const bar = el('span', 'mo-bar');
    bar.style.width = `${Math.round((ms / longest) * 100)}%`;
    msCell.append(el('span', 'mo-ramp-ms mono', `${ms}ms`), bar);
    const redCell = el('td'); redCell.append(el('span', 'mo-ramp-ms mono', `${rms}ms`));
    // 0ms is the eliminated case, not a fast one: say so rather than leaving a bare 0.
    if (rms === 0) redCell.append(el('span', 'mo-ramp-note', copy.eliminated));
    redCell.append(tokenPillBadged(`motion.duration-reduced.${name}`));
    tr.append(nameCell, msCell, redCell);
    table.append(tr);
  }
  // #4186: in the named scroll box the Type and Shape tables use, so at 380 it scrolls inside its card, and at 1280 it no
  // longer runs past it.
  const box = scrollBox(copy.title);
  box.append(table);
  wrap.append(box);
  const foot = hook(el('div', 'mo-ramp-foot'), 'duration-stagger');
  foot.append(el('span', 'mo-ramp-name', 'stagger'), tokenPillBadged('motion.stagger'), el('span', 'mono', `${stagger}ms`), el('span', 'mo-ramp-note', copy.stagger));
  wrap.append(foot);
  // T9: the spinner's turn, apart, as a loop; and the progress sweep's line beside it, the same shape (#2790).
  const loopLine = (role: string, hookName: string, glyph: string, title: string, per: (ms: number) => string, note: string): void => {
    if (dur[role] === undefined) return;
    const box = hook(el('div', 'mo-spin'), hookName);
    const loop = el('span', glyph);
    loop.setAttribute('aria-hidden', 'true');
    const txt = el('div', 'mo-spin-txt');
    const line = el('div', 'mo-ramp-foot');
    line.append(el('span', 'mo-ramp-name', title), tokenPillBadged(`motion.duration.${role}`), el('span', 'mono', per(dur[role])),
      el('span', 'mono', copy.reducedTurn(reduced[role])), tokenPillBadged(`motion.duration-reduced.${role}`));
    txt.append(line, el('p', 'dm-desc', note));
    box.append(loop, txt);
    wrap.append(box);
  };
  loopLine(SPIN_ROLE, 'duration-spin', 'mo-spin-loop', copy.spinTitle, copy.perTurn, copy.spinNote);
  loopLine(SWEEP_ROLE, 'duration-sweep', 'mo-sweep-loop', copy.sweepTitle, copy.perSweep, copy.sweepNote);
  const msValues = new Set<number>();
  const collect = (m: { duration?: Record<string, number>; durationReduced?: Record<string, number>; stagger?: number } | undefined): void => {
    if (!m) return;
    for (const v of Object.values(m.duration ?? {})) msValues.add(v);
    for (const v of Object.values(m.durationReduced ?? {})) msValues.add(v);
    if (m.stagger !== undefined) msValues.add(m.stagger);
  };
  collect(mo);
  for (const mm of Object.values(mo.motionByMode ?? {})) collect(mm);
  const blocks = hook(el('div', 'dm-sub'), 'duration-building-blocks');
  blocks.append(subHead(copy.blocksTitle), el('p', 'dm-desc', copy.blocksDesc));
  const prims = el('div', 'mo-ms-strip');
  for (const v of [...msValues].sort((a, b) => a - b)) {
    const chip = el('div', 'mo-ms-chip');
    chip.append(el('span', 'mo-ms-val mono', `${v}ms`), tokenPillWrapping(`motion.duration-ms.${v}`));
    prims.append(chip);
  }
  blocks.append(prims);
  wrap.append(blocks);
  return wrap;
};
