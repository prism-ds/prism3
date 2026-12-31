## (2026-12-30) — Narrowing the window keeps keyboard focus on the Theme tabs (#6592)

The narrow tier swaps the Theme tab row for a select. The tab that had focus was hidden, so focus fell to the body. The
frame now notes a focused tab (or the select) before it changes tier and moves focus to the control that replaces it, in
both directions. The preview head's own tabs and their menu are not covered; #6592 is about the area tabs.
