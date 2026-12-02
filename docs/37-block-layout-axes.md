# 37 — Block layout axes: the vocabulary, and the corpus it has to be derived from

> The tier above components is **blocks** — section-level compositions keyed to the page role
> they fill (`13` §8, KB `09` §1.36). This file holds the thing worth owning at that tier: not a
> catalogue of blocks, but the **axes** each block family varies along, and the rationale for
> which combinations are worth shipping. A list of blocks is a shopping list; the axes are a
> generator, and they are the composition-tier form of the move the engine already makes for
> color — ship levers, not swatches.
>
> **Status: second pass, 2026-11-28 (#693).** §2 is the first witness's hero pass, kept as
> written. §6–§12 are the corpus survey: five witnesses and one demand signal, four families read
> across them (navigation, footer, CTA, sign-up and log-in), commerce read from the one witness that
> ships it, and a family priority the owner decided on 2026-11-28: option A, the shell first (§10). It
> is still a vocabulary to argue with: three of the five witnesses are layout-only or names-only for
> every family, and §11
> lists the screenshots that would close each open axis. Do not build a gate against any count here.
>
> **Third pass, 2026-12-02 (§13).** Three public witnesses read for the axes §7 marked thin: Adobe's
> Commerce storefront on Edge Delivery (the second commerce witness, independent of Relume), shadcn/ui
> blocks (a second open-markup witness for sign-up and log-in) and more of daisyUI. §2–§12 stay as
> written; §13 records what moved, and the empty cells it closes point to it.
>
> **Fourth pass, 2026-12-02 (§14).** A read-only block capture of three files, 209 structure records:
> the practice's template library (the §11 layouts, so Relume again), Relume's own kit (its ecommerce,
> mega-menu and level-3 navbars), and a second commercial block kit (S), a new independent witness.
> Names, file keys and screenshots stay out of this repo (#693, 2026-11-25); counts and structure are
> recorded. §14 records what moved, §7's empty cells point to it, and §14.8 lists what §11 still asks
> for. The same day the owner put the AEM Core Component blocks inside this work (§10).
>
> **Fifth pass, 2026-12-02 (§15).** Three open-source storefronts read for commerce, structure only:
> Shopify's themes (Dawn and Horizon, one witness) and BigCommerce Catalyst, both new independent
> witnesses, and more of Adobe's Commerce storefront (cart, checkout and order), which adds cells but
> no count. The cart, checkout and order summary are read as families for the first time.
>
> **Sixth pass, 2026-12-02 (§16).** A read-only capture of a third commercial kit (F), a SaaS and
> dashboard kit from a different vendor than S (the owner, 2026-12-02), so a new independent witness
> for navigation, footer, CTA and sign-up and log-in. It stays unnamed, as S does. It adds nothing to
> commerce and has no hero.

---

## 1. Why the axes rather than the layouts

Twenty-two hero variants is not twenty-two designs. It is a handful of axes multiplied out, and
only some of the combinations get shipped. Capturing the twenty-two is inventory that ages the
moment the vendor adds a twenty-third; capturing the axes plus the pruning rationale is reusable
across engagements and survives the vendor entirely.

**The pruning is the POV.** An axis list alone says what is possible. What a practice is paid for
is which cells are worth filling, and why the empty ones are empty. Adobe states the sharpest
version of this rule for its own collection: a block earns inclusion by being **used on more than
half of all projects** (`adobe/aem-block-collection`). That criterion applies at both levels —
which families exist, and which combinations within a family.

## 2. Hero — axis vocabulary v0

Derived from 22 hero variants in one commercial library, read from screenshots on 2026-08-10.
**Two-thirds of what follows is the classification; the last third — the holes — is the part
worth reading.**

The 22 reduce to four arrangements:

- **Text beside media** — media trailing, or mirrored to leading
- **Centered, media below**
- **Centered, no media**
- **Split header** — headline in one column, body and actions in the other

With these slots layered on top:

| Axis | Values observed | Notes |
|---|---|---|
| Arrangement | beside / below / none / split-header | The four above |
| Media side | trailing · leading | Leading appears once in 22 — a mirror, not a peer |
| Media kind | image · video · portrait crop · multi-image (2 or 4) | Distinct from placement; a video slot is not an image slot with a play button |
| Content alignment | start · center | No end-aligned variant exists |
| Social proof | none · rating + avatar cluster · logo strip | **Two different slots, not one** — different positions, different jobs |
| Supporting list | none · checkmark bullets | Appears only in the beside-media arrangement |
| Action count | 1 · 2 (primary + text link) | Never more than two |
| Surface | light · dark · two-tone band | The band splits the section into text zone + media zone |

### What this witness does not contain, which is the more useful half

Empty cells, all confirmed absent across the full 22 — **and the annotations show what a second
witness did to them within a day:**

- **No background media.** Not one variant sets text over a full-bleed image or video. **Resolved 2026-08-11 — the axis is real and this vendor simply does not ship it:** Tailwind Plus names a hero variant *"Simple centered with background image."* The first pass drew the wrong conclusion from an absence, which is the trap a single witness sets.
- **No dark surface with media.** Both dark variants are media-free. **Resolved the same way:** Tailwind Plus pairs *every* hero variant light/dark, including the media-bearing ones, so dark-with-media is ordinary. Surface is confirmed as a real axis rather than an Initium quirk.
- **No form in the hero** — no email capture, no search entry. **Resolved 2026-11-28, same pattern as the first two:** Initium's own registry index describes Hero Section 4 and 5 *"with form fields"*, and daisyUI ships *"Hero with form"* (a log-in card in the hero). The first witness's 22 were never read for forms; they were read from screenshots before the index carried descriptions (§6).
- **No true 50/50 edge-to-edge split**, and no carousel or rotating hero. Still open; no witness read on 2026-11-28 names either in a hero. Background media gains a third witness the same day: daisyUI's *"Hero with overlay image"*.
- **Nothing commerce-shaped** — no price, no product, no availability, no add-to-cart. Still open here; Relume and Tailwind Plus both carry ecommerce sets and are the places to close it.

**And one axis value no witness had suggested:** Tailwind Plus ships *"Split with code example"* — a
code block occupying the media slot. `media kind` gains a value, from a vendor naming its own variants.

### What the exercise corrected in the hypothesis

Recorded because it is the argument for deriving from a corpus rather than from memory, and
because the same correction rate should be expected for every family that follows.

- **One axis invented that is not there** — background media.
- **One axis that needed splitting** — social proof is two slots.
- **Three axes missed entirely** — media kind, surface, and the split-header arrangement.

## 3. The corpus this has to be derived from

One witness cannot separate *the genre's grammar* from *one vendor's enumeration*. The known
libraries, and what each is good for:

| Library | Shape | Why it is in the corpus |
|---|---|---|
| Initium | 23 types / 197 blocks, React + Tailwind, shadcn registry | The first witness. Marketing-only; **no commerce at all** |
| Relume | 1k+ components, wireframe styling | Breadth, and the **Ecommerce set** — Product List Sections, Product Headers, Category Filters — plus an Application UI set |
| Tailwind Plus | Marketing ~180 across 23 groups; **Ecommerce 14 component groups + 7 page-example groups**; Application UI | **The highest-value witness per unit of effort** — see below |
| daisyUI (free) | ~68 CSS-class components; hero has **5** variants | A *component* library, not a section library. Thin for this purpose — included for its skill architecture, not its layouts |
| daisyUI Blueprint | **211 page architectures**, paid MCP | Not readable, and not a layout gallery — see below. Matters as evidence about the *artifact shape*, not as corpus |
| `adobe/aem-block-collection` | ~19 blocks: hero, columns, cards, header, footer, embed, fragment, table, video, accordion, breadcrumbs, carousel, modal, quote, search, tabs | **Page mechanics, not marketing sections** — no pricing, testimonial, logo wall, stats or CTA. Its value is the **membership rule** and real accessible source, not layout variants |

**Tailwind Plus is the highest-value witness and the cheapest, because it names its variants.**
*"Simple centered"*, *"Split with screenshot"*, *"Split with bordered screenshot"*, *"Split with code
example"*, *"Simple centered with background image"* — each paired light/dark. **The vendor has already
done the classification**, so the axes can be read straight off the catalogue with no markup and no
screenshots. The names alone resolved two of §2's holes and added a `media kind` value. Its markup *is*
paywalled beyond the first variant, but for axis derivation the markup is not the part we needed.

**The daisyUI figure `36` §2 cites is real, and it is not what it sounds like.** The *"211 page
architectures"* live inside **`daisyui-blueprint`**, a licensed MCP server (LICENSE + EMAIL env vars),
not the free library — whose public surface is ~68 CSS-class components with a 5-variant hero. So daisyUI
is **not** a layout corpus we can read. But the report's own description of what those 211 entries
contain is the most useful sentence in this file's sources: *"purpose, sections, content order, actions,
navigation, responsive behavior, interaction states, edge cases."* **That is not a layout gallery — it is
a page-level content model**, which is the second half §4 says a block definition needs and which no
screenshot can supply. Someone has built the artifact this file is describing, and sells it. Treat that
as validation of the shape and as a commercial datapoint, not as something to read.

**Commerce is not an append.** Initium's omission is invisible from a type list, and PDP work is
the practice's most common surface — the engine's own regression brand is a shoe PDP. Relume's
ecommerce set and Tailwind UI's are the two known sources; both need reading before any family
priority is set.

## 4. What blocks the derivation, measured

**Per-variant previews are not fetchable anonymously from the gated libraries.** Relume's preview URLs — the pattern
`relume.ai/preview?cid=<category>/section_<name><n>&context=react` — return *"The component you
were looking for could not be found"* both with and without the `context` parameter, tested
2026-08-10. The **category index is** fetchable, so the taxonomy (categories, and the ecommerce
split above) can be captured without a session; the individual layouts cannot. Initium's hero
index is worse — it returns 22 entries named *"Hero Section 1–22"* with no layout description of
any kind.

**The measured access matrix, 2026-08-11.** Re-test before relying on any row; every one of these is
a vendor's current business decision, not a property of the library.

| Library | Taxonomy | Variant names | Markup |
|---|---|---|---|
| `adobe/aem-block-collection` | yes | yes | **full source** — `carousel.js` pulled with its ARIA handling intact |
| daisyUI (free) | yes | yes | yes, per component page |
| Tailwind Plus | yes, with counts | **yes, descriptive** | gated past the first variant |
| Relume | yes, incl. Ecommerce | no | no — session-gated |
| Initium | screenshot only | numbered only (*"Hero Section 1–22"*) | no |

**Re-tested 2026-11-28 — three of five rows moved, which is why the note above says re-test:**

| Library | Taxonomy | Variant names | Markup |
|---|---|---|---|
| `adobe/aem-block-collection` | yes | yes | **full source**, read from the collection's published site (`main--aem-block-collection--adobe.aem.live/blocks/<name>/<name>.js`); the per-block doc pages on `aem.live` now redirect to a Sidekick library tool |
| daisyUI (free) | yes, 68 components (now including Megamenu and Drawer) | yes, descriptive | yes, per component page |
| Tailwind Plus | **no** — every catalog URL, the index included, serves the same login page | **no** | **no** |
| Relume | yes, incl. Ecommerce and Application UI | numbered only (*"Navbar 1–32"*), **but each category publishes filter facets** (§6) | no — preview URLs still return *"Component not found"* |
| Initium | **yes — a public registry index**, `app.initium.sh/r/registry.json`, 252 items, no auth | numbered titles, **plus a one-line description per block built from a shared facet vocabulary** (§6) | no — block items return 401 without a license |

So the capture divides cleanly, and the division is the plan:

- **Agent-side, no help needed:** taxonomy and counts from public indexes; full markup from the open libraries, which is also the only route to **landmark structure** and something approaching a **content model**.
- **Human-side, unavoidable:** per-variant layouts from the two session-gated libraries, as screenshots.

**A screenshot answers the layout axes and nothing else.** It cannot give spacing values, token
usage, breakpoint behavior, DOM landmark structure, or the content model — and two of those are
in scope for this tier (#693). Any family derived from screenshots alone carries those halves
unanswered, and the doc should say so per family rather than let the gap go unrecorded.

## 5. Method, so the next family is cheaper than this one

The practice already has a research convention and this should not invent a second one: the KB's
dual-agent run (`_research/README.md`) — one identical prompt against two agents, raw outputs
preserved unedited under `_inbound/`, synthesis separate, promotion into a numbered file. The
component tier's precedent is `28`, which derived button anatomy from a field survey rather than
from one system and recorded the decisions it closed.

Per family, the loop is:

1. Capture what the public indexes give (taxonomy, counts, names).
2. Read markup where it is open — landmarks and content model come only from here.
3. Take screenshots where it is gated, and mark those families as layout-only.
4. Classify into axes; **name the empty cells explicitly**, since they carry more than the filled ones.
5. Prune with a stated rule, Adobe's threshold being the sharpest available.
6. Record what the survey corrected in the going-in hypothesis — the correction rate is itself evidence about how much the next family needs surveying.

**Order families by our demand, not by the vendors' depth.** Hero and feature run deepest in the
commercial libraries because they sell; that is a fact about their market, not about ours.

## 6. The second pass: five witnesses, one demand signal, and what each can answer (2026-11-28)

The survey reads what is agent-reachable and marks the rest. Each witness answers a different
question, and none answers all of them:

| Source | What it gave this pass | What it cannot give |
|---|---|---|
| Initium | The public registry index (`app.initium.sh/r/registry.json`): 23 section categories carrying 192 blocks and 9 page categories carrying 27 pages (`13` §8 counted 197 and 28 on 2026-08-10), each with a one-line description built from a **shared facet vocabulary** of about 40 terms (*"media"*, *"two-column layout"*, *"background contrast section"*, *"primary and secondary CTAs"*, *"reversed column order"*, *"sticky elements"*) | Markup: block items return 401 without a license. The descriptions are uniform enough to read as generated (logo sections are tagged *"video aspect media"*), so they are weak evidence for any single block and useful mainly in aggregate |
| Relume | Category names and numbered counts, and per-category **filter facets** — the vendor's own statement of what varies (§7) | Per-variant layouts (previews return *"Component not found"*), markup, any description per variant |
| daisyUI (free) | Descriptive example names and **full markup** for navbar (10), footer (11), hero (5), drawer (5), and two log-in form examples | Sections: it is a component library, so it has no CTA, no commerce and no auth page |
| `adobe/aem-block-collection` | **Running source** for header, footer, cards, columns, carousel and the page decoration script; the membership rule; the Universal Editor model format | Marketing families: no CTA, pricing, testimonial or commerce block exists in it |
| Tailwind Plus | Nothing new. Every catalog URL now serves the login page. The 2026-08-11 reads in §2 and §3 stand as recorded | Everything, until a human with an account reads it (§11) |
| The practice's legacy template library (**not a witness**: built from Relume's kit) | **Demand evidence**: which Relume families the practice kept, and how many variants of each (below) | Any evidence independent of Relume. Layouts, until screenshots are taken (§11), and those are Relume's layouts. The navigation, CTA and footer sets are component sets with `Breakpoint = Desktop \| Mobile` at 1440 and 375; the sign-up and log-in templates are desktop only |

**The practice's legacy template library was built from Relume's kit** (the owner's statement,
2026-11-28). So it is not a sixth witness: what it shows about layout, Relume already shows, and
counting both would count Relume twice (`34`: a comparison is only as strong as the independence of
the two things it compares). What it adds is **demand**: which of Relume's families the practice kept,
and how many variants of each. Read by the owner and summarized here without its name:

| Family | Kept by the practice | Relume ships |
|---|---|---|
| Navigation | 22 sets (a plain bar to mega-menu and drawer states; desktop heights 72–900) | 32 |
| CTA | 58 sets (banner bands to full sections; desktop heights 320–1442) | 67 |
| Footer | 11 sets | 17 |
| Sign-up and log-in | 9 sign-up and 8 log-in page templates (desktop only), and one assembled log-in page | 9 and 8 |
| Hero, commerce | none | hero not read here; 27 ecommerce entries |

It has **no** hero, features, pricing, testimonials, logo wall, stats, FAQ, blog, team, contact or
commerce.

**One structural finding before any family: most axes are not per-family.** Initium's facet vocabulary
and Relume's filter panel are two independent witnesses, and both describe every family with the
**same** dimensions. Relume's are *Element*, *Columns*, *Content Alignment*, *Text Alignment* and
*Navigation Level*. Initium's most frequent terms are *"background contrast section"* (in 21 of the
index's 34 block categories), *"centered content"* (22), *"media"* (14), *"primary and secondary CTAs"* (15),
*"two-column layout"* (16) and *"reversed column order"* (5). So the vocabulary has two tiers:

- **Shared axes**, the same on every family: surface (default or contrast band), content alignment
  (start or center), column arrangement (one, two, three-up, bento), mirror (reversed order), media
  kind (§2's list), and action set.
- **Family axes**, which exist in one family only: navigation depth, the footer's link-column count,
  the CTA's scale, the product header's gallery kind.

§2 treated every hero axis as a hero axis. Six of its eight rows are shared axes. A recipe that
declares the shared tier once, and each family's own axes on top of it, is smaller than one that
repeats them per family, and it keeps a contrast band meaning the same thing on a CTA and on a footer.

## 7. Per-family axes

Each family lists its witnesses, the axes they support, and the **empty cells**: combinations no
readable witness ships. "Layout-only" means the axis comes from names, facets or the owner's
description, never from markup. The practice library is listed as **demand**, not as a witness: an
axis it shows is a Relume axis the practice kept (§6).

### 7.1 Navigation

**Witnesses:** Relume Navbars 1–32, with Topbars and Sidebars as separate Application UI categories;
Initium LP Navbars 1–10; daisyUI Navbar (10 examples), Megamenu and Drawer (5); the AEM header block
(source). **Demand:** the practice kept 22 of Relume's 32.

| Axis | Values | Source |
|---|---|---|
| Depth | 1 · 2 · 3 levels | Relume *Navigation Level 1/2/3*; AEM builds depth from nested lists in the nav document; daisyUI *"menu and submenu"* |
| Disclosure | inline links · dropdown · mega menu · drawer or sheet · hamburger on desktop | Relume *Element: Mega Menu, Hamburger Menu (Desktop)*; Initium *"navigation menu, three-column grid"* (8), *"mobile sheet menu"* (6); daisyUI Drawer and Megamenu as separate components |
| Logo position | start · center | Relume *Logo Left/Center*; daisyUI *"dropdown, center logo and icon"* |
| Link alignment | start · center · end | Relume *Menu Left/Center/Right* |
| Tools group | any of: search, account, cart with count, notifications, command palette, 0–2 actions | AEM names the group outright: the nav document's third section is `tools`, after `brand` and `sections`. daisyUI fills it with search plus avatar (5), and with a cart count plus a cart summary dropdown (6); Initium 9 adds a command palette |
| Behavior | static · sticky | Initium (sticky on 9 of 10) |
| Surface | shared axis | daisyUI *"Navbar with colors"* |
| State | closed · open | The practice library, so Relume's layouts: a 72-high bar and a 900-high open mega menu are separate sets |

**Empty cells:** no logo-end variant in any witness; no two-tier bar (a utility or promo strip above
the main bar) in any readable witness; the cart and account tools appear only in daisyUI's example 6.
**Commerce navigation is the thinnest cell in the readable corpus**: Relume's Navbar facets have no
search or cart element, Initium is marketing-only, and Tailwind Plus's store navigation set is behind
its login. **Moved 2026-12-02 (§13.2):** Adobe's Commerce storefront header ships search, account,
wishlist and cart tools in running source, so the cart and account tools now have two vendors.
**Moved again 2026-12-02 (§14.2):** the capture gives depth 3 no layout in Relume or S, puts
Relume's promo strip (R) inside an open mega panel rather than above the bar, and gives S's cart and
account tools a bottom dock. Logo end and the two-tier bar are still empty, and search is in
neither captured kit. **Moved again 2026-12-02 (§15.7):** Shopify and Catalyst ship search, cart,
account and locale in the header; Shopify ships an announcement bar above it and a logo-end option.
**Moved again 2026-12-02 (§16.2):** F, a third commercial kit, has search on all 9 of its bars, the
first captured kit with it: an inline box on desktop, an icon on mobile. It has no cart, locale,
account tool or two-tier bar, and centers the logo on 5 of 9.

**Open state is a state, not a variant.** The practice library (from Relume) draws an open mega menu as its own
900-high set. Treat open and closed as states of one recipe, the way a component carries hover, or
the set count grows by one for every menu.

### 7.2 Footer

**Witnesses:** Relume Footers 1–17; Initium Footers 1–9; daisyUI Footer (11, markup); the AEM footer
block (source). **Demand:** the practice kept 11 of Relume's 17.

| Axis | Values | Source |
|---|---|---|
| Link columns | 0 · 3 · 4 · 5+ · two rows of columns | Relume *Columns 3/4/5+*; daisyUI 3 and 6 columns (*"Footer with 2 rows"*) |
| Link depth | 1 · 2 · 3 | Relume *Navigation Level*, on footers as well as navbars |
| Brand block | none · logo with tagline | daisyUI (2, 4, 9, 11) |
| Newsletter | none · email form | Relume *Newsletter Sign Up*; Initium *"form fields"* (2, 8); daisyUI (3) |
| Social links | none · icon row | daisyUI (4, 6, 7, 9, 10, 11) |
| Contact details | none · present | Relume *Contact Details* |
| Arrangement | columns · centered stack · bento | daisyUI *"Centered footer"*; Initium *"bento-style grid"* (6–8) |
| Bands | one · two stacked | daisyUI *"Two footer"*. Initium reverses the column order on 8 of 9, without saying what moves |

**The legal row is an invariant, not an axis.** Every Initium footer is tagged *"site links and legal"*,
and every daisyUI footer has either link columns or a copyright line.

**Empty cells, and they are commerce cells:** no readable witness ships a language or region selector,
payment-method marks, or app-store badges. On a store footer those are ordinary content. **Moved
2026-12-02 (§13.3):** the region selector has one witness now, Adobe's store switcher, a footer button
that opens a modal. Payment marks and app-store badges are still empty. **Moved again 2026-12-02
(§14.3):** app-store badges have one witness (S, 1 of 13). Payment marks are still empty, and so is
a region selector in either captured kit. **Corrected the same day:** the legal row is not an
invariant; S has it on 11 of 13. **Moved again 2026-12-02 (§15.8):** payment marks have two
witnesses (Shopify, Catalyst), and so does the region selector (Adobe, Shopify). **Unchanged by §16
(2026-12-02):** F has none of these cells, and its legal row is on 5 of 6.

### 7.3 CTA

**Witnesses:** Relume CTA 1–67; Initium CTA 1–7. **Demand:** the practice kept 58 of Relume's 67,
its deepest family. daisyUI has no CTA, and **AEM has no CTA block**:
on Edge Delivery a CTA is default content (a heading, text and buttons) in a section that a
Section Metadata `Style` row styles.

| Axis | Values | Source |
|---|---|---|
| Action kind | buttons (1 or 2) · form | Relume *Element: Buttons, Form*; Initium 4 *"form fields"*. A form is a peer of the buttons, not an addition to them |
| Media | none · image beside · background image · background video | Relume *Element: Image, Background Image, Background Video*; *Content Alignment: Image/Video Right* |
| Columns | 1 · 2 | Relume *Columns 1/2* |
| Content alignment | shared axis | Initium (*"centered content"* on 6 of 7) |
| Surface | shared axis, contrast band by default | Initium tags all 7 *"background contrast section"* |
| Scale | band · full section | The practice library, so Relume's layouts: desktop heights from 320 to 1442 inside one family |
| Extras | logos · icons · cards | Relume *Element* |

**The CTA and banner boundary is drawn differently by the witnesses and by the practice.** Relume and
Initium keep Banners (announcement strips, 16 and 6) separate from CTA. The practice library, though
built from Relume, files *"banner bands"* inside CTA: that is the practice's own regrouping, not a third
witness disagreeing. A recipe has to pick one; the scale axis is how the practice already expresses it.

**Empty cells:** no CTA with a price, a product or a countdown in any readable witness; Tailwind Plus's
ecommerce *Promo sections* group is the likely source and is behind its login. **Still empty
2026-12-02 (§14.4):** neither captured kit has one. The capture also finds that every CTA form in
Relume's layouts (27 of 27) is a single email field; S has none, so this rests on one witness.
**Still empty after §15:** Shopify ships a featured product section, but it is a product section,
not a CTA with a price (§15.9). **Still empty after §16:** F has none either. Its CTA forms (4 of
10) are each a single email field, so that finding has two witnesses now (§16.4).

### 7.4 Sign-up and log-in

**Witnesses:** Relume *Sign Up and Log In Pages* (Log In 1–8, Sign Up 1–9), plus *Sign Up and Log In
Modals*, *Onboarding Forms* and *Multi-step Forms*; daisyUI's two log-in examples (markup).
**Demand:** the practice kept all 9 sign-up and all 8 log-in templates, and assembled one log-in page. Initium has none. AEM's
form block is marked deprecated, and its docs class a form as a **widget, not a block**.

| Axis | Values | Source |
|---|---|---|
| Container | page · modal | Relume, two categories |
| Arrangement | form alone · form with media beside | Relume *Element: Image, Slider*; *Image/Video Right* |
| Media kind | image · slider | Relume |
| Logo position | start · center | Relume *Logo Left/Center* |
| Purpose | log in · sign up | Relume splits it this way, and the practice kept the split |

**The counts coincide because the source is the same.** The practice library's 8 log-in and 9
sign-up templates match Relume's Log In 1–8 and Sign Up 1–9 because the library was built from
Relume's kit (the owner's statement, 2026-11-28). For this family the readable witnesses are Relume
and, for the form alone, daisyUI.

**Empty cells:** no mobile variant in the practice library (desktop only, the one family it kept
without `Breakpoint = Mobile`); no passwordless or one-time-code variant in any readable witness, though
daisyUI ships an OTP component. **Moved 2026-12-02 (§13.5):** shadcn/ui ships an email-only log-in
and sign-up, and Adobe's Commerce storefront ships five auth purposes, not two. **Moved again
2026-12-02 (§14.5):** the practice's templates are read; the slider is a testimonial carousel, every
template has provider buttons, and no captured template is a modal. The one-time-code cell is still
empty. **Moved again 2026-12-02 (§16.5):** F has two auth modals, both boxed cards, and a recovery flow
with a code step. That code resets a password, so a one-time code used to log in is still empty. F has
provider buttons only on log-in and sign-up, and no logo on any page (§16.6).

### 7.5 Commerce

**Witnesses:** Relume's Ecommerce set only — Product List Sections 1–12, Product Headers 1–9, Category
Filters 1–6, 27 in all, **layout-only**. Tailwind Plus counted 14 ecommerce component groups and 7
page-example groups on 2026-08-11 and is unreadable now. daisyUI has a cart count and cart summary
inside a navbar example and nothing else. Initium, AEM's collection and the practice library have no
commerce.

Relume publishes one facet list for all three categories: *Buttons, Form, Multiple Images, Video
Lightbox, Image Lightbox, Slider, Modal, Tabs, Accordion, Search Bar, Filters.* Read against the three
categories, it suggests:

| Family | Axes the facets suggest | Confidence |
|---|---|---|
| Product header (the top of a PDP) | gallery kind (multiple images · slider · image lightbox · video lightbox); purchase form; details disclosure (tabs · accordion) | Layout-only, one witness |
| Product list | grid; filters present or not; modal (quick view) | Layout-only, one witness |
| Category filters | placement; search bar; modal (a filter sheet) | Layout-only, one witness |

**None of this is enough to build from.** Every row rests on one vendor's facet list, which is the
exact trap §2 records: a single witness's absences read as the genre's grammar. Commerce needs the
§11 screenshots before any axis here is treated as real. **Moved 2026-12-02 (§13.6):** a second,
independent witness is now read — Adobe's Commerce storefront, from its public docs, configuration
and running header and footer source. Its layouts are still unread. **Moved again 2026-12-02
(§14.6):** Relume's 27 ecommerce entries are read at desktop, so the rows above have layouts, and S
adds a second layout witness for the product list only. **Moved again 2026-12-02 (§15):** Shopify
and Catalyst ship all three in open code, so the product header and filters have four witnesses and
the product list five, and the cart, checkout and order pages are read as families. **Unchanged
by §16:** F, the third commercial kit, has no commerce.

## 8. Landmark structure and content model, where markup allows

Only two witnesses give markup, and they disagree on where landmarks belong.

**AEM puts page structure in the page shell, not in blocks.** The decoration script works on a document
that already has one `body > header`, one `main` and one `body > footer`. Each authored section becomes
a `div.section`, not a `<section>`, and each block is a `div`. So **a page assembled from blocks has no
section landmarks by construction** — the KB `components/section.md` rule is satisfied by default,
because the block tier cannot add a landmark. The header block builds a single `<nav id="nav">`
(unlabeled, which is correct while it is the page's only nav), turns each parent item into a button
with `aria-expanded`, and adds a hamburger button with `aria-controls="nav"`. The footer block loads
its fragment into a plain `div` inside the `<footer>`, with no `nav`. The carousel is the one block
that adds a landmark of its own: `role="region"` with `aria-roledescription`, and a labeled `nav` for
its slide controls.

**daisyUI puts landmarks inside blocks, and over-produces them.** Every footer example is a `<footer>`,
and every link group inside it is its own `<nav>`, titled by an `h6` but not labeled. A three-column
footer with a social row exposes four unlabeled navigation landmarks inside one contentinfo. The navbar,
by contrast, is a `div` in all ten examples, so the page's main navigation is **not** a landmark. The
hero is a `div`. Both log-in examples have labels with no `for` attribute, though the fieldset page
itself advises adding `id` and `for`.

**What this means for the recipe model.** A landmark is a property of the **page slot** a block fills,
not of the block. A navigation recipe placed in the header slot gets `header` and `nav`; the same
link-list content placed in a footer gets neither by default. A section-tier recipe (CTA, features)
gets no landmark unless the page asks for a labeled region. This is a proposal for the options paper
the owner asked for (#693, 2026-11-25), not a decision.

**The content model, from AEM's running source.**

- **Navigation** is a document with three positional sections: `brand`, `sections` (nested lists,
  so depth is list nesting) and `tools`. That is the same tools group §7.1 derived from the other
  witnesses, found independently in code.
- **Footer** is a free-form fragment; the docs recommend styling its sections by sequence.
- **Cards** turns each authored row into a list item, classifying each cell as image or body by
  whether it holds only a picture.
- **Columns** has no content model by design: rows × columns of default content, with the column
  count read from the first row.
- **Hero** ships no script at all (the file is empty); it is CSS over an authored image and heading.
- **Universal Editor models** declare fields with `component`, `valueType`, `name`, `label`,
  `required`, `multi` and `options`. Fields named with the suffixes `Alt`, `Text`, `Title`, `Type`
  or `MimeType` collapse into the field they qualify (`image` + `imageAlt`); an underscore groups
  fields into one element; `classes` and `classes_*` fields become block options, which is where
  variant axes land.

So the two halves of a recipe map onto two different things in the AEM projection: **axes become
block options** (`classes`), and **slots become fields**. A recipe that names only axes cannot produce
the field half, which is the constraint #693 states.

## 9. What the survey corrected

The going-in hypothesis per family was the reading a §2-informed reader brings: hero's axes carried
over, plus the genre picture of each family. **It was not committed before the reads**, so the tally
below is indicative, not a controlled measure. Each hypothesis item is marked confirmed, wrong (an
invented axis, or one that needed splitting or merging), or open (undecidable from what is readable).
Missed axes are counted separately.

| Family | Hypothesis | Confirmed | Wrong | Open | Missed |
|---|---|---|---|---|---|
| Navigation | logo position; link alignment; surface; an action count; mobile is a responsive collapse of the same block; mega menu is a variant | 3 | 3 — actions are a typed tools group; mobile disclosure is its own axis; mega menu is a value of disclosure, coupled to depth | 0 | 3 — depth, behavior, open state |
| Footer | link-column count; newsletter; legal row | 2 | 1 — the legal row is an invariant | 0 | 5 — brand block, social, contact details, arrangement, bands |
| CTA | alignment; media placement; surface; action count; social proof | 3 | 2 — action count splits into action kind (form vs buttons); social proof reduces to logos | 0 | 4 — background media, scale, the banner boundary, AEM's "not a block" |
| Sign-up and log-in | a page template, not a block; form alone vs form with media; the two differ only in fields | 1 | 1 — it is a page or a modal | 1 | 3 — logo position, media kind, AEM's "a widget, not a block" |
| Commerce | one family; the PDP header is a hero with a price | 0 | 1 — three families in Relume, 14 groups in Tailwind Plus | 1 — the PDP header as a hero with a price | not countable from one layout-only witness |
| **All** | **19** | **9** | **8** | **2** | **15** |

**Correction rate: nearly half of the decidable hypothesis was wrong in some way (8 of 17), and the missed
axes (15) nearly match the hypothesis (19) in number.** That is lower than hero's five of six, and the cause is visible:
hero's first pass had one witness, this one had up to four independent ones per family. Add the structural correction
in §6 (most axes are shared, not per-family), which no single family's tally shows. **The next family
needs the survey as much as these did.**

**And two corrections to the issue's own framing:**

- **Demand.** #693 orders families by "our demand", and states PDP work as the practice's most common
  surface. The practice's legacy library, the best record of which Relume templates it kept, has
  **no commerce at all**: its demand is navigation, CTA, footer and auth. The two signals measure
  different things (engagement surfaces against a marketing template kit), and both are real. §10 has
  to weigh them; it cannot read one off the other.
- **Initium's depth.** §4 and `13` §8 record that Initium's hero index gives *"no layout description of
  any kind"*. Its registry index now gives one line per block. The 2026-08-10 reading was true then and
  is not now.

## 10. Family priority

**Decided 2026-11-28: the owner chose option A**, the shell first. The recommendation and both options
are kept below as the record of what was weighed.

**Inputs.** Which witnesses ship each family (✓ readable, ○ named but not readable now, ✗ absent),
and, in a separate column because it is **demand, not a witness**, how many of Relume's variants the
practice kept (§6):

| Family | Initium | Relume | daisyUI | AEM | Tailwind Plus | Independent witnesses | Practice kept (demand) |
|---|---|---|---|---|---|---|---|
| Navigation | ✓ 10 | ✓ 32 | ✓ | ✓ boilerplate | ○ | 4 | 22 of 32 |
| Footer | ✓ 9 | ✓ 17 | ✓ 11 | ✓ boilerplate | ○ | 4 | 11 of 17 |
| CTA | ✓ 7 | ✓ 67 | ✗ | ✗ default content | ○ | 2 | 58 of 67 |
| Sign-up and log-in | ✗ | ✓ 17 + modals | partial | ✗ widget | ○ | 1, plus daisyUI's form | 17 of 17 |
| Hero | ✓ 22 | ○ | ✓ 5 | ✓ boilerplate | ✓ names (§2) | 4 | none |
| Commerce | ✗ | ✓ 27, layout-only | ✗ | ✗ | ○ 14 groups | 1, layout-only | none |

AEM puts header, footer and hero in its **boilerplate**, the tier for blocks *"used by the vast majority of
all AEM projects"* — a stricter bar than the collection's more-than-half rule. Navigation, footer and hero
are the families every readable witness ships and AEM's boilerplate carries. Hero is last on demand,
because the practice kept none of it.

**Option A (recommended): the shell first, commerce through it.** Order: **navigation → footer → CTA →
commerce (product header, product list, category filters) → sign-up and log-in → hero.**

- Navigation and footer clear every witness and the AEM boilerplate bar, and the practice kept both
  from Relume's kit. Hero clears both bars too; demand and landmarks are what separate it (below).
- They own the page landmarks (`header`, `nav`, `footer`), so building them first forces the §8
  landmark model to be settled before any section-tier recipe depends on it.
- They are where commerce enters first: the navigation tools group (search, account, cart with count)
  and the footer's region selector and payment marks are commerce cells (§7.1, §7.2), and they are on
  every PDP the practice builds.
- CTA is the family the practice kept most of (58 of Relume's 67), with two independent readable
  witnesses (Relume and Initium).
- Commerce follows once the §11 screenshots and Tailwind Plus's names exist, so its axes come from two
  witnesses (Relume's layouts and Tailwind Plus's names). Relume screenshots on top of Relume's facets
  are still one witness.
- Hero is last: every vendor ships it and the practice kept none of it, which is §5's rule — order
  by our demand, not by vendor depth.

**Option B: commerce first.** Order: **product header → product list → category filters → navigation
(store tools) → footer → CTA.** It serves the PDP demand and the regression brand directly. The cost is
that it builds the least-witnessed families first: one layout-only witness today, so the first recipes
would rest on exactly the single-witness reading §2 warns against, and nothing could start before the
§11 commerce screenshots.

**A's commerce argument rests on one witness too.** The cart and account tools in the navigation come
from daisyUI's example 6 alone (§7.1), and the footer's region selector and payment marks have no
readable witness at all: they are the empty cells in §7.2. So A's first commerce cells stand on one
witness and on none, the same thinness B is marked down for. What A has that B lacks is the rest of
each family: navigation and footer are well witnessed without their commerce cells, so A can build
them now and add the commerce cells when the §11 screenshots arrive.

**Why A over B:** A reaches commerce through the shell in its first deliverable and holds the PDP
families until a second witness exists; B is faster to a PDP and slower to a correct one.

**The ranking holds once the practice library stops counting as a witness** (re-checked 2026-11-28,
after the owner's statement that it was built from Relume's kit). Taking it out lowers two families'
witness counts: CTA from three to two, and sign-up and log-in from two to one plus daisyUI's form.
Navigation and footer lose nothing, because they never depended on it: they still have four independent
witnesses and the AEM boilerplate bar. CTA, at two, still outranks commerce, at one layout-only witness.
Sign-up and log-in, at one, was already placed after commerce. Hero keeps four witnesses and stays last
on demand. One reading points the other way and is recorded so the owner can weigh it: by **share
kept**, sign-up and log-in (17 of 17) and CTA (58 of 67, 87%) lead navigation (69%) and footer (65%).
A does not order by share kept. Witness breadth ties hero with navigation and footer (four each); what
separates them is demand and landmarks: the practice kept no hero, and hero owns no page landmark.
None of breadth, demand or landmarks moved in this re-check.

**The component backlog the families imply.** Navigation needs a disclosure button, a menu panel
(dropdown and mega), a drawer or sheet, and a cart indicator; footer needs a link group and a
newsletter form; CTA needs a form row; commerce needs a gallery, variant selectors and a filter panel.
None of these is briefed today. That list is input to the component tier's own priority, not part of
this decision.

**Inputs updated 2026-12-02**, four times: §13.7 after the third pass, §14.7 after the block capture,
§15.10 after the open storefronts, §16.8 after a third commercial kit. The order above is the owner's
and stands; §14.7, §15.10 and §16.8 say which inputs now point elsewhere.

### The AEM Core Component blocks join this work (owner, 2026-12-02)

**Decided 2026-12-02:** the owner decided that the AEM Core Component blocks belong to this block work, not to a
separate track (#693, comments 7353807411 and 7353940676). They follow #693's 2026-11-25 decision: a
block is a recipe with no component contract, built only from Prism3 components.

- **Order:** the family order above. First the AEM blocks that match navigation, footer and CTA:
  Navigation, Breadcrumb, Language Navigation, and Teaser as the CTA. Then the ones a designer composes:
  Carousel, Accordion, Tabs, List, Search and the form parts. Data-only and structural components are
  skipped. `48` §3 maps all 31 Core Components to Prism3 components and blocks.
- **Where and how:** Figma blocks only for now, in a separate working Blocks file that uses the Prism3
  library. A few are built by hand from Prism3 instances, never detached, to settle the look, and stay
  out of the generated library until the recipe format exists; then they move to the plugin as recipe
  data. The block capture (§14) feeds their axes.
- **Code is deferred.** Anything on the development side waits for the development lead: `48` §8's
  questions stay open.

## 11. Screenshots that would settle the open axes

A screenshot answers layout and nothing else (§4), so each request below names the question it closes.

**From the practice's legacy template library (owner).** These are screenshots of Relume layouts the
practice kept, so they stand in for Relume's own previews (which return *"Component not found"*) and
count as Relume, not as a second witness:

1. **Navigation:** the shortest desktop set (72 high) and the tallest (900), plus one desktop set from
   each distinct height in between. This settles depth, disclosure kind and the tools group. Also the
   Mobile variant of every set with a drawer state, which settles whether mobile disclosure is its
   own axis or a collapse of desktop. **Answered 2026-12-02 (§14.2)**, with one caveat: 8 of the 22
   Mobile variants were viewed and 14 inferred from their desktop pairs.
2. **CTA:** the shortest (320) and tallest (1442) desktop sets; every set with a form field; every set
   with a background image or video; and the Mobile variant of the tallest. This settles scale, action
   kind, background media and the banner boundary. **Answered 2026-12-02 (§14.4).**
3. **Footer:** all 11 desktop sets (they are short), and one Mobile. This settles link columns, brand
   block, newsletter, social, bands, and whether any has a region selector. **Answered 2026-12-02
   (§14.3):** none has one.
4. **Sign-up and log-in:** one sign-up and one log-in template with media beside the form (if any),
   one without, and the assembled log-in page. This settles arrangement and media kind for Relume's
   auth templates (§7.4). **Answered 2026-12-02 (§14.5).**

**From Relume (a session-holding human):** all 27 ecommerce entries — Product Header 1–9, Product 1–12,
Filters 1–6 — at desktop and mobile. That moves §7.5 from facets to layouts. Also the mega-menu and
level-3 Navbars, found with the *Mega Menu* and *Navigation Level 3* filters. **Answered at desktop
2026-12-02 (§14.6, §14.2).** Mobile was mostly inferred from thumbnails, so the mobile half is still
open.

**From Tailwind Plus (an account holder): names, not screenshots.** The vendor names its variants, so
the variant-name lists are enough, and names are facts rather than markup. Wanted: Ecommerce *Store
Navigation*, *Product Overviews*, *Product Lists*, *Category Filters*, *Shopping Carts* and *Promo
Sections*; Marketing *Headers*, *Footers*, *CTA Sections* and *Newsletter Sections*; Application UI
*Sign-in and Registration*. **Still open 2026-12-02.** For the ecommerce groups the request is less
urgent: §15 reads three open storefronts for the same families. Their names would still be a further
witness.

**After §16 (2026-12-02):** the third commercial kit (F) was not a request here and answers none of
the open ones. §16.9 lists them.

**From Initium:** none. The registry index gives the facets, and its markup is licensed.

## 12. Gaps in this pass

- **The KB dual-agent convention was not followed.** The KB repository was attachable from this
  session but not attached, and the run used one reader per witness, not one identical prompt against
  two agents with raw outputs kept under `_inbound/`. A second identical-prompt run is owed before any
  of §6–§10 is promoted.
- **Tailwind Plus contributed nothing new**: the whole catalog is behind its login as of 2026-11-28.
- **AEM's per-block doc pages** now redirect to a Sidekick library tool and were not followed; header,
  footer, cards, columns, carousel and hero were read from the collection's published site instead.
- **Relume's counts** come from numbered cards, partly through a summary of truncated pages; treat
  each as best-effort, not exact. Its hero, header, pricing and Application UI counts were not read.
- **No family here has a content model beyond what AEM's source shows.** Initium, Relume and Tailwind
  Plus markup is gated, so the content model for CTA, auth and commerce is open.

## 13. The third pass: three public witnesses, read for the thin axes (2026-12-02)

Read in the §10 order (navigation, footer, CTA, commerce, sign-up and log-in; hero last and not read
this pass). Public sources only, all read 2026-12-02, each listed at the end of this file. The method is
§5's: names, slots, arrangements and landmarks; no layout, markup or artwork is copied here.

### 13.1 What each new witness can answer

| Source | What it gave this pass | What it cannot give |
|---|---|---|
| **Adobe Commerce storefront** on Edge Delivery: the Commerce boilerplate and its drop-ins | 34 commerce blocks in Adobe's blocks overview table, and the PDP and product-discovery drop-ins described as **containers** with stated configuration and **slots**. Running source for the boilerplate's `header` and `footer` blocks, read from the boilerplate's published site | **Layouts.** The PDP page says *"Code controls the layout and what appears in each region"*; no screenshot was taken. It is **not independent of AEM for navigation and footer**: its header reads the same `brand` / `sections` / `tools` nav document as the AEM boilerplate (§8). For commerce it **is** independent of Relume |
| **shadcn/ui blocks**, from the public registry index (`ui.shadcn.com/r/styles/new-york-v4/registry.json`) | 97 blocks: 10 authentication (log-in 1–5, sign-up 1–5), 16 sidebars and one dashboard, 70 charts. Each block's **full markup** from its registry item, with a one-line description | **Marketing and commerce sections.** It ships no navigation bar, footer, CTA, hero or commerce block. A reader expecting a section library finds an app-UI library |
| **daisyUI** (free), four more component pages: Filter, Hover Gallery, Rating, Countdown; and Megamenu re-read | Component-tier evidence for commerce cells (a filter chip row with reset, a product image that changes on hover, a rating, a countdown) and a stated responsive rule for mega menus | Sections. As in §6, it is a component library |
| **AEM Core Components (CIF)**, names only, from Adobe's public component library index | Commerce component names: product, product list, product teaser, product carousel, category carousel, featured category list, related products, search | Independence from the Commerce storefront: same vendor. Not counted as a third commerce witness. Markup not read beyond class names |

### 13.2 Navigation (adds to §7.1)

The Commerce header fills the `tools` section with four tools, each a `button` in running source:

| Tool | What it opens | Accessibility, as written in source |
|---|---|---|
| Search | a panel holding a search form and results | `aria-haspopup="dialog"`, `aria-expanded`, `aria-controls` |
| Account | a menu panel: the sign-in form signed out, a list of account links signed in | the button's label changes to a greeting once signed in |
| Wishlist | the wishlist page | `aria-label` |
| Cart | the mini cart panel; the count rides on the button | `aria-haspopup="dialog"`, `aria-expanded`; a separate `role="status"` `aria-live="polite"` element announces *"Cart updated, N items in cart"* |

- **The cart and account tools now have two vendors** (daisyUI example 6, Adobe). §7.1's "thinnest cell" is no
  longer one witness.
- **A new axis value: tool target.** A tool goes to a page (wishlist) or opens a panel (search, account,
  cart). The panel loads on first open; Adobe's guidance is to keep the cart badge and search button in
  the header and load their panels only when opened.
- **A new state: signed in or signed out.** The account tool changes label and panel with it. Like
  open and closed (§7.1), it is a state of one recipe, not a variant.
- **Mobile disclosure is its own axis — a second witness states it as a rule.** daisyUI's Megamenu page:
  on small screens the whole menu is hidden by default and is vertical when shown.
- **Two-tier bar: still empty.** The Commerce header inserts a banner at the top of the page only during
  an assisted-buying session. That is a conditional session notice, not a utility or promo strip.

### 13.3 Footer (adds to §7.2)

- **Region selector: one witness.** The Commerce footer renders a store-switcher button when the site has
  more than one store; it opens a modal listing the stores by language, loaded from a fragment. So the
  selector is a footer **tool**, not a link column, and its list is authored content.
- **AEM Core Components ship Language Navigation**, a list of the same page in other languages (`48` §3).
  Same vendor as the store switcher, so it does not make the cell two witnesses.
- **Payment marks and app-store badges: still empty.**

### 13.4 CTA (adds to §7.3)

- **A countdown exists at the component tier** (daisyUI Countdown, seven examples), but no readable
  witness places one in a CTA. The cell stays empty for blocks.
- **A product in a CTA has one vendor's guidance, and it points away.** Adobe's PDP page offers *"Feature a
  product on a campaign page"* when purchasing controls are needed on a marketing page, and adds *"Prefer
  linking to the existing product page when that meets your needs."* AEM's CIF set names a Product
  Teaser. Neither was read for layout.

### 13.5 Sign-up and log-in (adds to §7.4)

shadcn/ui ships each layout twice, once per purpose (log-in *n* and sign-up *n* share an arrangement),
which confirms purpose as an axis over the same arrangement. Read from markup:

| Axis | Values | Source |
|---|---|---|
| Container | card · bare | shadcn 1, 3, 4 use a card; 2 and 5 do not |
| Arrangement | form alone · two columns with a cover image · form and image in one card | shadcn 2 (*"two column … with a cover image"*), 4 (*"form and image"*) |
| Surface | shared axis | shadcn 3 (*"muted background color"*) |
| Credential | email and password · email only | shadcn 5 (*"email-only"*): no password field. What the flow does next is not in the markup |
| Providers | 0–3 provider buttons, with an *"Or continue with"* divider | shadcn 2 (one), 3 and 5 (two), 4 (three) |
| Legal line | none · terms and privacy line | shadcn 3, 4, 5 |
| Purpose | log in · sign up · confirm account · forgot password · create password | Adobe's Commerce blocks: Login, Create Account, Confirm Account, Forgot Password, Create Password |

- **Purpose has five values, not two.** Relume and shadcn split log-in from sign-up; Adobe ships the three
  recovery and confirmation pages as blocks of their own.
- **Witnesses: three independent** (Relume, shadcn/ui, Adobe), plus daisyUI's form.
- **Landmarks: none.** No shadcn auth page uses `main`, `header`, `nav` or `section`: the page is generic
  containers around a `form`. Every label is tied to its input (`htmlFor`), unlike daisyUI's (§8). That fits §8's proposal: the page slot
  owns landmarks.
- **Prism3 already has most of the parts.** `PasswordField`, `SignInButton`, `ProviderLogo`, `Divider`
  (with a centered label), `TextField`, `CodeInput.Cell` and `Link` cover every slot above except the
  card container: Prism3 has no `Card`.
- **Passwordless: half open.** An email-only form exists; no readable witness ships a one-time-code block.

### 13.6 Commerce (adds to §7.5)

**Adobe's Commerce storefront is the second witness §10 waited for.** It is open, documented and
independent of Relume. It splits the PDP and the product list into **containers**, finer than a block:

| Family | Adobe's parts | Axes and values stated in its configuration |
|---|---|---|
| Product header | Gallery; Header (name and SKU); Price; Short Description; Options (swatches); Customizable Options; Downloadable Options; Gift Card Options; Quantity; Description; Attributes. **Add to cart and wishlist belong to the block, not the drop-in**, *"so they can be rearranged or restyled in the block code"* | Gallery controls: thumbnail row · thumbnail column · dots · none. Arrows: on · off, and on the main image with thumbnails. Loop. Peek (configured as `peak`). Zoom: off · on · on with a close button. Video: off · before images · after images |
| Product list | SearchResults (slots: Header, Footer, ProductActions); Facets; SortBy; Pagination | Filters present or not; sort; pagination; quick search is the same results container in a pop-over scope |
| Category filters | Facets, with a selected-facets list and *"Clear all"* | Placement is not stated (code controls it). daisyUI adds a filter chip row with a reset |
| Mini cart | MiniCart (slots: ProductList, ProductListFooter, Thumbnail) | Heading shown or hidden; all items or a capped list; product editing in a mini-PDP modal; undo on remove |

- **Gallery kind is two axes, not one.** Relume's facet list read as one axis (multiple images · slider ·
  image lightbox · video lightbox). Adobe states controls, zoom and video placement separately. Whether
  Relume's image lightbox is Adobe's zoom is a layout question; the §11 screenshots would settle it.
- **Details disclosure is still open.** Relume suggests tabs or accordion; Adobe renders Description and
  Attributes as separate containers and states no disclosure.
- **Commerce is a family of recipes over shared parts.** One vendor composes about a dozen parts into a
  PDP; the same Header, Price and Options parts serve quick view, comparison and related products
  (*"multiple independent PDP instances … on the same page"*). §9 called commerce three families; it is
  better read as three recipes that share one parts list.
- **Prism3 component reach.** `Counter` (quantity), `Tag.Group` and `Checkbox.Group` (facets), `Select`
  (sort), `Pagination`, `Image`, `Dialog` (mini-PDP, filter sheet), `WalletButton` (express checkout).
  Missing: a gallery, a swatch selector, a price, a product card. §10's component backlog already names
  the gallery and the variant selector.

### 13.7 Inputs to §10, updated

The owner's order (option A) stands; this table only updates its inputs.

| Family | Independent witnesses, 2026-11-28 | 2026-12-02 | What moved |
|---|---|---|---|
| Navigation | 4 | 4 | Commerce tools now have two vendors (Adobe is not new as a vendor) |
| Footer | 4 | 4 | Region selector has one witness |
| CTA | 2 | 2 | Nothing new for sections |
| Sign-up and log-in | 1, plus daisyUI's form | 3, plus daisyUI's form | shadcn/ui and Adobe |
| Commerce | 1, layout-only | 2: Relume layout-only, Adobe parts and configuration | Adobe |
| Hero | 4 | 4 | Not read |

**The condition §10 set for commerce is half met.** A sets commerce after CTA *"once the §11 screenshots and
Tailwind Plus's names exist, so its axes come from two witnesses."* Two witnesses now exist without them,
but neither gives layouts: Relume's are session-gated and Adobe's are left to code. Whether that is
enough to start is the owner's call; this pass does not reorder §10.

### 13.8 What this pass corrected

- **Auth purpose has five values** (§13.5), not the two §7.4 recorded.
- **The commerce sources were three, not two.** §3 and #693 named Relume and Tailwind Plus as *"the two known
  sources"*. Adobe's Commerce storefront is a third, and the only one fully readable.
- **Gallery kind splits** into controls, zoom and video placement (§13.6).
- **The empty cart and region cells were vendor gaps, not genre gaps**, the same lesson as §2's background
  media: a commerce vendor fills both.
- **shadcn/ui is not a section witness.** Its blocks are app UI and auth; reading it for navigation, footer or
  CTA finds nothing, and the absence says nothing about those families.

### 13.9 Gaps in this pass

- **No layouts were read.** No screenshots; the §11 requests stand.
- **Tailwind Plus and Relume were not re-tested.** Their §4 rows are from 2026-11-28.
- **`github.com` returned 403 through this session's network proxy**, so Adobe source was read from the
  boilerplate's published site, as in the second pass. Source repositories were not read.
- **The KB dual-agent run is still owed** (§12).
- **Hero was not read.**

## 14. The fourth pass: a block capture of three files (2026-12-02)

Captured read-only on 2026-12-02: 209 structure records across three files, read from layer structure
and screenshots. This is the layout half §11 asked for. No markup was read, so landmarks and the content
model stay where §8 left them. Names, file keys, screenshots and copied text stay out of this repo
(#693, 2026-11-25); only counts and structure are recorded here.

### 14.1 The three files, and what each counts as

| File | What it holds | Counts as |
|---|---|---|
| **P**, the practice's template library | Navigation 22 desktop sets (32 records), CTA 58 sets (36 records), footer 11 desktop sets and 1 mobile, sign-up and log-in 17 templates and one assembled log-in page (6 records) | **Relume**, not a new witness: it was built from Relume's kit (§6). These are the §11 screenshots |
| **R**, Relume's kit itself | Product headers 1–9, product lists 1–12 and filters 1–6, all read at desktop; 6 mega-menu sets and 7 full-screen overlay menus; the level-3 navbars | **Relume**, the same witness as P |
| **S**, a second commercial block kit | 50+ families. The largest: Feature 240 frames, Hero 89, Gallery 19, Testimonials 17, Pricing 16, Footer 13, CTA 12 (10 labeled), Navbar 7, Sign-up 6, Log-in 4. Commerce is one product list | **A new independent witness** |

S's depth is in Feature and Hero, the families §5 says not to order by: it says what that vendor sells,
not what the practice builds. Its commerce is one product list, with no product header, filters, cart
or checkout.

**One shared axis gains standing: container.** §13.5 found a card or bare container on shadcn/ui's auth
forms. The capture finds the same choice on other families: a boxed or inset container on 18 of P's 58
CTAs, 4 of its 11 footers and on its auth templates; a floating bar on P's navigation; a floating pill
and a bottom dock on S's navigation. Like surface, it can be declared once for every family: full
width · boxed or inset · floating · docked.

**Two slots need splitting** wherever they appear:

- **Social:** an icon row, or a labeled column of links.
- **Form fields:** bare inputs, or inputs with visible labels.

### 14.2 Navigation (adds to §7.1 and §13.2)

**P (Relume's layouts), 22 desktop sets:**

- **Heights:** 10 distinct, from 72 to 900. By frame height, 9 are closed bars (72, 73 or 96 high) and 13
  are open states. By what they show, 7 are closed (6 bars with inline links and chevrons, 1 desktop
  hamburger) and 15 open (6 mega panels, 2 dropdowns, 7 full-screen overlays). The two readings
  differ because some open frames are bar-high with a panel overflowing them (§14.10).
- **Mobile:** every set has a drawer state (22 of 22), and every Mobile variant is an open drawer. 8
  were viewed and 14 inferred from their desktop pairs.
- **Tools:** cart, account, search, locale, notifications and command palette in 0 of 22. Brand in 21,
  social links in 7, contact details in 7, featured media in 4.
- **Actions:** 2 in 16 sets, 1 in 5, 3 in 1.
- **Logo position:** start 19, center 1, none 2. **Link alignment:** start 11, end 5, center 1.

**R (Relume's kit):** 6 mega-menu sets (grouped link panels 4, a featured-article aside 2, a promo strip
1; the values overlap, since one set can hold more than one kind) and 7 full-screen overlay menus. **No level-3 navbar:** the deepest has 2 interactive levels; group
headings inside a panel give a third visual tier, not a third level.

**S, 7 sets:** logo at the start in 5 and never centered or at the end. Disclosure: dropdown 3, mega 1,
desktop hamburger or drawer 1. Cart 1 and account 1, both in a bottom dock; search 0; two-tier bar 0.
Two new container shapes: a floating pill and a bottom dock.

**What moves in §7.1:**

| Axis | Change | Witnesses |
|---|---|---|
| Depth | **1 · 2**, with group headings as a visual third tier. No layout in Relume or S has a third interactive level | Relume, S. §7.1's level 3 came from a Relume filter name |
| Disclosure | adds **full-screen overlay** (7 of P's 22, and 7 menus in R) | Relume only |
| Mobile disclosure | a drawer in every P set, whatever the desktop disclosure is. That supports §13.2: it is set apart from the desktop kind, here with one value | Relume, daisyUI's stated rule |
| Mega panel content | grouped links · featured aside · promo strip | Relume |
| Actions | 1–3; the tools group's "0–2 actions" becomes 0–3 | Relume |
| Logo position | adds **none** (2 in P). Start leads in both kits | Relume, S |
| Container | full width · floating bar · floating pill · bottom dock | Relume (floating bar), S (pill, dock) |

**The two-tier bar is still empty, and the one promo strip is not one.** Relume's promo strip sits
inside an open mega panel, not as a bar above the main bar. S has no two-tier bar.

**The commerce tools stay thin.** Relume's navbars carry none of them. S puts cart and account in a
bottom dock, a placement §13.2 does not have. Search, locale and the command palette are in neither kit.

### 14.3 Footer (adds to §7.2 and §13.3)

| Slot or axis | P, 11 sets (Relume) | S, 13 sets |
|---|---|---|
| Link columns | 2 in 2, 3 in 3, 5 in 1, 6 in 1; ungrouped link lists in 5, overlapping (a set can carry both) | 0 in 1, 2 in 3, 3 in 5, 4 in 3, 5 in 1 |
| Brand block | 11 | not counted |
| Newsletter | 8 | 5 |
| Social links | 8 | 9 |
| Contact details | 2 | 4 |
| Legal row | 11 | **11 of 13** |
| App-store badges | 0 | **1** |
| Region selector, payment marks | 0 | 0 |
| Boxed container | 4 | not counted |
| Giant wordmark | — | 3 |
| A CTA inside the footer | — | 1 |

- **Link columns** gains 2 and 6, and an ungrouped list as a separate arrangement. Three columns is the
  most common count in both kits.
- **New slots:** a decorative giant wordmark, and a CTA inside the footer. One witness each.
- **The legal row is not an invariant** (§14.9). It is common, not universal.
- **App-store badges have one witness** (S). Payment marks are still empty in every witness. The region
  selector still has only Adobe's store switcher (§13.3).

### 14.4 CTA (adds to §7.3 and §13.4)

| Axis | P, 58 sets (Relume) | S, 12 frames |
|---|---|---|
| Action kind | form 27, each a single email field; buttons 31 | buttons 12, form 0 |
| Media | background image 14, image beside 5, image below 6, video 0 | image beside 3, decorative pattern 4, photo or video background 0 |
| Surface | dark 14, read from average screenshot color | not counted |
| Container | boxed or inset 18 | not counted |
| Content | centered about 17, two-column about 14, band about 12 | start-aligned 8, centered 4 |
| Scale | 320 to 1442 high | band 9, full section 3 |
| Price, product or countdown | 0 | 0 |

**What moves in §7.3:**

- **Action kind:** a narrower form value, on one witness. Every CTA form in Relume's layouts (27 of 27)
  is a single email field; S has none. With one witness this is a finding about Relume, not a rule for
  the genre (§2).
- **Media:** adds **image below**, and splits the background into a **decorative pattern** and a **real
  image**. They are different slots: a pattern is surface treatment, an image is content an author
  supplies. Background video, which Relume names as a filter, is in none of P's 58.
- **Scale:** adds a **slim one-line strip** below the band. That is the shape nearest the Banners family
  Relume and Initium keep apart, so the banner boundary (§7.3) is still the recipe's to draw.
- **Extras:** adds a **checklist**, the same supporting list §2 found on hero.
- **Content alignment:** start-aligned leads in S, centered in P. Both values are common.

**Still empty:** a price, a product or a countdown in a CTA. Neither kit has one.

### 14.5 Sign-up and log-in (adds to §7.4 and §13.5)

**P (Relume's layouts), 9 sign-up and 8 log-in templates, plus the assembled log-in page:** media
beside the form on 4 sign-up and 4 log-in, each split 2 slider and 2 image. The slider is a
**testimonial carousel**, not an image slider. Provider buttons on all 17. Modals 0. A sign-up and
sign-in tab pair on 1.

**S, 4 log-in and 6 sign-up:** all 10 are pages, none a modal. Form alone 8, media beside 2. Logo
centered on 9. Provider buttons on 5, a link to switch between log-in and sign-up on 8, an *"or"*
divider on 3.

**What moves in §7.4:**

- **Slots:** provider buttons, the *"or"* divider, the switch link and the terms line are slots of the
  form, each present or not. §13.5 found providers, divider and terms line in shadcn/ui; the **switch
  link** is new.
- **Arrangement:** adds **tabs**, sign-up and sign-in in one container (1 in P).
- **Media kind:** image · testimonial carousel (§14.9).
- **Logo position:** centered in 9 of S's 10.
- **Witnesses:** four independent (Relume, shadcn/ui, Adobe, S), plus daisyUI's form.

**Still empty:** no auth modal in any captured layout (Relume names a modals category, which was not
captured), and no one-time-code variant.

### 14.6 Commerce (adds to §7.5 and §13.6)

All from R, Relume's kit, read at desktop; mobile mostly inferred from thumbnails.

**Product header, 9:**

| Axis | Values, with counts | Note |
|---|---|---|
| Gallery layout | main image with a thumbnail strip or rail 3 · mosaic or grid, or stack 4 · slider 1 · video 1 | Adds **main image with thumbnails**, the most common, and splits *multiple images* into **mosaic** and **stack**. The thumbnail strip or rail matches Adobe's thumbnail row or column (§13.6) |
| Lightbox | only implied, by a button that opens every photo | Whether it is Adobe's zoom is still a layout question |
| Purchase | variant picker and quantity 8; add to cart and buy now 8 | The one without them is a digital product |
| Details | tabs 4 · accordion 4 · static sections 1 | Adds **static sections**. §13.6's open question is answered for Relume |
| Breadcrumbs, rating, price | 9 of 9 | Present in every one, in one witness. Not called invariant (§14.9) |

**Product list, 12:** grid 8, carousel 4. Add to cart on each card in 6. Filters, quick view and rating
in 0. So **arrangement** is a new axis (grid · carousel), and so is **card action** (add to cart or
none). §7.5's facet reading expected filters and quick view on the list; Relume's own lists have neither.
Its filters are a family of their own, and Adobe's are a container beside the results. S's one product
list is the second layout witness for this family.

**Category filters, 6:**

| Axis | Values, with counts |
|---|---|
| Placement | permanent sidebar 2 · toolbar button 2 · inline row 1 · search with a popover 1 |
| Desktop overlay | drawer 1 · centered modal 1 · popover 1 |
| Mobile | a filter sheet in 5 of 6 |
| Always present | sort, active filter chips and a results count, 6 of 6 |

- The overlay needs **modal** and **popover** as disclosure values, beside §7.1's dropdown, mega menu
  and drawer.
- Active chips now have two witnesses: Relume's 6, and Adobe's selected-facets list with *"Clear all"*.

**Witnesses after this pass:** product header 2 (Relume layouts, Adobe parts); product list 3 (Relume
and S layouts, Adobe parts); category filters 2 (Relume layouts, Adobe parts). Only the product list
has layouts from two witnesses. S adds nothing for the header or the filters.

### 14.7 Inputs to §10, updated

The owner's order (option A) stands; this table only updates its inputs.

| Family | Independent witnesses, §13.7 | After the capture | What moved |
|---|---|---|---|
| Navigation | 4 | 5 | S. Relume's layouts read (P, R) |
| Footer | 4 | 5 | S. Relume's layouts read (P) |
| CTA | 2 | 3 | S. Relume's layouts read (P) |
| Sign-up and log-in | 3, plus daisyUI's form | 4, plus daisyUI's form | S. Relume's layouts read (P) |
| Commerce | 2 | product header 2, product list 3, filters 2 | Relume's layouts read (R); S for the product list only |
| Hero | 4 | 4, and S ships 89 frames, unread | Not read |

**Does anything in the §10 order point elsewhere?** One input does. §10 kept sign-up and log-in after
commerce in part because it had one witness (*"Sign-up and log-in, at one, was already placed after
commerce"*). It now has four, more than CTA's three or any commerce family's two or three, and the
practice kept all 17 of its templates. By breadth and by share kept, it would come before commerce.
Commerce's own condition is closer but not met: Relume's layouts now exist, Tailwind Plus's names still
do not, and only the product list has two layout witnesses. Navigation and footer still lead on every
input, and hero stays last on demand. **This pass does not reorder §10; that is the owner's call.**

### 14.8 What §11 still asks for, and what is still empty

**Answered by this capture:** §11 items 1 to 4 (the practice's navigation, CTA, footer, and sign-up and
log-in), and the Relume ecommerce, mega-menu and level-3 request at desktop.

**Still open from §11:**

- Relume's 27 ecommerce entries **at mobile**: they were inferred from thumbnails.
- The 14 navigation Mobile variants that were inferred, not viewed.
- **Tailwind Plus's names**, all eleven groups §11 lists. Still behind its login.

**Cells still empty after four passes:**

- **Navigation:** search, locale and command palette in either captured kit; logo at the end; a
  two-tier bar.
- **Footer:** a region selector in either captured kit (Adobe's store switcher is the one witness);
  payment marks anywhere.
- **CTA:** a price, a product or a countdown.
- **Sign-up and log-in:** a modal in any captured layout; a one-time-code variant.

**Moved by §15 (2026-12-02):** search and locale in the header, the two-tier bar, logo at the end,
the region selector beyond Adobe, and payment marks each have a witness now (§15.9). Still empty
after five passes: the command palette in a store header, a price or countdown in a CTA, a separate
quick view, and both sign-up and log-in cells, a modal in any captured layout and a one-time-code
variant, because §15 did not read sign-up (§15.12). App-store badges stay at one witness (S).

**Moved by §16 (2026-12-02):** search in a captured kit (F, 9 of 9) and an auth modal in a captured
layout (F, 2). F's one-time code resets a password, so a code used to log in stays empty. §16.9 has
the list after six passes.

### 14.9 What this pass corrected

- **Depth 3 has no layout.** Relume's navbars and S's go two interactive levels deep; Relume's third
  tier is group headings (§14.2). §7.1's depth row rested on a filter name.
- **The legal row is not an invariant.** S has it on 11 of 13 footers. §7.2 called it one on Initium's
  and daisyUI's evidence: the trap §2 records, where the witnesses read so far stand in for the genre.
- **The two-tier promo strip is inside R's open mega panels**, not a bar above the main bar (§14.2).
- **App-store badges are no longer an empty cell** (one in S).
- **The auth slider is a testimonial carousel**, not a generic image slider.
- **§7.5's product-list reading was wrong on two facets.** Relume's own lists have no filters and no
  quick view (§14.6).

### 14.10 Method notes and gaps

- **Record a navigation's height as its rendered extent**, not its frame height. Four of P's navigation
  frames are 73 high and render about 487, because a dropdown overflows the frame.
- **Sticky behavior and open or closed state cannot be read from metadata.** §7.1's behavior axis gets
  nothing from this capture, and open or closed was read from what each frame shows.
- **Surface came from average screenshot color**, so the dark counts are approximate. So are the CTA
  content counts marked "about".
- **No markup.** Landmarks and the content model for every family stay where §8 and §12 left them.
- **S's other families** (Feature, Hero, Gallery, Testimonials, Pricing) were counted, not read.
- **The KB dual-agent run is still owed** (§12).
- **Hero was not read** from any file.

## 15. The fifth pass: open storefront code, read for commerce (2026-12-02)

Commerce was the thinnest part of the corpus after §14: the product header and filters had one layout
witness each, and the cart, checkout and order summary had none as families. This pass reads three
public, open-source storefronts, all on 2026-12-02, for structure only: section and block settings,
component props and slots, arrangement, disclosure and landmarks. No markup, code, artwork or copy
is reproduced; labels are paraphrased. Each source is pinned to a commit in the list at the end of
this file.

### 15.1 The three sources, and what each counts as

| Source | What it gave this pass | Counts as |
|---|---|---|
| **Shopify's open-source themes**, Dawn and Horizon | Every section and block schema: setting names, option values, shipped defaults and block types. Enough markup to see dialogs, landmarks and live regions. Dawn configures through section settings; Horizon nests blocks inside blocks | **One new independent witness, Shopify.** Two themes from one vendor are one witness (§13.1, §13.3), so where they differ both values are recorded under the one name |
| **BigCommerce Catalyst**, the open-source Next.js storefront | Its section and primitive components (`core/vibes/soul/`): props, prop unions and slots, plus the routes that fill them | **One new independent witness** |
| **Adobe's Commerce storefront**: the commerce boilerplate's blocks and its vendored drop-ins, with their type declarations | Container slots for cart, checkout, order and account, read from the declarations, and how each `commerce-*` block arranges them | **Not a new witness.** Adobe has been one since §13. This pass adds cells to it, not a count |

**Both new sources ship running storefront code, not layout drawings.** So for these two, landmarks
and a content model are readable, the half §8 and §12 left open for commerce. Neither gives a
designed layout at every breakpoint: their arrangement is read from code.

### 15.2 Product header (adds to §7.5, §13.6 and §14.6)

| Slot or axis | Shopify | Catalyst | Adobe, additions |
|---|---|---|---|
| Gallery layout | Dawn: stacked · two columns · thumbnails · thumbnail slider, default stacked; Horizon: grid or carousel, one or two columns, a large first image | carousel with a thumbnail strip | mounted twice: dots on small screens, a thumbnail column on wide ones |
| Gallery controls | Horizon: dots · counter · thumbnails on desktop, plus a swipe hint on mobile; thumbnails left, bottom or right | thumbnails that load more on scroll | arrows on, loop off |
| Zoom | Dawn: lightbox · on hover · none, default lightbox; Horizon: on or off, in a dialog | not found | (§13.6) |
| Video | a loop setting | a separate video section below the header | (§13.6) |
| Variant picker | dropdown or buttons; swatches on or off | 10 field kinds, among them swatch, button, card and plain radio groups, select, checkbox, number, text and date | swatches (§13.6) |
| Quantity | a stepper block | a stepper in the purchase row | (§13.6) |
| Purchase actions | add to cart plus an accelerated-checkout block, on by default | one submit plus an extra-actions slot, filled with a wishlist control; no wallet buttons on the page | add to cart plus a wishlist toggle |
| Price | sale price, unit price, a tax note, installments | plain · range · sale, each with a tax mode | (§13.6) |
| Rating | a block, three star styles | a rating link that scrolls to reviews, plus a review form in a modal | not found |
| Breadcrumbs | **not found in either theme** | above the product | **a slot only on a deprecated container**; the live block has none |
| Details | description; accordion rows; a link that opens content in a modal (Horizon: or a drawer); share; inventory; regulatory disclosures | description, then an accordion of specifications and warranty; tabs not found | separate containers (§13.6) |
| Sticky | Dawn: sticky info column, on by default. Horizon: **a sticky add-to-cart bar, on by default** | not found | not found |
| Media side | left or right | gallery start | — |
| Below the header | complementary or related products, as blocks | related products carousel, reviews | — |

- **Details disclosure: tabs are rare.** Relume ships tabs on 4 of 9 (§14.6). Shopify, Catalyst and
  Adobe ship none: accordion rows or separate sections. Accordion has three witnesses (Relume,
  Shopify and Catalyst); tabs have one (Relume).
- **Breadcrumbs are not near-universal.** §14.6 found them on 9 of 9 of Relume's headers. Of the three
  storefronts, one renders them (Catalyst), one has none (Shopify), and Adobe keeps them only on a
  deprecated container.
- **New slots:** a sticky purchase bar (Shopify), regulatory disclosures (Shopify), pickup
  availability that opens a drawer (Shopify), promotion callouts (Catalyst).
- **Zoom has two witnesses with a kind** (Shopify: lightbox or hover; Adobe: §13.6). Catalyst has none.

### 15.3 Product list (adds to §14.6)

| Slot or axis | Shopify | Catalyst | Adobe, additions |
|---|---|---|---|
| Card slots | image, second image on hover, title, vendor, rating, price, badge (sale or sold out). Horizon: swatches and an image carousel inside the card, both on by default | image, title, subtitle, price, badge, rating, inventory message, promotions, compare checkbox | image, name, price, an actions slot |
| Arrangement | Dawn: grid, with a carousel opt-in. Horizon: grid · carousel · editorial; on a collection, grid or organic | grid of 1–5 columns; a carousel; a list with a sticky heading beside it | grid on the list page; a scroll-snap row for recommendations |
| Card action | quick add: Dawn none · standard · bulk, default none; Horizon on by default | **none**; the whole card is a link | add to cart, or a link to the product page when options must be chosen; a wishlist toggle |
| Quick view | not found as such; quick add opens a modal | not found | not found |
| Paging | Horizon: infinite scroll, on by default | cursor pagination | pagination (§13.6) |
| Extras | — | **compare**: a card checkbox opens a bar fixed to the bottom of the viewport | an empty-results slot |

- **Card action has three values, not two:** none · add to cart · quick add (a modal with the
  purchase form). §14.6 recorded add to cart or none from Relume.
- **A separate quick view is still in no witness.** Shopify's quick add is the nearest, and it is a
  purchase form in a modal.
- **Arrangement gains editorial** (Shopify), beside grid and carousel.

### 15.4 Category filters (adds to §14.6)

| Slot or axis | Shopify | Catalyst | Adobe, additions |
|---|---|---|---|
| Placement | Dawn: horizontal · vertical · drawer, default horizontal. Horizon: horizontal or vertical | a sticky sidebar, an `aside` | a fixed rail beside the list, from 768 wide |
| Disclosure per facet | a `details` element: a popup in the horizontal bar, inline in the vertical one | accordion items | slots per facet and bucket |
| Mobile | a drawer (Horizon: a dialog, with a footer action that shows the count) | a dialog drawer from the end side | **an inline toggle**: a button with an active-count badge shows the facets in the column. Not an overlay |
| Sort | a select, on by default | a select | a sort container |
| Active chips | removable chips plus clear all | **not found**; one reset button | a selected-facets slot |
| Result count | a status region | inline in the page heading | a status line above the list |
| Facet kinds | list, price range, swatch, image | toggle group, range, rating, link group | — |
| Extras | Horizon: a grid density toggle | a compare bar | — |

- **Mobile overlay is not universal.** Relume puts a sheet on 5 of 6 (§14.6), and Shopify and
  Catalyst use a drawer, but Adobe shows the facets inline. So mobile filter disclosure is an axis:
  sheet or drawer · inline toggle.
- **Active chips now have three witnesses** (Relume, Shopify, Adobe), and one storefront without them
  (Catalyst). §14.6's "always present, 6 of 6" is a Relume finding.
- **Landmark: one witness.** Catalyst puts filters in an `aside`. Shopify's vertical filters are not an
  `aside`, and Adobe's rail is a plain container.

### 15.5 Cart (a family for the first time)

| Slot or axis | Shopify | Catalyst | Adobe |
|---|---|---|---|
| Kind | Dawn: drawer · page · **notification popup, the default**. Horizon: page or drawer, default page | **page only**; the header cart links to it | page, plus a mini cart panel from the header (§13.6) |
| Line slots | image, title, vendor, options, line properties, discounts, original and final price, unit price, stepper, remove; lines laid out as a table | image, title, options, price, stepper, remove, inventory messages, bundled items | list with 16 slots, mini cart 19, plus a table layout and a thumbnail grid |
| Summary | subtotal, discounts, estimated total, a tax and shipping note; Horizon: installments | label and value rows, total, checkout, a wallet buttons slot | an order summary with three slots: shipping estimate, coupons, gift cards |
| Discount code | Horizon: on by default, in an accordion, applied codes as chips. Dawn: not found | a form, applied codes as chips | a coupons slot |
| Shipping estimate | not found | country, region, city and postal code, then options | opt-in |
| Gift card | not found | a form and chips | a slot |
| Order note | off by default | not found | gift options per line and per order |
| Cross-sell | Horizon: a product list section under the cart. Dawn: one collection, only in an empty drawer | not found | **not in the block**; a recommendations block is authored onto the page |
| Arrangement | lines, then summary | lines beside a sticky summary | lines beside the summary |
| Empty state | heading and a continue button; Dawn adds a sign-in prompt | title, subtitle, a link | a slot of the list |
| Accelerated checkout | in the cart page summary; not in Dawn's drawer | wallet buttons in the summary | in payment methods, at checkout |

- **Kind: page · drawer · notification popup · panel.** Three witnesses. Only Shopify ships the
  popup, and makes it Dawn's default.
- **Every witness puts the summary beside or under the lines, never above.** The summary's own rows
  vary; subtotal and total are in all three.
- **Announced updates:** Shopify and Adobe announce a cart change through a polite status region.

### 15.6 Checkout and order summary

**Two of three storefronts do not own checkout.** Shopify's themes do not render checkout at all; they
place accelerated checkout buttons and installments messaging. Catalyst's checkout is a route that
redirects to BigCommerce's hosted checkout. Only Adobe's boilerplate composes one:

- **One page, not steps.** A main column holds sign-in or email, shipping address, a bill-to-shipping
  choice, delivery methods, payment methods, billing address, terms and place order. A side column
  holds the order summary (with shipping estimate, coupons and gift cards), gift options and the line
  list with an edit-cart link. On small screens the columns are flattened and **the line list moves to
  the top**, with no disclosure. Both columns are plain containers, not landmarks.
- **Methods** render as toggle buttons or radio buttons, a stated option.
- **Confirmation** replaces checkout in place: order header, status, shipping status and customer
  details in the main column; cost summary, products and a continue link in the side column.

**Order pages, two witnesses** (Shopify's themes delegate account pages to a platform element):

| Slot | Catalyst | Adobe |
|---|---|---|
| Orders list | number, total, status badge, a details link, the order's product cards; pagination; empty state | cards with an actions slot; options for a short view, search and a filter |
| Order details | status badge with four tones, date; per destination: address, shipments with tracking, lines; a side column with summary and payments | status, shipping status with a delivery timeline, products, customer details with a payment icon, cost summary; returns as a stepped flow |
| Account shell | a sidebar menu beside the content, in a `nav` | a sidebar of link rows; no `nav` landmark in its script |

- **Order summary is a side column in every reading:** Adobe's checkout and confirmation, Catalyst's
  cart and order details. On small screens Adobe moves the line list to the top, uncollapsed.
- **Checkout as a block family has one witness.** That may be the genre and not a gap: two of three
  storefronts leave checkout to the platform. Whether Prism3 recipes include checkout is a scope
  question for the owner, not an axis.

### 15.7 Navigation commerce tools (adds to §7.1, §13.2 and §14.2)

| Tool or axis | Shopify | Catalyst | Adobe, additions |
|---|---|---|---|
| Search | Dawn: a modal from a `details` element, predictive results on by default. Horizon: a dialog | a popover below the bar: products with image and price, and link groups; without a search action, a link to the search page | (§13.2) |
| Cart | an icon with a count; Horizon: opens the drawer, with a status region on the count | a link with a count, hidden at zero | (§13.2) |
| Account | a platform account element; Horizon: icon or text | a link | (§13.2) |
| Locale | **country or currency, and language, in the header**, on by default in both themes | **locale and currency dropdowns** | not in the header; footer only (§13.3) |
| Announcement bar | **a section above the header in both themes' default header group**: slides with links, optional rotation, a polite live region; no dismiss | a dismissible banner slot above the bar that remembers dismissal; **not wired in the stock header** | a session notice only (§13.2) |
| Logo position | Dawn: top or middle row, start or center. Horizon: **start · center · end**, default center | start, or center when links are centered | — |
| Disclosure | Dawn: dropdown · mega · drawer. Horizon: a mega panel in four content kinds (text, collection images, featured products, featured collections); a drawer on mobile | dropdowns, or a five-column mega panel; **a popover below the bar on mobile, not a drawer** | — |
| Sticky | Dawn: none · on scroll up · always · shrink the logo. Horizon: always · on scroll up · never; a transparent header option | hides on scroll down, pins on scroll up | — |

- **Search: four witnesses** (daisyUI, Adobe, Shopify, Catalyst). §14.8 had it empty in the captured
  kits; it is ordinary in storefronts.
- **Locale in the header: two witnesses** (Shopify, Catalyst). It was empty.
- **The two-tier bar: one wired witness**, Shopify's announcement section above the header; Catalyst
  ships the slot unwired. It was empty after four passes.
- **Logo at the end: one witness** (Horizon). It was empty.
- **Mega panel content** gains featured products and featured collections (Horizon), beside §14.2's
  grouped links, featured aside and promo strip.
- **Mobile disclosure gains a popover** (Catalyst), beside the drawer every Relume set uses (§14.2).
- **Behavior is readable here.** §14.10 said sticky cannot be read from metadata; code states it.
  §7.1's static · sticky gains a third value, on scroll up, with two witnesses (Shopify, Catalyst).

### 15.8 Footer commerce extras (adds to §7.2, §13.3 and §14.3)

| Slot | Shopify | Catalyst | Adobe, additions |
|---|---|---|---|
| Region or currency selector | Dawn: country and language selectors, on by default. Horizon: header only | not found | (§13.3) |
| Payment marks | Dawn: on by default. Horizon: a block, not in the default footer | **six card and wallet marks** in the bottom row | not found |
| Newsletter | on by default in both | a separate home-page section, not the footer | not found in code |
| Social | 9 networks (Dawn), 12 (Horizon) | 5 networks | not found in code |
| Shop follow button | Shopify's own, on by default in Dawn | — | — |
| Policy links | on by default | not found as a separate row | not found in code |
| App-store badges | not found | not found | not found |

- **Payment marks: two witnesses** (Shopify, Catalyst). Empty after four passes.
- **Region selector: two witnesses** (Adobe's store switcher, Shopify's selectors). Shopify places it
  in the footer and the header at once in Dawn.
- **App-store badges stay at one witness** (S, §14.3).

### 15.9 Witness counts after this pass

Witnesses, independent of each other. **Demand is separate and did not move:** the practice library
has no commerce (§6). Witness counts are not a gate (§10).

| Family or cell | After §14 | After §15 | Who |
|---|---|---|---|
| Product header | 2 | **4** | Relume, Adobe, Shopify, Catalyst |
| Product list | 3 | **5** | Relume, S, Adobe, Shopify, Catalyst |
| Category filters | 2 | **4** | Relume, Adobe, Shopify, Catalyst |
| Cart, as a family | 0 (Adobe's mini cart only) | **3** | Adobe, Shopify, Catalyst |
| Checkout, as a family | 0 | **1**; the other two delegate it | Adobe |
| Order summary and order pages | 0 | **2** | Adobe, Catalyst |
| Navigation: search | daisyUI, Adobe | **4** | adds Shopify, Catalyst |
| Navigation: cart with count | daisyUI, Adobe, S | **5** | adds Shopify, Catalyst |
| Navigation: account | daisyUI, Adobe, S | **5** | adds Shopify, Catalyst |
| Navigation: locale | 0 | **2** | Shopify, Catalyst |
| Navigation: announcement bar above the header | 0 | **1 wired**, 1 as an unwired slot | Shopify; Catalyst |
| Navigation: logo at the end | 0 | **1** | Shopify |
| Footer: region or currency selector | 1 | **2** | Adobe, Shopify |
| Footer: payment marks | 0 | **2** | Shopify, Catalyst |
| Footer: app-store badges | 1 | 1 | S |
| CTA: price, product or countdown | 0 | 0 for a CTA; see below | — |

**A product on a marketing page has one witness in section form.** Shopify ships a featured product
section with the product header's blocks (title, price, variant picker, quantity, buy buttons). That
is the use Adobe's guidance describes (§13.4), but it is a product section, not a CTA with a price.
A price or countdown in a CTA is still in no witness.

### 15.10 Inputs to §10, updated

The owner's order (option A) stands; this table only updates its inputs.

| Family | After the capture (§14.7) | After this pass | What moved |
|---|---|---|---|
| Navigation | 5 | 7 | Shopify, Catalyst. Commerce tools now have four or five witnesses each |
| Footer | 5 | 7 | Shopify, Catalyst. Payment marks and the region selector have two witnesses each |
| CTA | 3 | 3 | Neither storefront ships a CTA with a price |
| Sign-up and log-in | 4, plus daisyUI's form | 4, plus daisyUI's form | Not read |
| Commerce | product header 2, product list 3, filters 2 | product header 4, product list 5, filters 4; cart 3, checkout 1, order pages 2 | Shopify, Catalyst; Adobe's cart, checkout and order containers |
| Hero | 4 | 4 | Not read |

**Does anything in the §10 order point elsewhere?** One input moves. §10 held commerce until *"its
axes come from two witnesses"* and §14.7 found that condition *"closer but not met"*. The product
header, product list and filters now have four or five independent witnesses each, three of them
running code with readable landmarks. Tailwind Plus's names are still unread, but they were wanted as
a second witness, and there are now more. Navigation and footer still lead, and their commerce cells
are no longer the thin ones §10 warned about. **This pass does not reorder §10; that is the owner's
call.**

### 15.11 What this pass corrected

- **The two-tier bar, logo at the end and payment marks were vendor gaps, not genre gaps.** All three
  were empty after four passes, and Shopify fills each. That is §2's background-media lesson again:
  the kits read so far stood in for the genre.
- **Breadcrumbs are not a product-header invariant.** §14.6 found them on 9 of 9 in one witness;
  Shopify has none, and Adobe's live block has none.
- **Active chips and a mobile sheet are not universal on filters.** Catalyst has no chips and Adobe
  has no overlay (§15.4).
- **Card action is three-valued:** none, add to cart, quick add (§15.3).
- **Checkout is often not a storefront surface at all** (§15.6). The brief for this pass listed it as a
  family to witness; the open storefronts mostly hand it to the platform.
- **Adobe is not a new witness.** This pass's brief counted each of its three sources as one
  independent witness. Adobe was already one (§13), so its drop-ins add cells, not count.
- **Sticky behavior is readable from code**, unlike from the capture's metadata (§14.10).

### 15.12 Method notes and gaps

- **Code, not drawings.** Arrangement is read from settings, props and stylesheets, not from rendered
  pages. No storefront was run and no screenshot taken.
- **Shopify's defaults are recorded** because a default is a vendor's own statement of the common
  case. A setting that is off by default still counts as a value the witness ships.
- **Dawn and Horizon disagree in places** (cart popup, where locale sits, quick add's default).
  Both values stand under the one witness.
- **Catalyst's checkout and Shopify's checkout are hosted by each platform.** Their structure is not in
  the open code and was not read.
- **Adobe's docs pages** were read only to confirm the container lists match the declarations.
- **`github.com` served anonymous git reads this time** (§13.9 had it refused), so all three
  storefronts were read from their source repositories at a pinned commit.
- **Not read:** Adobe's personalization and B2B containers in depth, Shopify's other sections
  (blog, slideshow), any hero. Sign-up and log-in were not re-read.
- **The KB dual-agent run is still owed** (§12). This pass used one reader per source; the claims that correct earlier
  passes were then checked against the source a second time.

## 16. The sixth pass: a third commercial kit (F) (2026-12-02)

Captured read-only on 2026-12-02: a third commercial kit (F), a SaaS and dashboard kit. The owner
confirmed the same day that F comes from a different vendor than S, so **F is a new independent
witness**. After Relume and S, it is the third commercial kit read. The capture records counts and
structure, not markup, so landmarks and the content model stay where §8 left them. Names, file keys,
screenshots and copied text stay out of this repo (#693, 2026-11-25); only counts and structure are
recorded here.

### 16.1 What F holds, and what it counts as

| Family | F | Read for axes here |
|---|---|---|
| Navigation | 9 variants: 7 layouts and 2 navbar components | yes (§16.2) |
| Footer | 6 | yes (§16.3) |
| CTA | 20 frames: 10 layouts, each drawn text-left and image-left | yes (§16.4) |
| Sign-up and log-in | 10 pages and 2 modals | yes (§16.5) |
| Forms, blog, features, social proof | 12, 10, 14, 13 | counted only |
| Pricing | 10, all SaaS plan tables | counted only |
| Calendar | 5, plus dashboard pages | counted only |
| Hero | **none** | — |
| Commerce | **none** | — |

- **F adds nothing to commerce.** It has no product header, product list, filters, cart, checkout or
  order page. Its dashboard store and account cards carry a button that opens more detail, and no price, rating or
  add to cart: they are dashboard content, not commerce, and are not counted. It has no payment marks
  anywhere. Every commerce count in §15.9 stands.
- **F is not a hero witness.** It ships no hero family, so §10's hero count does not move. Like S's
  depth in Feature and Hero (§14.1), F's breadth in forms, features, social proof and pricing says what
  that vendor sells, not what the practice builds (§5).
- **F counts the mirror as variants.** Its 20 CTA frames are 10 layouts, each drawn twice. That is
  §6's shared mirror axis multiplied out into a variant count, which is the move §1 describes. Every
  CTA count below is out of 10.

### 16.2 Navigation (adds to §7.1, §13.2, §14.2 and §15.7)

**F, 9 variants:**

- **Search: 9 of 9.** An inline search box on desktop in all 9. On mobile, an icon button in 8 and a
  box inside the drawer in 1.
- **Other tools: none.** Cart, locale, command palette and notifications in 0 of 9. No desktop bar has
  an account tool; one mobile drawer has register and sign-in buttons.
- **Two-tier bar:** 0.
- **Logo position.** Desktop: center 5, start 4. Mobile: center 4, start 4, none 1. Where the logo is
  centered, the hamburger moves to the start.
- **Depth:** 1 in all 9, with no dropdown and no mega panel. **Mobile disclosure:** a drawer in all 9.
- **Container:** full width, 9 of 9. **Surface:** light, 9 of 9.

**What moves in §7.1:**

| Axis | Change | Witnesses |
|---|---|---|
| Tools group: search | **A real slot of the bar in a captured kit**, with a mobile form of its own: an inline box on desktop, an icon button (or a box in the drawer) on mobile | F. The storefronts already ship it (§15.7); Relume and S do not (§14.2) |
| Logo position | **Center leads in F** (5 of 9 on desktop), where Relume centers 1 of 22 and S none. Mobile adds a bar with no logo (1) | F, Relume, S, Shopify, Catalyst |
| Logo and menu button | A centered logo puts the hamburger at the start | F only |
| Account | Signed-out actions (register, sign in) inside the mobile drawer, not a bar tool. Not counted as the account tool | F only |

### 16.3 Footer (adds to §7.2, §13.3, §14.3 and §15.8)

| Slot or axis | F, 6 sets |
|---|---|
| Link columns | 4 labeled columns in 2 · an inline row of links in 2 · none in 2 |
| Brand block | 6 |
| Legal row | 5 of 6, on desktop |
| Newsletter | 2 |
| Social, as an icon row | 2 |
| Social, as a labeled link column | 2 |
| A CTA inside the footer | 1 |
| Contact details, app-store badges, region selector, payment marks | 0 |

- **Link columns** gains an inline row of links, beside P's ungrouped lists (§14.3).
- **The social split (§14.1) has a second witness.** F ships both forms, 2 sets each.
- **A CTA inside the footer** has two witnesses now (S, F).
- **No commerce cell moves.** The region selector and payment marks keep two witnesses each (§15.9),
  and none of them is a captured kit.

### 16.4 CTA (adds to §7.3, §13.4 and §14.4)

| Axis | F, 10 layouts |
|---|---|
| Action kind | form 4, each a single bare email field · buttons 6 |
| Media | image beside 10 · background image, background video, decorative pattern and image below 0 |
| Mirror | every layout drawn both ways: media at the end and media at the start |
| Extras | badge 3 · avatar stack, review card, stats pair, notice card and a video-trigger action 1 each |
| Price, product or countdown | 0 |

**What moves in §7.3:**

- **The single email field has two witnesses** (Relume 27 of 27, F 4 of 4). §14.4 called it a finding
  about Relume; with two witnesses it is a common pattern, still not a rule for the genre.
- **Mirror:** F draws §6's shared mirror axis as a start · end media mirror on every layout.
- **Extras:** adds a **notice card** and a **video-trigger action** (a button that plays a video, which
  is not a background video).
- **Still empty:** a price, a product or a countdown. F has none.

### 16.5 Sign-up and log-in (adds to §7.4, §13.5 and §14.5)

**F, 10 pages and 2 modals:**

| Slot or axis | F |
|---|---|
| Purpose | log in 4 · sign up 3 · forgot password 1 · one-time code 1 · set new password 1 |
| Container | page 10, bare · modal 2 (log in and register), each a boxed card |
| Provider buttons | 7 of 10 pages and both modals: every log-in and sign-up, and no recovery page |
| *"Or"* divider | 2 |
| Switch link | 6 pages and both modals |
| Remember me, with a forgot-password link | 3 pages and the log-in modal |
| Terms line | 0 |
| Fields | labeled 7 · bare 2 · a code input 1 |
| Media beside the form | 2 of 10, both a text-only panel (a checklist, a testimonial); no photo |
| Logo | 0 of 12 |

**What moves in §7.4:**

- **Purpose adds a recovery flow:** forgot password, a one-time code, set new password. Adobe ships
  forgot password and create password as blocks (§13.5); F draws the code step between them.
- **New slots:** a code input, a resend link, a back action, a password-strength meter with a reveal
  control, a password hint, and remember me with a forgot-password link. Like §14.5's slots, each is
  present or not.
- **Media kind adds a text-only panel**, beside image and testimonial carousel.
- **Logo position adds none.** F has no logo on any of its 12.
- **Container: the modal cell fills.** F's 2 modals are boxed cards and its pages are bare.
- **Fields:** labeled and bare both appear in F, the split §14.1 names.
- **Witnesses:** five independent (Relume, shadcn/ui, Adobe, S, F), plus daisyUI's form.

**The one-time code is half filled.** F's code input belongs to password reset, not to log-in. A code
as a way to log in is still in no witness.

### 16.6 What this pass corrected

- **Provider buttons are a slot of log-in and sign-up, not of every auth page.** §14.5 found them on
  all 17 of Relume's templates, and all 17 are log-in or sign-up. F has them on every log-in and sign-up
  and on none of its recovery pages. S has them on 5 of its 10, so even on log-in and sign-up they are
  common, not universal.
- **The auth logo is not centered by default.** S centers it on 9 of 10 (§14.5); F has none on any of
  its 12. The auth logo axis is center · none, both witnessed; start is
  the obvious third value, but no auth witness has it yet.
- **Search was a vendor gap in the captured kits, not a genre gap.** §14.2 and §14.8 recorded it in
  neither captured kit. F has it on all 9 bars. This is the lesson from §13.8 and §15.11 again.

### 16.7 What this pass agrees with

- **Depth.** Every F bar has one level, and no captured layout has a third interactive level (§14.9).
- **The CTA form is one email field** in both witnesses that ship CTA forms (§16.4).
- **The legal row is common, not universal.** F has it on 5 of 6, as S has it on 11 of 13 (§14.9).
- **Container is a shared axis.** F's boxed modal cards against its bare pages are the card and bare
  choice §13.5 and §14.1 found.
- **Mobile disclosure is a drawer**, as in every Relume set (§14.2). Catalyst's popover (§15.7) is
  still the one exception.

### 16.8 Inputs to §10, updated

The owner's order (option A) stands; this table only updates its inputs. For each of the four shell
and auth families, F is the third commercial kit after Relume and S.

| Family | After §15 (§15.10) | After this pass | What moved |
|---|---|---|---|
| Navigation | 7 | 8 | F. Search in a captured kit for the first time |
| Footer | 7 | 8 | F. No commerce cell moves |
| CTA | 3 | 4 | F. The single email form has two witnesses |
| Sign-up and log-in | 4, plus daisyUI's form | 5, plus daisyUI's form | F. The modal and a recovery flow |
| Commerce | product header 4, product list 5, filters 4; cart 3, checkout 1, order pages 2 | unchanged | F has no commerce |
| Hero | 4 | 4 | F has no hero |

**Does anything in the §10 order point elsewhere?** No new input does. §14.7 noted that sign-up and
log-in would come before commerce by breadth and by share kept. With five witnesses it now matches the
product list (five) and leads every other commerce family and CTA, which strengthens that note without
changing it. **This pass does not reorder §10; that is the owner's call.**

### 16.9 What §11 still asks for, and what is still empty

**From §11:** F is not a §11 request and answers none of the open ones. Still open: Relume's 27
ecommerce entries at mobile, the 14 navigation Mobile variants that were inferred, and Tailwind Plus's
names (§14.8).

**Cells F fills:**

- **Navigation search in a captured kit:** 9 of 9.
- **An auth modal in a captured layout:** 2 (log in and register, boxed cards).
- **An auth one-time code:** 1, a password-reset code, not log-in verification.

**Cells F leaves at 0, whose counts do not move:**

- **Navigation locale:** 0 in every captured kit. The two witnesses are storefronts (§15.7).
- **Navigation cart:** 0 in F. It has five witnesses, and S's dock is the only captured kit (§15.9).
- **Footer region selector and payment marks:** 0 in every captured kit, two witnesses each (§15.9).

**Still empty in every witness after six passes:**

- the command palette in a store header;
- a price, a product or a countdown in a CTA;
- a separate quick view;
- app-store badges beyond S;
- a one-time code used to log in, not to reset a password.

### 16.10 Method notes and gaps

- **F's independence rests on the owner's statement** (2026-12-02) that it comes from a different
  vendor than S. As with the practice library (§6), a kit's origin is a fact only the owner can give.
- **The mirrored CTAs are counted once each** (10 layouts, not 20 frames).
- **The dashboard cards are excluded from commerce by what they hold:** no price, rating or add to cart.
- **Counts and structure only.** No markup, so landmarks and the content model for every family stay
  where §8 and §12 left them. Navigation behavior (sticky or static) was not recorded.
- **F's other families** (forms, blog, features, social proof, pricing, calendar, dashboard pages) were
  counted, not read.
- **The KB dual-agent run is still owed** (§12).
- **Hero was not read.** F has none.

---

*Sources: Initium hero set (22 variants, screenshots, 2026-08-10); Relume category index
(fetched 2026-08-10); `adobe/aem-block-collection` and `aem.live/developer/block-collection`;
daisyUI and Cloudscape figures via `36` §2. Second pass, all read 2026-11-28: Initium registry index
(`app.initium.sh/r/registry.json`); Relume `relume.ai/components`, `/ecommerce-components` and
`/categories/{navbars,footers,cta-sections,banners,signup-login-pages,forms,contact-sections}`; daisyUI
`daisyui.com/components/{navbar,footer,hero,drawer,menu,fieldset}` and `daisyui.com/blueprint`; AEM
`aem.live/developer/{block-collection,markup-sections-blocks,component-model-definitions}`,
`aem.live/developer/block-collection/{header,footer,modal,search,breadcrumbs}`, and source from
`main--aem-block-collection--adobe.aem.live` (`blocks/{header,footer,hero,cards,columns,carousel}`,
`scripts/aem.js`, `scripts/scripts.js`); Tailwind Plus `tailwindcss.com/plus/ui-blocks` (login page
only); the practice's legacy template library, built from Relume's kit, as summarized by the owner (origin stated by the owner, 2026-11-28). Cross-refs: `13` §8, `14`, `27` Idea 2, `28`, `35`,
`36` §2 row 6, KB `09` §1.36, KB `components/section.md`, #693. Third pass, all read 2026-12-02: Adobe
Commerce storefront `experienceleague.adobe.com/en/tools/commerce-storefront/` — `blocks/`,
`merchants/blocks/{product-details,product-list-page,commerce-mini-cart,commerce-login,commerce-create-account}/`,
`dropins/product-details/` and `/containers/` (with `product-gallery/` and `product-options/`),
`dropins/product-discovery/` and `/containers/` (with `facets/` and `search-results/`),
`dropins/cart/containers/mini-cart/`, `setup/configuration/multistore-setup/` and
`boilerplate/universal-editor/`; source from `main--aem-boilerplate-commerce--hlxsites.aem.live`
(`blocks/header/header.js`, `blocks/footer/footer.js`); shadcn/ui `ui.shadcn.com/blocks`,
`ui.shadcn.com/r/styles/new-york-v4/registry.json` and the ten `login-0n` / `signup-0n` registry items;
daisyUI `daisyui.com/components/` and `/{filter,hover-gallery,rating,countdown,megamenu,card}/`; AEM
`aem.live/developer/block-collection` (re-read; membership unchanged) and the Core Components library index
`aemcomponents.dev` (CIF names only). Fourth pass, 2026-12-02: a read-only block capture of the practice's
template library, of Relume's kit and of a second commercial block kit (S), 209 structure records; names,
file keys and screenshots are kept out of this repo (#693, 2026-11-25). Owner decisions: #693 comments
7353807411 and 7353940676; `48` §3 and §8. Fifth pass, all read 2026-12-02, structure only, from source
at a pinned commit: Shopify Dawn (`github.com/Shopify/dawn`, commit `779b2830977d6c9ebc817422e09de21885c33217`)
— `sections/{main-product,featured-product,main-collection-product-grid,featured-collection,related-products,main-cart-items,main-cart-footer,cart-drawer,header,header-group.json,announcement-bar,footer,predictive-search}`,
`snippets/{facets,card-product,cart-drawer,cart-notification,price,product-media-modal}` and
`config/settings_schema.json`; Shopify Horizon (`github.com/Shopify/horizon`, commit
`c531fd5bb8904e7f871c308b15c64a7cb0de8e20`) — `sections/{product-information,product-list,main-collection,main-cart,header,header-group.json,header-announcements,footer,footer-utilities}`,
`blocks/{_product-media-gallery,variant-picker,buy-buttons,price,review,filters,product-card,_product-card,_header-menu}`,
`snippets/{cart-drawer,cart-summary,quick-add-modal,search-modal,header-actions}`, `templates/cart.json` and
`config/settings_schema.json`; BigCommerce Catalyst (`github.com/bigcommerce/catalyst`, commit
`2d6da562d6c9475f5d33b5801bd2fbd68cfb4d3d`) — `core/vibes/soul/sections/{product-detail,product-list,products-list-section,featured-product-carousel,featured-product-list,cart,order-list,order-details-section,header-section,footer}`,
`core/vibes/soul/primitives/{product-card,price-label,navigation,side-panel,compare-drawer}`,
`core/data-transformers/{product-options-transformer,facets-transformer}.ts`, `core/components/{header,footer}`
and `core/app/[locale]/(default)/{product/[slug],cart,checkout,account}`; Adobe's commerce boilerplate
(`github.com/hlxsites/aem-boilerplate-commerce`, commit `f1bf49a82bbd752b941cde19660f6ceae84ecf17`) —
`blocks/{product-details,product-list-page,product-recommendations,commerce-cart,commerce-mini-cart,commerce-checkout,commerce-checkout-success,commerce-account-sidebar,header,footer}`
and the container declarations under `scripts/__dropins__/storefront-{pdp,cart,checkout,order,account,product-discovery}/`;
and the container indexes at `experienceleague.adobe.com/en/tools/commerce-storefront/dropins/{cart,checkout,order,user-account}/containers/`.
Sixth pass, 2026-12-02: a read-only capture of a third commercial kit (F), a SaaS and dashboard kit
from a different vendor than S (the owner's confirmation, 2026-12-02); counts and structure only, with
names, file keys, screenshots and copied text kept out of this repo (#693, 2026-11-25).*
