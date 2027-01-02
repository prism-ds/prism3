/**
 * What Theme › Motion's stage shows (#5484, Q-MO1 A): the preset and, where the viewer or an edit chose one, the pattern.
 * View state for the session, never written to the brand. It lives here because both panes read it: a tile
 * chooses one (`choosePreset`), and an edit on the levers says which preset it touched (`followPreset`) before it rebuilds,
 * so the preview's next repaint draws that one.
 *
 * `phone` is the stage's Phone switch (#1756): both panes read it, since an edit for phones turns it on and any other preset
 * edit turns it off, so what was edited is what plays.
 *
 * It opens on `surface`, a dialog arriving over a page, the preset whose motion is the easiest to see.
 */
import type { MotionPattern } from '@prism3/engine';
import type { PresetHalf } from './motion-input';

/** The component each preset is shown on first, as the approved page draws it (#5484, Q-MO1 A). Without it the first
 *  pattern in the engine's order would show `fade` on a dialog, where it moves only the content. */
const HOME: Readonly<Record<string, string>> = {
  state: 'hover', fade: 'toast', crossfade: 'tabs', move: 'switch', surface: 'dialog', expand: 'accordion', pop: 'popover', press: 'pressed',
};

/** A `pattern` of null plays the preset at its home. */
export const motionView: { preset: string; pattern: string | null; phone: boolean } = { preset: 'surface', pattern: null, phone: false };

type Told = (play: boolean) => void;
const told = new Set<Told>();
/** Hear of a preset or a pattern chosen on either pane, and whether the choice asks to see it play. Returns the release. */
export const onView = (fn: Told): (() => void) => { told.add(fn); return () => { told.delete(fn); }; };
const tell = (play: boolean): void => { for (const fn of [...told]) fn(play); };
/** Choose a preset on the wall: both panes show it, at its home. */
export const choosePreset = (preset: string): void => {
  motionView.preset = preset;
  motionView.pattern = null;
  tell(true);
};

const plays = (path: string) => (p: MotionPattern): boolean => p.tracks.some((t) => t.preset === path);
/** The pattern a preset half (`fade`, `fade.exit`) is shown on first, or null where no pattern plays it. */
export const homePattern = (patterns: readonly MotionPattern[], path: string): string | null => {
  const users = patterns.filter(plays(path));
  const home = HOME[path.replace(/\.exit$/, '')];
  return (users.find((p) => p.name.split('/')[0] === home) ?? users[0])?.name ?? null;
};

/** Show `preset` on a pattern that plays the half just edited. A pattern already on the stage that plays it stays, so a
 *  second edit doesn't move the viewer to another component. */
export const followPreset = (patterns: readonly MotionPattern[], preset: string, half: PresetHalf = 'own'): void => {
  const path = half === 'exit' ? `${preset}.exit` : preset;
  const now = patterns.find((p) => p.name === motionView.pattern);
  if (motionView.preset === preset && now && plays(path)(now)) return;
  motionView.preset = preset;
  motionView.pattern = homePattern(patterns, path);
};

/** Choose a pattern, and with it a preset it plays: the one in view where it does, else its first track's. */
export const choosePattern = (patterns: readonly MotionPattern[], name: string, play = true): void => {
  const p = patterns.find((x) => x.name === name);
  if (!p) return;
  if (!plays(motionView.preset)(p) && !plays(`${motionView.preset}.exit`)(p)) motionView.preset = p.tracks[0]!.preset.replace(/\.exit$/, '');
  motionView.pattern = name;
  tell(play);
};
