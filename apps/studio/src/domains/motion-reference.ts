/**
 * Motion's reference tables (#5484, Q-MO7 A): the brand's curves with the roles that use each, the durations with the loops and
 * the millisecond building blocks, and the springs, at the end of All details. Read-only, in the previewed mode.
 *
 * LEGACY MARKUP IN A LIGHT-PINNED HOST, ON THE BRAND'S PAGE, as the previews draw it: the tables are the Style guide's own
 * sections, lent to this pane the way Inspect's lists were.
 */
import { theme } from '../state/store';
import { motionContext } from '../preview/motion-context';
import { durationRampSection, motionCurvesSection, springsSection, type DurationsCopy } from '../preview/sections/index';
import { SG_SURFACES, ground } from '../preview/sections/kit';
import { h, hook } from '../shell/dom';

/** APPROVED (owner, 2026-10-04) unless marked DRAFT. */
const COPY = {
  curves: { title: 'Curves', desc: 'The six curves are fixed. Each role picks one.' },   // title DRAFT (concept v6's)
  durations: {
    title: 'Durations',
    desc: 'Each duration at this tempo, and its reduced-motion value.',
    head: ['Step', 'Duration', 'Reduced motion'],                     // DRAFT
    eliminated: 'none',                                               // DRAFT
    stagger: 'Between items that animate one after another.',         // DRAFT
    spinTitle: 'spin',                                                // the token's own name
    spinNote: 'A loop, not a step: the same at every tempo.',
    perTurn: (ms: number) => `${ms}ms per turn`,                       // DRAFT
    // #4693: approved by the owner (2026-12-05, decision A) as written.
    reducedTurn: (ms: number) => `reduced ${ms}ms`,
    // #2790: approved by the owner (2026-12-04, decision A) as written.
    sweepTitle: 'Progress sweep',
    sweepNote: 'The same at every tempo. Under reduced motion it sweeps slower, never stops.',
    perSweep: (ms: number) => `${ms}ms per sweep`,
    blocksTitle: 'Building blocks',
    blocksDesc: 'Every millisecond value the durations use.',
  } satisfies DurationsCopy,
  springs: { title: 'Springs', desc: 'For platforms that animate with springs. Read-only.' },
};

/** The tables, drawn for the mode in view. */
export const motionReference = (): HTMLElement => {
  const { c, cur } = motionContext();
  const mo = theme.motion;
  const card = hook(h('div', 'p3-legacy-card p3-mo-ref'), 'motion-reference');
  card.dataset.theme = 'light';
  const sec = h('div');
  sec.append(motionCurvesSection(mo, cur, COPY.curves), durationRampSection(mo, cur, COPY.durations), springsSection(mo.spring, COPY.springs));
  // Under a settings section (h2) the tables' titles are the next level, not the preview's fourth.
  for (const t of sec.querySelectorAll('h4')) { const n = h('h3', t.className, t.textContent ?? ''); t.replaceWith(n); }
  card.append(ground(c, sec, SG_SURFACES[0]));
  return card;
};
