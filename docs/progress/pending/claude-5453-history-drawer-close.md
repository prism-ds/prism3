## (2026-12-16) — History: the drawer-close half of Q5198.30 gets its own check (#5453)

Reading Q5198.30 A says an open receipt stays open "when the drawer closes or the tab changes". #5446 tests the tab change. Under a mutation that drops the receipt when the drawer closes, nothing caught it except #3150's 380px case (the #5446 review, comment 7771051836).

- **Section 5198-S5 gains a step:** open a receipt, close the drawer by the head's own control, open it again on History, and read the receipt, still open and the same run's. Then Escape steps back to the list as it read before the receipt opened (four runs once #5446's Q5198.36 step has landed one), which shows the receipt was open and not merely drawn. Light and dark at 1280, light at 380.
- **Mutation:** closing the drawer returns History to its list (`close()` gains `if (activity?.receiptOpen()) activity.back();`). The new arm `#5453 (Q5198.30) a receipt open when the drawer closes is still open …` then fails by name in all three themes, and nothing else in the section does.
- **Tests only**, no app code. #5446 merged while this was in CI; main is merged in, and the step sits after the section's last Escape arm, apart from #5446's two steps.
