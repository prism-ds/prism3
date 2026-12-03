## (2026-12-02) — Block survey sixth pass: a third commercial kit as a witness (#693)

Docs only: `docs/37-block-layout-axes.md` gains §16, short "moved" notes in the status block, §7, §10, §11 and §14.8, and the sources. No code, no schema, no gate.

**What was read.** A read-only capture on 2026-12-02 of a third commercial kit (F), a SaaS and dashboard kit. The owner confirmed the same day that it comes from a different vendor than S, so it is a new independent witness. It stays unnamed, as #693's 2026-11-25 decision asks: counts and structure only.

**What moved.** Navigation, footer, CTA and sign-up and log-in each gain one witness (8, 8, 4 and 5). F is the first captured kit with search in the bar (9 of 9: an inline box on desktop, an icon on mobile). It fills the auth modal cell (2 boxed cards) and adds a recovery flow with a code step, a text-only media panel, and slots for a code input, resend link, back action, strength meter, password hint and remember me. Its CTA forms are each one email field, so that finding has two witnesses. **F adds nothing to commerce**: it has no product, list, filter, cart, checkout or order pages, and no payment marks. Its dashboard store cards have no price or add to cart, so they are not counted. It has no hero.

**Corrections.** Provider buttons belong to log-in and sign-up, not to every auth page: F has none on its recovery pages, and §14.5's "all 17" were all log-in or sign-up. The auth logo is not centered by default: S centers it on 9 of 10, and F has none on any of its 12.

**For the owner.** §16.8 does not reorder §10. Sign-up and log-in now has five witnesses, as many as the product list, which strengthens §14.7's note without changing it.

**Traps for whoever re-verifies.** F draws each CTA twice, text-left and image-left, so its 20 frames are 10 layouts; every CTA count is out of 10. F's one-time code resets a password and does not log the user in, so the log-in code cell is still empty. The one mobile drawer with register and sign-in buttons is not counted as an account tool. This branch merges the unmerged `claude/693-commerce-witnesses` (#4801), which already merges `claude/693-block-capture-fold` (#4800), with a normal merge. So §14 and §15 are in the diff until those land.
