## (2026-12-02) — Block survey fifth pass: open storefront code as commerce witnesses (#693)

Docs only: `docs/37-block-layout-axes.md` gains §15, short "moved" notes in §7, §10, §11 and §14.8, and the sources. No code, no schema, no gate.

**What was read.** Three open-source storefronts, structure only, each at a pinned commit: Shopify's Dawn and Horizon themes (one witness, one vendor), BigCommerce Catalyst, and the cart, checkout and order containers of Adobe's Commerce storefront. Shopify and Catalyst are new independent witnesses. Adobe was already one (§13), so its drop-ins add cells and no count; the lane brief counted it as new, and §15.11 records that as a correction.

**What moved.** Product header 2 → 4 witnesses, product list 3 → 5, filters 2 → 4. The cart is a family for the first time (3), the order pages too (2). Checkout has one witness, because two of the three storefronts hand it to the platform: whether Prism3 recipes include checkout is a scope question for the owner. Four cells empty after four passes now have witnesses: the announcement bar above the header, logo at the end, locale in the header, and payment marks. Breadcrumbs, filter chips and a mobile filter sheet turn out not to be universal, and card action has three values (none, add to cart, quick add).

**For the owner.** §15.10 does not reorder §10. It notes that commerce now meets the two-witness condition §10 set, without Tailwind Plus's names.

**Traps for whoever re-verifies.** Shopify's defaults differ between Dawn and Horizon (Dawn's default cart is a notification popup; Horizon dropped it), so a reading of one theme is not Shopify's answer. Adobe's breadcrumbs slot sits on a deprecated container the live block does not use. Adobe's checkout columns are plain containers, not `main` and `aside` landmarks, despite their class names. This branch merges the unmerged `claude/693-block-capture-fold` (#4800) with a normal merge, so its §14 is in the diff until #4800 lands.
