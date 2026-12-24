/**
 * Title — one run of text at one step of the label or body type styles, for components to nest (#2456).
 *
 * KB brief: `components/text.md` (its aliases carry `title`).
 *
 * The brief's Text is the primitive that puts a step of the type ramp in one place, because "a card's title, a banner's
 * message, a dialog's heading and a list's item copy" are one decision made four times. Title is that part for the row
 * that sets a glyph or a marker beside a text: the glyph stays in each host, and the text is this component, so a size or a
 * weight changes in one place (owner decisions Q-TR1 to Q-TR6, 2026-12-21, on #2456). `titleRow` (`title-row.ts`) builds
 * the row around it. No def nests it yet: Toast, List.Item and Banner follow, each in a PR of its own.
 *
 * SHAPE. `ramp` [body, label] × `size` [medium, x-small, small, large] × `weight` [regular, bold] × `surface` [default,
 * inverse] = 32, less the 4 of label × x-small, because no brand emits a 12px label style: 28 members. No state axis: the
 * brief's Text has no runtime states.
 *
 * THE WEIGHTS ARE INTENTS, OVER TWO CATEGORIES. `regular` and `bold` resolve per brand (#1602), each ref against its own
 * category: under a brand whose heaviest body cut is `emphasis`, bold body text takes that while bold label text keeps the
 * label's own heaviest. The roles bound below are the default brand's.
 *
 * NOTHING PADS THE TEXT. The first-line rule measures from the nested text's own line (`firstLine`, #5712), so the root
 * carries no padding, and holds one text layer.
 */
import { ComponentDef } from '../component-schema';
import { TILE_GLYPHS } from '../tile-glyphs';
import { INVERSE_BAND } from '../contrast-rules';

export const title: ComponentDef = {
  id: 'title',
  name: 'Title',
  aliases: ['component-title'],
  category: 'foundations',
  status: 'draft',
  tileGlyph: TILE_GLYPHS['field-label'],
  summary: 'One run of text in a label or body style, for a component to nest as its title.',
  description:
    'The title or lead text of a component: one run of text in a label or body style, at one of four sizes and two weights. It wraps. The component that holds it sets the space around it.',

  props: [
    { name: 'title', type: 'string | node', required: true, description: 'The text: a short title, or the one sentence a component leads with.' },
    { name: 'ramp', type: "enum: 'body' | 'label'", values: ['body', 'label'], default: 'body', required: false, description: 'The type styles the text uses: body for a sentence, label for a short title over other text.' },
    { name: 'size', type: "enum: 'x-small' | 'small' | 'medium' | 'large'", values: ['x-small', 'small', 'medium', 'large'], default: 'medium', required: false, description: 'The step within the ramp. x-small is for body only.' },
    { name: 'weight', type: "enum: 'regular' | 'bold'", values: ['regular', 'bold'], default: 'regular', required: false, description: 'How heavy the text reads. bold is the heaviest weight the brand ships for the ramp.' },
    { name: 'surface', type: "enum: 'default' | 'inverse'", values: ['default', 'inverse'], default: 'default', required: false, description: `The ground the text sits on: default for a normal page, inverse for ${INVERSE_BAND}. On a band filled with foreground.brand it can fall below 4.5:1, in light or dark.` },
  ],

  states: [],
  // Every axis leads with its code default (Q347); sizes lead with medium, then run small to large (Q1 B). Figma lists a
  // set's sizes in the order its members first show them, so `body`, the ramp with all four, leads (Q-TR13, held).
  variants: {
    ramp: ['body', 'label'],
    size: ['medium', 'x-small', 'small', 'large'],
    weight: ['regular', 'bold'],
    surface: ['default', 'inverse'],
  },
  axisKinds: { ramp: 'authoring', size: 'authoring', weight: 'authoring', surface: 'authoring' },
  weightIntent: { axis: 'weight', group: ['label', 'body'] },

  // One ink. The projector binds its `color.inverse.*` counterpart at `surface=inverse`, as it does for Button and Link.
  paintKeys: ['{slot}'],

  tokens: {
    'label': 'color.text.primary',
    'size.small.label.regular.text': 'type.label.sm.default',
    'size.medium.label.regular.text': 'type.label.md.default',
    'size.large.label.regular.text': 'type.label.lg.default',
    'size.small.label.bold.text': 'type.label.sm.emphasis',
    'size.medium.label.bold.text': 'type.label.md.emphasis',
    'size.large.label.bold.text': 'type.label.lg.emphasis',
    'size.x-small.body.regular.text': 'type.body.xs.default',
    'size.small.body.regular.text': 'type.body.sm.default',
    'size.medium.body.regular.text': 'type.body.md.default',
    'size.large.body.regular.text': 'type.body.lg.default',
    'size.x-small.body.bold.text': 'type.body.xs.strong',
    'size.small.body.bold.text': 'type.body.sm.strong',
    'size.medium.body.bold.text': 'type.body.md.strong',
    'size.large.body.bold.text': 'type.body.lg.strong',
  },

  anatomy: {
    root: 'container',
    parts: {
      container: {
        kind: 'box',
        role: 'target',
        // Fills its placement and is built 320 wide, as FieldLabel is: a host stretches the instance across its row.
        layout: { direction: 'row', align: 'start', justify: 'start', sizing: { x: 'fill', y: 'hug' } },
        placementWidth: 320,
        children: ['label'],
        note: 'The box around the text. It adds no padding.',
      },
      label: {
        kind: 'text',
        type: 'size.{size}.{ramp}.{weight}.text',
        wrap: true,
        note: 'The text. It fills the width it is given and wraps.',
      },
    },
    codeOnly: [
      { class: 'semantics', disposition: 'refused', description: 'the element — the host picks it (a heading at the level the page needs, a paragraph, a list item\'s own text) from the document\'s structure, never from the ramp, the size or the weight. A design file has no heading level.' },
      { class: 'localization', disposition: 'unsupported', description: 'text expansion — no fixed height and no line limit: the text wraps, and the box grows with it, at 200% text and under the reader\'s own text spacing. Letter spacing is not applied to Arabic and other joining scripts.' },
    ],
  },

  figmaProperties: {
    variantAxes: ['ramp', 'size', 'weight', 'surface'],
    excludeCoordinates: [{ ramp: ['label'], size: ['x-small'] }],
    // The panel name is the proposal's, DRAFT.
    texts: { title: { part: 'label', figmaName: 'title text', default: 'Title' } },
    booleans: {},
  },

  accessibility: {
    role: 'none of its own: the component that holds it renders the element',
    wcag: [
      '1.3.1 Info and Relationships (a title that heads a section is a real heading element, not large or bold text)',
      '1.4.3 Contrast (the text color clears 4.5:1 on both surfaces)',
      '1.4.4 Resize Text (targets: the text wraps and its box grows)',
      '1.4.12 Text Spacing (targets: no fixed height around the text)',
    ],
    focus: 'None. A title is not interactive.',
    aria: 'Where the title names its component, the component points at it with `aria-labelledby`.',
  },

  content: {
    labelPattern: 'Sentence case, short, with no period after a title. A full sentence, as in a message, keeps its period.',
  },
  contentModel: { title: { kind: 'text', overflow: 'wrap' } },

  docs: {
    usage: 'Use it for the title or lead text of a component you compose: beside a glyph or a marker, or over a body.',
    do: [
      'Use the label ramp for a short title and the body ramp for a sentence',
      'Set `surface=inverse` on a band filled with `inverse.background.primary`, so the text keeps its contrast',
      'Let the text wrap',
    ],
    dont: [
      'Pick a size or a weight to signal a heading level: the level comes from the page',
      'Add padding inside it to line it up with a glyph — the component that holds it sets the space around it',
    ],
    implementation: [
      'Render the element from the page\'s structure, whatever the size: `<h2>` to `<h6>` for a title that heads a section, or a `<p>`',
      'Align text with `text-align: start`, so it follows the reading direction',
    ],
    contentGuidelines: 'Write a title short enough to read at a glance. When the text is a full sentence, punctuate it as one.',
  },

  ai: {
    primaryPurpose: 'Set the title or lead text of a composed component in one shared text part.',
    whenToUse: 'As the title or lead text of a component you compose, when no component already draws that text.',
    avoidWhen: 'As the name of a form field (use FieldLabel), or for text a component already draws, such as the title of a Banner or the text of a List.Item. Not for paragraphs of body copy.',
    commonPartners: ['icon'],
    triggerKeywords: ['title', 'component title', 'row title', 'lead text'],
    generationPriority: 3,
  },

  composition: {
    composesWith: [],
    alternativeTo: [],
    replacesPatterns: ['a text layer styled by hand inside each component'],
  },

  motion: {
    enter: 'none',
    exit: 'none',
    reduceMotion: 'None of its own: the text moves only with the component that holds it.',
  },

  notes: {
    contested: [],
    unverified: [
      'No live file has been opened: the 28 members are read back through the offline host model only.',
    ],
    evolution: [
      'THE BRIEF\'S `as` IS NOT A PROP HERE. The brief separates the semantic element from the size and ships both. This def keeps the separation and leaves the element to the host (Banner\'s `headingLevel`), because the approved proposal names four axes and one text (owner decision Q-TR9 A, 2026-12-22).',
      'The brief\'s `tone` (a semantic ink), `align` and `visuallyHidden` are not built: the proposal gives Title one ink per surface. Nor are its two line-count props, because text always wraps (D3 on #1758).',
      'Its own page under Subcomponents and FieldLabel\'s queue drawing are owner decisions (Q-TR10 A, Q-TR11 A, 2026-12-22). Generation priority 3 holds until a host is registered: the scale\'s 6, a part a host nests, needs one.',
      'THE NAME AND THE AXES (#2456, owner decisions of 2026-12-21): Title; `surface` with default and inverse; text, size and weight exposed by a host that nests it. Banner and Toast do not expose it (Q-TR7 A, 2026-12-22), because the first-line pad is a number written at build and does not follow a size changed on a placed instance.',
      'The field is moving toward one text component whose element is a value of its own, and heading order toward lint rules (brief §13).',
    ],
  },
};
