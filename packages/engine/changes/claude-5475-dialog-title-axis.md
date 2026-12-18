---
engine: minor
---
Dialog in the design file has one Title property, `title`, `both`, `description` or `none`, in place of its show-title and description switches. Each value is drawn exactly, so with neither line shown the header holds only the close button, with no empty band beside it (#5475). The title's text property is named `↳ title text` in the panel, beside `↳ description text`, under the header switch. After the update, placed dialogs show `title: title` and keep the title typed into them. A placed dialog that had its description switched on, or its title switched off, shows `title` until a designer picks a value.
