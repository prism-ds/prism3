## (2026-12-23) — Navigation and content component notes no longer lead to a build that shuts people out (#6036, #6037, part of #6038)

**What changed.** The notes of Nav item, Steps, Step item, Tabs, Tab item, Pagination item, Breadcrumbs, the breadcrumb separator, Avatar, List, List item, Image, Focus ring and Icon that failed people when followed are reworded. Tabs, Step item, List item and Icon also gain their #6038 rules. The wording is DRAFT.

**Why / what a diff cannot show.** Each rule was built twice in Chromium, from the old words and from the new ones, then all together in one page: keyboard, 320×200 CSS px (1280×800 at 400% zoom), 200% text, forced colors and the accessibility tree. The assembled page found a fault the review didn't: an arrow key also scrolls the tab list by itself, so after wrapping to the first tab the browser pushes it out of view again. It shows only under load, about one run in six. Tabs now says to cancel that.

**What stays open, for the owner.** What Steps becomes on a narrow screen, whether the Tabs focus ring sits inside or outside the tab, and whether each Avatar status gets its own shape. The words say what must stay usable and pick none of them. Breadcrumbs' small-screen link reads the parent page's own title in code; the drawn "Parent page" is unchanged.

**Left to other PRs.** Segmented control's icon-only sentence: #6097 deletes it, because every option needs a label. Tab item's caption still says "fixed-height column": #5727 rewrites that line. The build rule beside it says the height is a minimum. #6036's row 12 is a color finding with no wording to change.
