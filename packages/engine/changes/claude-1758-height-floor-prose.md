---
engine: minor
---
Eleven component definitions now state that a control's height is a floor in code (#1758, owner decision A1): Button, Button.Destructive, Button.Neutral, ToggleButton, SignInButton, TextField, PasswordField, SearchField, CardNumberField, Counter and Pagination.Item. Each says its height is written as `min-block-size`, never `height`, so larger text or wider text spacing makes the control taller instead of clipping it. The line is in each definition's code-only notes. PasswordField's Show button now also sets `min-block-size: 0`, so Button's floor does not make the label row taller. No token name, prop or drawn size changes.
