---
engine: minor
---
TextField, PasswordField, SearchField, CardNumberField and Counter hug their height above a minimum (#1758, owner decision A1). Each control binds the variable it was fixed at as its Figma frame's minimum height, so larger text grows the box instead of spilling out of it. One line keeps its height at every size, density, status and field style. Counter's control binds its border weight side by side, and its ghost appearance takes none at the top and bottom, so its round buttons still set the row's height. Updating an existing file rebinds the height on every variant except one edited by hand, which is kept as it is. No token name or prop changes.
