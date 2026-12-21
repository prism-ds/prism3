---
engine: minor
---
Button's `isInactive` and `disabled` prop rows reuse the do-line's definition (#4377, a follow-up to #4204 decision 2 a): `isInactive` is for a control the user can still unblock, such as Submit on an unfinished form, and stays focusable and says why; `disabled` is only for a control that doesn't apply right now, and still removes it from the tab order. The emitted Button pages and `components.ai.json` carry the new rows. No token, contract name or `CONTRACT_VERSION` moves.
