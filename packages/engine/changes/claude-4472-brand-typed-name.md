---
engine: minor
---
A brand file takes one new optional field, `customModes[].brandName`: an added brand's name as it was typed, such as
"BrightCo & Sons". Studio and the plugin panel show it in the brand list, the brand menu and Update file, where no other
brand in the file shows that name; a brand whose own name is taken that way shows its short name. Figma, the
token files and code still use `brand`, and nothing generated changes.
