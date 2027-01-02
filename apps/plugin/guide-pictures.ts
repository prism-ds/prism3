/**
 * THE GUIDES' PICTURES (#5983): which moments of the panel the guides show, and the words each picture has in it.
 *
 * `test-start-here.ts` follows the first guide through the built plugin, and passes each of these moments on the way or
 * right after. On every run it looks for the words below in the panel at that moment, so a control that is renamed or gone
 * fails its picture by name, and the picture is taken again:
 *
 *   npx tsx apps/plugin/test-start-here.ts --shots=light
 *   npx tsx apps/plugin/test-start-here.ts --shots=dark
 *
 * The words are typed here by someone who looked at the picture (docs/34): reading them off the panel would agree with
 * whatever the panel says. LIMIT: something new on that screen doesn't fail; the picture is then older than the panel, and
 * still true.
 *
 * One frame the guides asked for isn't here: Figma's own page list after setup, which no script can draw.
 */
export type GuidePicture = {
  /** `docs/public/guides/img/<name>-light.png` and `-dark.png`. */
  name: string;
  /** The guides that show it. */
  guides: string[];
  /** The panel's window for it, and the part kept. */
  size: [number, number];
  clip?: { x: number; y: number; width: number; height: number };
  /** Words in the picture, each wholly inside the frame, in the panel's own letters. */
  shows: string[];
};

export const PICTURES: GuidePicture[] = [
  { name: 'start', guides: ['theme-a-brand'], size: [720, 800], clip: { x: 0, y: 0, width: 720, height: 748 }, shows: ['Start', 'Start from your brand color', 'Start from this color', 'Set up with an AI agent', 'Connect an agent', 'Other ways to start', 'Explore an example', 'Import a design.md', 'Upload…', 'Start blank', 'From this Figma file', 'This file has no frames to read yet.'] },
  { name: 'components', guides: ['build-components'], size: [1100, 620], clip: { x: 60, y: 0, width: 438, height: 562 }, shows: ['Components', 'Select all', 'Deselect all', 'Button', 'Button destructive', 'To add', 'Not in file', 'Button options'] },
  { name: 'start-here-queue', guides: ['start-here', 'update-a-file-safely'], size: [1100, 620], clip: { x: 556, y: 0, width: 544, height: 620 }, shows: ['Clean up', 'History', 'Set up file', 'Variables and styles', 'Button', '3 of 3', 'Set up and update'] },
  { name: 'history', guides: ['apply-a-theme'], size: [1100, 620], clip: { x: 556, y: 0, width: 544, height: 280 }, shows: ['Queue', 'Clean up', 'History', 'Today', 'Update file', 'Done'] },
  { name: 'export', guides: ['export-tokens'], size: [900, 620], clip: { x: 60, y: 56, width: 840, height: 380 }, shows: ['Export', 'For a developer', 'shadcn/ui theme', 'Tailwind theme', 'acme.tailwind.theme.css', 'Token files', 'acme.tokens.zip · 4 files', 'Options', 'Download'] },
  { name: 'style-guides', guides: ['style-guides'], size: [900, 620], clip: { x: 60, y: 56, width: 840, height: 386 }, shows: ['Docs', 'No docs in this file yet', 'Add recommended docs', 'Style guides', 'Options', 'None', 'All', 'Chosen'] },
  { name: 'agent-on', guides: ['agent-link'], size: [720, 620], clip: { x: 0, y: 0, width: 720, height: 470 }, shows: ['Agent on', 'History', 'Listening for agent commands (in this file, every 1 s). No command yet.'] },
];
