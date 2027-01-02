/**
 * Motion's words for a person who only wants to adjust the presets (#5484). DRAFT, every one, until the owner has read them on
 * the page; the table to approve is in the last PR of the arc.
 */
import { MODE_NOTE } from '../state/mode-label';

/** What each preset moves. Its own name stays its title. */
export const PRESET_SAYS: Readonly<Record<string, string>> = {
  press: 'A control pressed down', state: 'Hover and other small changes', move: 'A thumb, underline or pill changing place',
  crossfade: 'One thing replaced by another', expand: 'A panel opening in place',
  pop: 'Menus, popovers and tooltips', fade: 'Toasts, and content fading in', surface: 'Dialogs, sheets and panels',
  reveal: 'Content arriving on view', settle: 'A moved thing coming to rest', draw: 'A line drawn on and off', step: 'A carousel advancing one item',
};

/** The wall's groups, by what a person does, and the presets in each (Q-MO1 A). `step`, `reveal`, `settle` and `draw` are the
 *  four no component uses (Q-MO6 A), which the wall holds back until one does. */
export const PRESET_GROUPS: readonly { readonly title: string; readonly presets: readonly string[] }[] = [
  { title: 'Touch', presets: ['press', 'state', 'move'] },
  { title: 'Change in place', presets: ['crossfade', 'expand', 'step'] },
  { title: 'Arrive and leave', presets: ['pop', 'fade', 'surface', 'reveal', 'settle', 'draw'] },
];

export const WALL_COPY = {
  label: 'Presets',
  unused: 'No component uses these yet',
  more: (n: number): string => `${n} more that no component uses yet`,
  fewer: 'Show fewer',
  custom: 'Custom',
  /** The chosen tile's stepper. */
  duration: 'Duration', arriving: 'Arriving', leaving: 'Leaving',
  shorter: (what: string): string => `${what}, shorter`,
  longer: (what: string): string => `${what}, longer`,
  now: (what: string, value: string): string => `${what}: ${value}`,
  settles: (spring: string): string => `${spring} spring, its own time`,
  follows: 'Leaving follows arriving: one step shorter.',
} as const;

/** On phones (Q-MH7 A, #1756), in each preset's row under All details, and in the chosen tile. DRAFT. */
export const PHONE_COPY = {
  label: 'On phones',
  says: 'Below 768px wide. Until set, it plays as it does everywhere. Figma keeps the preset\u2019s own timing at every width.',
  exit: 'Exit',
  set: 'Custom',
  title: (preset: string, exit: boolean, slot: string): string => `${preset}${exit ? ' exit' : ''} on phones, ${slot}`,
  hint: { duration: 'A step of the duration scale.', easing: 'An easing role or a curve.' },
  reset: (preset: string): string => `Reset ${preset} on phones`,
  now: (arriving: string, leaving: string | null): string => `On phones: ${arriving}${leaving ? ` arriving, ${leaving} leaving` : ''}.`,
} as const;

/** Speed and Feel, the two controls a person meets first. Speed is the engine's tempo, by the name a person looks for. */
export const DIALS_COPY = {
  speed: 'Speed',
  feel: 'Feel',
  feelTip: 'The curve each kind of motion follows, as one choice. Lively also lets a thumb, underline or pill spring into place.',
  feels: { calm: 'Calm', balanced: 'Balanced', lively: 'Lively', custom: 'Custom' } as Record<string, string>,
  mix: 'This brand has its own mix of curves. Picking a feel keeps it under Custom.',
  brandWide: MODE_NOTE.same('Feel', false),
  own: (n: number): string => `This brand sets ${n} motion ${n === 1 ? 'value' : 'values'} of its own. Speed and Feel leave ${n === 1 ? 'it' : 'them'} as ${n === 1 ? 'it is' : 'they are'}.`,
} as const;

/** All details (#5484, Q-MO7 A): everything the first view leaves out, one press away. */
export const DETAILS_COPY = {
  open: 'All details',
  openAt: (preset: string): string => `All details, ${preset}`,
  back: 'Motion',
  backLabel: 'Back to Motion',
  curves: { title: 'Curves', desc: 'The curve each kind of motion follows, and the brand\u2019s own curves.' },
  tracks: { title: 'Tracks', desc: 'What each part of a component plays on, one component at a time.' },
  reference: { title: 'Reference', desc: 'Every curve, duration and spring these settings draw on.' },
} as const;

/** Track settings. The question and its answers are wireframe B's (#4571 PR 5). */
export const TRACK_COPY = {
  pattern: 'Component',
  preset: 'Preset', distance: 'Distance', scale: 'Start scale', reduced: 'Reduced',
  // DRAFT (#1756): when a track starts.
  after: 'Starts', atOnce: 'At once', afterPreset: (ms: number): string => `After the preset's delay · ${ms}ms`, afterStagger: 'After a stagger', afterStep: (step: string): string => `After the ${step} duration`,
  dflt: (v: string): string => `${v} (default)`,
  self: 'its own size',
  // The track by its timeline label (`toast · transform`), an exit half as the preset rows title it (`fade exit`).
  ask: (track: string, preset: string): string => `Change ${track} only, or ${preset} everywhere it plays?`,
  only: (track: string): string => `${track} only`,
  everywhere: (preset: string, n: number): string => `${preset} everywhere · ${n} ${n === 1 ? 'pattern' : 'patterns'}`,
  cancel: 'Cancel',
  reset: 'Reset',
  brandWide: MODE_NOTE.same('Tracks'),
} as const;
