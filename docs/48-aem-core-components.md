# 48 — AEM Core Components: a Prism3 skin, or Prism3 recipes

> **Status: options paper for the owner, 2026-12-02. Nothing decided, nothing built.** The owner is weighing
> whether Prism3 should build its own versions of Adobe's AEM Core Components. This doc lists the
> components, maps each onto the Prism3 catalog, sets out the two readings of "build versions of them" as
> options, and ends with a recommendation and the questions only the owner can answer.
>
> Every fact about AEM comes from Adobe's public documentation and Adobe's public component library, read
> on 2026-12-02 (sources at the end). Markup is recorded as structure, root class and ARIA only; none is
> copied. Every fact about Prism3 comes from `packages/engine/components/` at `origin/main` `2e5e76e`, this PR's base.

---

## 1. The question, and what it is not

**The question:** should an AEM project be able to use Prism3 through the Core Components, and if so, in
which of two shapes?

- **(a) A skin.** Prism3 tokens and styles laid over the Core Components' own HTML, with author-selectable
  variants through AEM's Style System. No new markup; the Core Components stay Adobe's.
- **(b) Recipes.** Prism3 blocks (the recipe tier #693 decided on 2026-11-25: slots, axes and the Prism3
  components that fill them) defined so they map onto Core Component content models and onto Universal
  Editor block definitions.

**It is not** a question about Edge Delivery's block collection (`37` §8 covers that), about AEM's Commerce
(CIF) or Adaptive Forms Core Components (separate sets, out of scope here), or about rebuilding AEM itself.

## 2. Five facts that frame both options

1. **Adobe steers new projects away from the Core Components.** The Core Components introduction, updated
   1 December 2026, still opens: *"You can continue using the methods described in this document for
   existing projects. However for new projects, Adobe recommends leveraging Edge Delivery Services."* `27`
   Idea 2 recorded the same sentence on 2026-08-12; it has not moved.
2. **The Style System belongs to the Page Editor.** Adobe's Style System page: *"The Style System only
   applies to pages created with the Page Editor. Styling Pages created with the Universal Editor and served
   with Edge Delivery Services can be done entirely through your GitHub project."*
3. **The Universal Editor is set to replace the Page Editor.** Adobe's Universal Editor introduction: it
   *"intends to eventually supersede the Page Editor"*, and names Edge Delivery Services *"the preferred
   approach"*.
4. **Core Components can be edited in the Universal Editor, at a cost.** Adobe's developer overview
   instruments the Core Teaser as its worked example: the components live under `/libs`, *"which is
   immutable"*, so each one is overlaid under `/apps` and its HTL gains `data-aue-*` attributes.
5. **Even Adobe's own commerce storefront moved off the Universal Editor.** The Commerce storefront's
   Universal Editor page is marked deprecated: *"For new storefronts, use Experience Workspace instead."*
   It still points AEM Sites projects to the Universal Editor blocks guide. Read this as evidence of how
   fast the authoring surface moves, not as a statement about AEM Sites.

**Prism3's own position** (`19` §3, `27` Idea 2): it serves **new** engagements, and its ranked output
projections are token and CSS layer (1, shipped) → class-based skin over platform markup (2) → AEM
Universal Editor block definitions (3) → Drupal SDC (4) → React (5) → web components (6). Option (a) is
rank 2 applied to AEM. Option (b) is rank 3.

## 3. The Core Components, and where each lands in Prism3

The introduction calls them *"30 robust WCM components"* and lists 31 entries in four groups, one of them
deprecated. Release 2.34.0 is current; AEM as a Cloud Service always runs the latest. All implement the
Style System, and Adobe states their markup *"follows BEM CSS conventions"*: a `cmp-<name>` root,
`cmp-<name>__<element>` parts and `cmp-<name>__<element>--<modifier>` states. Each component renders inside
a wrapper `div` named for the component, and **Style System classes land on that wrapper**, not on the
`cmp-` root.

**How to read the Markup column.** Structure and ARIA as rendered on Adobe's public component library
(`aemcomponents.dev`) on 2026-12-02, after its scripts ran where that matters. The library may not run the
latest version of every component; a project should re-read the version it installs. "Version" is the
current version Adobe's page for that component states.

**How to read the Prism3 column.** A component from `packages/engine/components/` that fills the same role,
or a recipe (the #693 block tier, not built), or none. A close fit means the parts and states line up; it
does not mean the markup is Prism3's.

### 3.1 Template components

| Component | Version | Purpose | Markup | Prism3 |
|---|---|---|---|---|
| Page | v3 | Page structure, templates, client libraries | The document itself; no `cmp-` root | None. The page shell owns landmarks (`37` §8) |
| Navigation | v2 | A tree of site pages, localized automatically | `nav.cmp-navigation` with `role="navigation"` and no label → nested `ul.cmp-navigation__group` → `li.cmp-navigation__item--level-N` → `a.cmp-navigation__item-link`; the current page has `aria-current="page"`. Depth is a modifier per level | Partial: `PageNav` covers one level of sibling pages. A navigation recipe (`37` §7.1) covers the rest; not built |
| Language Navigation | v2 | The same page in other languages and regions | `nav.cmp-languagenavigation` with `role="navigation"`, no label; items carry `--langcode-*` and `--countrycode-*` modifiers; links carry `hreflang`, `lang` and `rel="alternate"` | None. The footer's region selector cell (`37` §13.3) |
| Breadcrumb | v3 | The current page's position in the hierarchy | `nav.cmp-breadcrumb` with `aria-label="Breadcrumb"` → `ol.cmp-breadcrumb__list` → `li.cmp-breadcrumb__item`; the last is `--active` with `aria-current="page"`. schema.org `BreadcrumbList` | **Close fit:** `Breadcrumbs`, `BreadcrumbItem` |
| Quick Search | v3 | Search with results in place, loaded as the visitor scrolls | `section.cmp-search` with `role="search"`; the input is a combobox (`aria-autocomplete`, `aria-expanded`, `aria-owns`); a polite status region announces result counts | Partial: `SearchField` is the field. No results list |
| Content AI Search | v2 | Search with an optional AI-written summary of the results | `cmp-contentaisearch`: a form, a summary panel with a toggle, results as cards or rows | None |
| Table of Contents | v1 | A contents list built from the page's headings, on the server | `div.cmp-toc__content` → nested `ul` of in-page links | None |

### 3.2 Page authoring components

| Component | Version | Purpose | Markup | Prism3 |
|---|---|---|---|---|
| Title | v3 | A section heading; levels limited by policy | `div.cmp-title` → `h1`–`h6.cmp-title__text`, optionally wrapping `a.cmp-title__link` | None as a component: the type scale tokens. Skin only |
| Text | v2 | Rich text from the editor | `div.cmp-text` → the editor's HTML | None as a component: type tokens, and `Link` for inline links. Skin only |
| Image | v3 | Adaptive, lazy-loaded image with optional link and caption | `div.cmp-image` → optional `a.cmp-image__link` → `img.cmp-image__image`; schema.org `ImageObject` | **Close fit:** `Image`. Prism3 adds a locked ratio and loading, loaded and error states |
| Button | v2 | A link or a button with an optional icon | `a.cmp-button` when it has a link, else `button.cmp-button` → `span.cmp-button__icon` and `span.cmp-button__text` | **Close fit:** `Button` and `Link`. One Core component serves both; Prism3 keeps them apart |
| Teaser | v2 | Image, pretitle, title, description and calls to action, linking to further content | `div.cmp-teaser` → optional `a.cmp-teaser__link` around the whole → `div.cmp-teaser__content` (`__pretitle`, `__title` as a heading, `__description`, `__action-container` → `a.cmp-teaser__action-link`) and `div.cmp-teaser__image` | None. Teaser is block-shaped: a card, a CTA or a hero by arrangement. A recipe candidate (§5) |
| Download | v2 | A file with its title, description and properties | `div.cmp-download` → `h3.cmp-download__title` → link; `dl.cmp-download__properties` (file name, size, format) | None. `Link` and `List` would compose one |
| List | v4 | A list of child pages, tagged pages, search results or fixed items | `ul.cmp-list` → `li.cmp-list__item` → `a.cmp-list__item-link` → `__item-title`, `__item-date`, `__item-description` | Partial: `List` and `List.Item` for short UI items. A page list with dates and descriptions is a recipe |
| Experience Fragment | v2 | A reusable fragment, such as a shared header or footer | `div.cmp-experiencefragment` wrapping the fragment's own components | None. The page-slot model (`37` §8) |
| Content Fragment | v1 | One structured content fragment | `div.cmp-contentfragment` → title, then `dl` of element titles and values | None |
| Content Fragment List | v2 | Content fragments of one model, as a list | `cmp-contentfragmentlist` → content fragments | None |
| Embed | v2 | A URL, an embeddable (such as YouTube) or HTML | `div.cmp-embed` → the embedded markup or `iframe` | None |
| Social Media Sharing | v1, deprecated | Sharing links | — | Out of scope: deprecated |
| Separator | v1 | A horizontal rule between content | `div.cmp-separator` → `hr.cmp-separator__horizontal-rule` | **Close fit:** `Divider` (horizontal) |
| Progress Bar | v1 | Percentage complete toward a goal | `div.cmp-progressbar` → two `aria-hidden` labels and `div.cmp-progressbar__bar` with `role="progressbar"`, `aria-valuenow`, min and max, and an inline width | **Close fit:** `Progress` (linear) |
| PDF Viewer | v1 | A PDF asset, through Adobe's PDF Embed API | `div.cmp-pdfviewer` → a container the API fills; needs an API client id | None |

### 3.3 Container components

| Component | Version | Purpose | Markup | Prism3 |
|---|---|---|---|---|
| Container | v1 | Groups components, as a simple stack or a responsive grid, with an optional background color or image | `div.cmp-container` → children | None as a component: spacing and grid tokens. A section recipe |
| Carousel | v1 | Rotating slides, with optional autoplay and a delay | `div.cmp-carousel` with `role="group"` and `aria-roledescription="carousel"`; slides are `role="tabpanel"` with `aria-roledescription="slide"`; previous, next, and with autoplay pause and play buttons, each with `aria-label`; indicators are an `ol` with `role="tablist"` of `li` with `role="tab"`. **After the script runs, the indicators carry no `aria-selected` and no `tabindex`** | None |
| Tabs | v1 | Panels behind a row of tabs; nesting allowed | `div.cmp-tabs` → `ol.cmp-tabs__tablist` with `role="tablist"` → `li.cmp-tabs__tab` with `role="tab"`; `div.cmp-tabs__tabpanel` with `role="tabpanel"`. The script adds `aria-selected` and a roving `tabindex` | **Close fit:** `Tabs`, `Tab.Item`. Core's tab is an `li`, not a `button` |
| Accordion | v1 | Panels that expand and collapse; single or multiple open | `div.cmp-accordion` → `div.cmp-accordion__item` → a heading → `button.cmp-accordion__button` (`__title`, `__icon`), `aria-controls`; `div.cmp-accordion__panel` with `role="region"` and `aria-labelledby`. The script adds `aria-expanded` | **Close fit:** `Accordion`, `Accordion.Indicator` |

### 3.4 Form components

| Component | Version | Purpose | Markup | Prism3 |
|---|---|---|---|---|
| Form Container | v2 | A simple form: post the data to a third party, mail it or store it, and optionally start a workflow | `form.cmp-form`, posting to AEM | None. A form recipe; the fields exist |
| Form Text | v2 | Text, text area, email, phone, date, number or password input | `div.cmp-form-text` → `label` with `for` → `input.cmp-form-text__text` or `textarea.cmp-form-text__textarea`, `aria-describedby` to the help message; the required message rides on a `data-` attribute | **Close fit:** `TextField`, `Textarea`, `FieldLabel`, `FieldMessage` |
| Form Options | v2 | Checkboxes, radio buttons or a drop-down | **Not BEM.** `fieldset.form-group.checkbox` → `legend`, `p.help-block`, `div.checkbox-item` → `label` → `input`; the drop-down is `div.form-group.drop-down` → `label` and `select.form-control` | **Close fit in role:** `Checkbox.Group`, `Radio.Group`, `Select`. Not in markup convention |
| Form Hidden | v2 | A hidden value sent with the form | `input type="hidden"` | Not applicable |
| Form Button | v2 | Submits the form | `button.cmp-form-button` | **Close fit:** `Button` |

### 3.5 The count

| Fit | Components |
|---|---|
| **Close** (10) | Breadcrumb, Image, Button, Separator, Progress Bar, Tabs, Accordion, Form Text, Form Options, Form Button |
| **Partial** (3) | Navigation, Quick Search, List |
| **Tokens only, no component** (3) | Title, Text, Container |
| **None** (14) | Page, Language Navigation, Content AI Search, Table of Contents, Teaser, Download, Experience Fragment, Content Fragment, Content Fragment List, Embed, PDF Viewer, Carousel, Form Container, Form Hidden |
| Out of scope (1) | Social Media Sharing (deprecated) |

**The ten close fits are controls and simple display components; most of the misses are content and page
structures.** Prism3's catalog is controls and fields (buttons, fields, selection controls, tabs,
accordion, dialog, menu and their parts) plus a few display components such as `Image`, `Divider` and
`Progress`. Most of Core's misses are Page, Teaser, Carousel, Download and the fragments: the tier `37`
calls blocks. Navigation and Container are block-tier too, but they are not misses: the table puts
Navigation under Partial and Container under Tokens only. Four entries under None are not blocks. Form
Hidden has no visible part (§3.4 marks it not applicable) and is counted under None only because nothing
in Prism3 maps to it. Content AI Search, Embed and PDF Viewer wrap a service or a third-party player.
That split is the whole case for treating (a) and (b) as separate options.

## 4. Where Core markup meets Prism3's contracts

A skin is CSS. These are the places CSS can and cannot reach, contract by contract. Each item names the
component, so the gap can be checked on the version a project installs.

**Contrast — mechanical.** Prism3's contrast contracts are about ink on surface, and both are token-bound
in CSS. A skin that binds every `cmp-` text and surface to Prism3 roles inherits the contracts the engine
already verifies. The work is per-component mapping, not new math. The risk is the Text component: it
renders whatever the rich-text editor allows, so inline colors from authors sit outside the skin unless the
editor's policy removes them. The same holds for Container: its background color can be *"free-form RGB
values or … the color picker, depending on configuration"*, so a template policy has to limit it to
Prism3's surface roles, or an author can set a surface no contract has checked.

**Focus — mechanical where the element can take focus, and not otherwise.**
- Buttons, links, Core's `li role="tab"` (after the script gives it a roving `tabindex`) and the accordion
  buttons can all take a token-bound `:focus-visible` ring.
- **Carousel indicators cannot.** They are `li role="tab"` with no `tabindex` after the script runs, so
  keyboard focus never reaches them, and no CSS changes that. Closing it needs a script or HTL overlay.

**Hit target — mostly mechanical.** The 44px floor (`lint-hit-target.ts`) is a box size, so CSS can meet
it on buttons, tabs, accordion headers, breadcrumb links and form controls. Two places need care: Core's
navigation links nest by level, and padding them to 44px changes the menu's rhythm, which is a design
call; and the carousel indicators again, which are not targets at all for a keyboard.

**Motion — partly mechanical.** Accordion, tabs and carousel switch state by class (`--expanded`,
`--active`) and by `aria-hidden` on panels, so a token-bound transition and its reduced-motion twin
(`prism3-motion`) attach in CSS. **Carousel timing does not.** The autoplay delay is a number an author
types in the edit dialog (`data-cmp-delay`, 5000 in the library), not a token, and the pause control
exists only when autoplay is on. A skin cannot make the brand's tempo reach it.

**Semantics and labeling — not CSS at all.**
- `nav.cmp-navigation` and `nav.cmp-languagenavigation` both render with no label. On a page that has both,
  plus a labeled breadcrumb, a screen reader lists two unlabeled navigation landmarks. Labels need an HTL
  overlay or a policy field.
- Form Options uses `form-group`, `checkbox-item`, `help-block` and `form-control`, not `cmp-` BEM. A skin
  needs a second selector convention for it, or an overlay that renames its classes.
- Core's Button is one component for link and button; Prism3 separates them by what they do. A skin styles
  both the same way unless the policy offers a link style.

**So (a) meets Prism3's contracts for ten components with CSS, leaves three named gaps that need HTL or
script overlays (carousel indicators, unlabeled navigation, carousel timing), and one convention gap (Form
Options).** An overlay is project code under `/apps`, not a Prism3 artifact, so no Prism3 gate could hold it.

## 5. Option (a): a skin over Core markup

**What gets built.**
1. The token layer as an AEM client library: already shipped as CSS (`@prism3/tokens`, rank 1). `27`
   Idea 2 describes the clientlib shape: a base tokens clientlib at the bottom of the dependency graph,
   one theme clientlib per brand redefining the same custom properties.
2. **Per-component CSS** for the 10 close fits and 3 partials: each `cmp-` part and state bound to the
   Prism3 roles the matching definition binds (fill, edge, ink, focus ring, motion preset). This is the
   rank-2 projection: anatomy and variants out to classes.
3. **Style System policies**: each Prism3 variant axis that an author should choose (button appearance,
   for example) becomes a style group with one class per value, applied to the wrapper.
4. **Type and spacing rules** for Title, Text and Container, from the type scale and spacing tokens.
5. A list of the §4 gaps, each with the overlay a project would need.

**Effort.** Items 1 and 4 are small: the CSS exists, and the type and spacing tokens map directly. Item 2
is the bulk: thirteen components, each a mapping from `cmp-` parts to roles that the Prism3 definitions
already state, plus a contrast, focus, hit-target and motion check per component. Item 3 is small per
axis but needs an AEM instance to test. `27` Idea 2 cites the knowledge base's estimate that CMS-side
wrapping runs **30–50% of build hours** in the traditional shape; that applies to this option.

**Risks.**
- **It targets the authoring model Adobe is retiring.** The Style System applies only to the Page Editor,
  which the Universal Editor is meant to supersede, and Adobe recommends Edge Delivery for new projects.
  Prism3 serves new engagements. This is the same error `27` Idea 2's correction recorded on 2026-08-12.
- **No gate can see it run.** Prism3's CI has no AEM. A gate would compare the skin against captured Core
  markup, which is a snapshot of Adobe's output, not Adobe's output; `34` warns that a gate is only as
  strong as the independence of what it compares. Version drift (Core ships component versions v1 to v4
  today) would pass unseen.
- **The gaps in §4 fall to the project**, so the contracts Prism3 claims stop at the CSS.

**What it reuses.** The shipped token CSS, the contrast contracts, and every close-fit definition's
bindings. It builds no new Prism3 component.

**Fit with "refine over new features"** (the owner's direction of 2026-12-02). Mixed. It adds a new
output (a skin package and policies), but it adds no component, and mapping existing definitions onto
foreign markup is a hard test of those definitions: a binding that cannot be expressed on Core's parts is
a refinement to make in the definition.

**Fit with the ranked projections.** Exact: it is rank 2 for AEM, and Drupal's server-rendered markup would
take the same shape.

## 6. Option (b): recipes that map onto Core models and Universal Editor blocks

**What gets built.**
1. **A recipe for each block family** in `37` §10's order, each stating its slots (which Prism3 component
   fills each), its axes and its content model: which fields exist, which are required, which an author
   edits. #693 decided the recipe has no component contract; its format is the open "what a block is" paper.
2. **A Universal Editor projection** of each recipe: slots become fields, axes become the `classes` option
   field, as `37` §8 derived from AEM's model format (`component`, `valueType`, `name`, `label`, `required`,
   `multi`, `options`; the `Alt`, `Text`, `Title`, `Type` and `MimeType` suffixes collapse into the field
   they qualify).
3. **A Core mapping table** where a Core model covers the same block: Teaser's fields (pretitle, title,
   description, image, actions) against a CTA or card recipe; Carousel's panels against a carousel recipe;
   Navigation's page tree against the navigation recipe's `sections` slot.
4. **A rendering** for each block: `decorate(block)` and per-block CSS on Edge Delivery, or HTL on AEM Sites.
   Either way it renders Prism3 components, so it waits on Prism3 components in code. The proof of concept
   in `19` (#3408: web components and vanilla HTML and CSS) is that path.

**Effort.** Large, and mostly blocked. Items 1 and 2 wait on the recipe format and on content models
for each family (`37` §12: no family has one beyond AEM's own source). Item 4 waits on the code proof of
concept. Item 3 is a paper exercise that can run now, from this doc's §3.

**Risks.**
- **Two Universal Editor targets, not one.** A recipe projected for Edge Delivery (block definitions,
  models and filters) is not the same artifact as a Core Component instrumented in place on AEM Sites
  (overlaid HTL with `data-aue-*`). Picking one is a decision (§8, Q4).
- **The authoring surface is moving.** The Commerce storefront's deprecation of its Universal Editor path
  (§2, fact 5) shows a format can change under a projection inside a year.
- **Recipes stay paper until components ship in code**, which is the speculative-schema risk `28` set the
  precedent against.

**What it reuses.** `37`'s axes and witnesses, the AEM model format `37` §8 already recorded, and every
Prism3 component a recipe names. The parts lists in `37` §13 (commerce) and the close fits in §3 here.

**Fit with "refine over new features".** Weak today: recipes are the new tier. Item 3 is the exception: a
mapping on paper refines the recipe idea without building anything.

**Fit with the ranked projections.** Exact: it is rank 3, the block tier `19` §3 says must not be absorbed
into component work.

## 7. Recommendation

**Build neither now. Keep §3 as the mapping, and start (a) narrowed to the ten close fits only when an
engagement on an existing AEM Sites install asks for it.**

- (a) is the cheaper and more reusable of the two, and its narrowed form needs no new Prism3 component.
  But it serves the Page Editor's installed base, which Adobe and Prism3's own position (`27` Idea 2) both
  place behind new work, and no Prism3 gate could hold it. It earns its cost only with a project to test on.
- (b) is the right target for new AEM work and matches rank 3, but it waits on two things that are not
  built: the recipe format (#693's next paper) and Prism3 components in code (#3408). Starting it now would
  produce definitions with no consumer.
- The owner's 2026-12-02 direction, refine over new features, points the same way: both options are new
  outputs. The refinement this paper finds is in the definitions themselves. Where §4 found a contract Core
  markup cannot meet (a tab as `li`, an unlabeled `nav`, indicators out of the tab order), the Prism3
  definition already states the better behavior, and its `docs` and `ai` fields can say so for any agent
  building on AEM.

## 8. Questions for the owner

**Q1. Should Prism3 build AEM Core Component versions now?**
- A — Hold both; keep this paper as the mapping. (Recommended.)
- B — Start (a), narrowed to the ten close fits.
- C — Start (b), beginning with the Core mapping table (§6, item 3).
- D — Start both.

**Q2. Which AEM population comes first when one does start?**
- A — New projects on Edge Delivery Services, edited in the Universal Editor.
- B — Existing AEM Sites installs on the Page Editor.
- C — Decided per engagement, by what the client runs.

**Q3. If (a): how far does the skin go?**
- A — The ten close fits only.
- B — The close fits and the three partials (Navigation, Quick Search, List).
- C — Every component with a role in Prism3, plus the type and spacing rules for Title, Text and Container.

**Q4. If (a): who owns the gaps CSS cannot close (carousel indicators, unlabeled navigation, carousel timing,
Form Options classes)?**
- A — Prism3 ships the HTL overlays as part of an AEM starter, outside any Prism3 gate.
- B — Prism3 documents each gap and the overlay it needs; the project writes it.
- C — Prism3's skin leaves those components out.

**Q5. If (b): which Universal Editor target?**
- A — Edge Delivery blocks: block definitions, models and filters.
- B — AEM Sites: Core Components instrumented in place.
- C — Both, from one recipe.

---

*Sources, all read 2026-12-02. Adobe Experience League, Core Components:
`experienceleague.adobe.com/en/docs/experience-manager-core-components/using/introduction` (updated
1 December 2026) and `/using/wcm-components/{page,navigation,language-navigation,breadcrumb,quick-search,
ai-search,tableofcontents,title,text,image,button,teaser,download,list,experience-fragment,
content-fragment-component,content-fragment-list,embed,sharing,separator,progress-bar,pdf-viewer,container,
carousel,tabs,accordion}` and `/using/wcm-components/forms/{form-container,form-text,form-options,form-hidden,
form-button}`. Adobe's public component library, `www.aemcomponents.dev/content/core-components-examples/library/`
(`core-structure`, `core-content` and `core-form` pages), rendered in headless Chromium for the
accordion, tabs, carousel, navigation and search ARIA. AEM as a Cloud Service:
`experienceleague.adobe.com/en/docs/experience-manager-cloud-service/content/sites/authoring/page-editor/style-system`,
`…/implementing/developing/universal-editor/introduction` and
`…/implementing/developing/universal-editor/developer-overview`. Adobe Commerce storefront:
`experienceleague.adobe.com/en/tools/commerce-storefront/boilerplate/universal-editor/`. Not read:
the Core Components source repository (`github.com` returned 403 through this session's network proxy), so
markup comes from the rendered library, not from HTL. Cross-refs: `13` §8, `19` §3, `27` Idea 2, `28`, `34`,
`37` §8, §10 and §13, #693, #745, #3408.*
