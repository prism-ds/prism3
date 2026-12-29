## (2026-12-29) — Two tests for a tab nobody resized (#6864)

**What changed.** Tests only. The second review of #6869 found that `ownSizes` (`run-edits.ts`) could lose either condition that keeps an untouched
part from reading as resized, with every suite green: that its size differs from its component's, and that its side is fixed.

**Why both matter.** `tab-item` trades its height for a minimum height, so afterwards neither the tab nor its component binds one, and only those two
conditions are left to tell. Without the first, a tab Figma reads as fixed brings #6864 back for Tabs. Without the second, a tab whose words take two lines does.
