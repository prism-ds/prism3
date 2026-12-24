---
engine: minor
---
Radio.Row and Radio.Group no longer point an optional choice to "a clearable Select", which doesn't exist: Select has no way to clear. They keep the "None" option, and say to save it as no answer when the data has no place for it. Select now says that no option is pre-selected unless a safe default exists, as Radio.Group does. Checkbox.Group says how to put "required" in a required group's name: visually hidden text in its label. Words only.
