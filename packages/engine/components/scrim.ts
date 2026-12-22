/**
 * Scrim — the MODAL BACKDROP, the dim layer between the page and a dialog or sheet above it (#5436). One box bound
 * to `color.scrim.default`, filling its frame. The owner's decision on #5436 settles the shape (one box, no axes, no
 * states, no border, no radius, no new token) and, on the wireframe (comment 7777647450): it replaces the plugin's
 * private `_scrim-backdrop` (Dialog's examples draw Scrim), its standalone size is Veil's 720px square, its tile is
 * Veil's drawing, its page is its own beside Veil, and its category and tier are Veil's (`overlay`, 3).
 *
 * No KB brief: the catalogue has no scrim brief, and nothing below cites one. Category `overlay`, the owner's
 * choice on the wireframe (decision 5, comment 7777647450), as Veil's is (#4045 A).
 *
 * ── SCRIM IS MODALITY, VEIL IS MEDIA ────────────────────────────────────────────────────────────
 *
 * `veil` is the wash a designer chooses per image so text on a photo stays legible: two polarities, three
 * intensities, appearance-invariant. A scrim is none of that. It is the one backdrop behind every modal layer, and
 * `color.scrim.default` is MODE-VARYING (darker in dark mode, where a 40% black barely separates a dark dialog from a
 * dark page), so it carries no axis a designer picks: the brand's mode picks it. The token tier draws the same line
 * (the `veil.*` roles' `$description` names `scrim.default` as the mode-varying backdrop).
 *
 * ── THE SHAPE: VEIL'S NOMINAL SQUARE ────────────────────────────────────────────────────────────
 *
 * In use a scrim fills the viewport behind a modal, a layout fact a standalone Figma component cannot hold: a
 * fill-sized root acquires no extent (`lint-standalone-floor.ts`). So the root binds Veil's nominal square,
 * `container.narrow` (720px), one key on both axes (owner decision 2 on the wireframe), and a designer resizes it. On
 * the Dialog page the plugin places one Scrim instance behind each centered, bottom and end example, resized to the
 * reach `canvas-furniture.ts` gives it.
 */
import { ComponentDef } from '../component-schema';
import { TILE_GLYPHS } from '../tile-glyphs';

export const scrim: ComponentDef = {
  id: 'scrim',
  name: 'Scrim',
  aliases: ['backdrop', 'modal-backdrop', 'overlay-backdrop', 'dim-layer'],
  // `overlay` and tier 3, as Veil's are (owner decision 5 on the wireframe, #5436).
  category: 'overlay',
  status: 'draft',
  // Veil's drawing, reused (owner decision 3 on the wireframe, #5436). `lint-tile-glyphs.ts` holds it as a reading.
  tileGlyph: TILE_GLYPHS['veil'],
  summary: 'The dim backdrop behind a dialog or sheet, filling the screen beneath it.',
  description:
    'The backdrop behind a modal layer: a dialog, a bottom sheet or a side panel. It fills the screen beneath the layer, dims the page and marks it as out of reach until the layer closes. Its color follows the mode, darker in dark mode, so there is nothing to choose. Not the wash over a photograph, which is a veil.',

  props: [],

  // `[]` — the scrim takes no hover, press or focus of its own. A click on it may dismiss the dialog, but that is the
  // dialog's behavior, carried in the dialog's contract.
  states: [],

  // No axes (the owner's decision on #5436): one member. Its color follows the mode, not a designer's choice.
  variants: {},
  axisKinds: {},

  // One slot-free template: the box's `fill` is a primary paint slot, so `{slot}` answers it.
  paintKeys: ['{slot}'],

  tokens: {
    // THE BACKDROP. Already shipped and already what Dialog's contract names for `::backdrop`, so no new token name and
    // CONTRACT_VERSION does not move. Mode-varying: the brand's mode resolves it.
    'fill': 'color.scrim.default',
    // THE NOMINAL STANDALONE EXTENT, Veil's (#1280's idiom; owner decision 2 on the wireframe). Present only so the
    // standalone build is a backdrop-shaped square rather than Figma's 100×100 default frame.
    'nominal-side': 'container.narrow',
  },

  anatomy: {
    root: 'surface',
    parts: {
      surface: {
        kind: 'box',
        // `target` because the schema requires exactly one and a one-part anatomy has one candidate, as Veil's wash
        // does. The scrim's click is the dialog's dismissal, handled by the dialog.
        role: 'target',
        paintSlots: ['fill'],
        size: 'nominal-side',
        note: 'The backdrop itself: one box, one fill, no children, no border and no radius. It fills the screen in use, so its standalone size is nominal and a designer resizes it.',
      },
    },
    codeOnly: [
      // MUST LEAD with the term — `figmaPropertyErrors` matches an admission by its first word.
      {
        class: 'responsive-layout',
        disposition: 'lowered',
        description:
          'full-screen — a scrim covers the viewport behind its modal layer, which is a LAYOUT fact a standalone Figma component cannot hold: a fill-sized root acquires no extent. So the component binds a nominal square side (`container.narrow`, 720px) and a designer resizes it. In code it is the `::backdrop` of a modal `<dialog>`, or a fixed element at `inset: 0` behind the layer, painted `var(--color-scrim-default)`.',
      },
      {
        class: 'live-geometry',
        disposition: 'lowered',
        description:
          'dismissal — a click on the backdrop closes a dialog, and never an alertdialog. That is the dialog\'s behavior, not the scrim\'s: the scrim has no states and takes no focus, and the dialog owns the click.',
      },
    ],
  },

  figmaProperties: {
    // No axes: ONE STANDALONE COMPONENT named `scrim`, with no component set (owner decision Q5436.6 A). Its sets'
    // siblings are named by id too (`veil`). No `stateAxis`, no `slotAxes`, no `swaps`, no `texts`.
    emitAsComponents: true,
    variantAxes: [],
    // Considered, and none survive — a backdrop has one fill and no togglable node.
    booleans: {},
  },

  accessibility: {
    role: 'none — a presentational layer. The scrim conveys no information of its own; the modal layer above it carries the accessible content and the modal semantics.',
    wcag: [
      '1.4.11 Non-text Contrast — the scrim separates the modal layer from the page, but the layer\'s own edge and controls carry their contrast',
      '2.4.3 Focus Order — focus moves into the modal layer and stays there; the page beneath the scrim is inert',
    ],
    focus: 'None — the scrim is not focusable. Focus moves into the modal layer above it, and the page beneath is inert until the layer closes.',
    aria: 'Mark the scrim aria-hidden, or use the native ::backdrop of a modal dialog, which needs no markup. The modal semantics belong to the dialog (aria-modal, or showModal()), not to the scrim.',
  },

  content: {
    labelPattern: 'A scrim carries no text.',
  },

  docs: {
    usage: 'Place a scrim behind a modal layer, a dialog, a bottom sheet or a side panel, so the page beneath is dimmed and out of reach until the layer closes. It fills the screen beneath the layer. Its color follows the mode, so a dark-mode scrim is darker. In code, a modal dialog\'s native backdrop is the scrim. Use a veil, not a scrim, for a wash over a photograph.',
    do: [
      'Fill the whole screen beneath the modal layer',
      'Use one scrim behind the topmost modal layer',
    ],
    implementation: [
      'Use the native ::backdrop of a modal dialog, or mark a scrim element aria-hidden',
      'Make the page beneath inert while the scrim is shown',
    ],
    dont: [
      'Use a scrim as a wash over a photograph — that is a veil',
      'Put content inside the scrim — the modal layer sits above it',
      'Stack a second scrim behind a nested layer',
    ],
    contentGuidelines: 'The scrim holds no copy.',
  },

  ai: {
    primaryPurpose: 'Dim the page behind a modal layer, a dialog, bottom sheet or side panel, so the layer reads as above it.',
    whenToUse: 'A dialog, bottom sheet or side panel opens over the page and the page beneath must read as out of reach until it closes.',
    avoidWhen: 'The overlay is a wash over a photograph so text on it stays legible (use a veil), or the floating layer is not modal, such as a popover, menu or tooltip, which sits over the page with no backdrop.',
    // What sits on a scrim. None is nested, so all are partners (#1700).
    commonPartners: ['dialog'],
    triggerKeywords: ['scrim', 'backdrop', 'modal backdrop', 'dim the page', 'overlay backdrop', 'behind the dialog', 'modal overlay'],
    generationPriority: 3,
  },

  composition: {
    // Nests nothing (#1700): the scrim is one box, and the modal layer is a sibling above it.
    composesWith: [],
    alternativeTo: [],
    replacesPatterns: [
      'a hand-tuned semi-transparent black rectangle behind a modal',
    ],
    supersededBy: [],
  },

  notes: {
    contested: [
      'NO AXES, AND THE FIRST DEF WITHOUT ONE (#5436). Every other def projects at least one variant axis. The owner\'s decision settles the shape as one box with no axes and no states: the scrim\'s only paint is mode-varying, so the mode picks it, and a designer has nothing to choose. The set is one member.',
    ],
    unverified: [
      'THE NOMINAL SIZE IS A PLACEHOLDER, NOT A MEASUREMENT (Veil\'s idiom, owner decision 2 on the wireframe). 720px makes the standalone build read as a backdrop; in use the scrim fills the screen, which no standalone Figma component can express.',
    ],
    evolution: [
      // Moved from `contested` (#4390): decided, so it is evolution.
      'IT REPLACES THE PLUGIN\'S PRIVATE `_scrim-backdrop` (owner decision 1 on the wireframe, #5436). The 320×320 furniture template Set up file built is retired: Dialog\'s examples draw Scrim instances, found by name like any other component in the file. A file built before this keeps its `_scrim-backdrop` until a designer deletes it; Dialog\'s next build draws Scrim behind its examples and clears the old instances, because both are tagged as Dialog\'s furniture.',
    ],
  },
};
