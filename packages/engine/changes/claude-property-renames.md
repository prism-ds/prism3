---
engine: minor
---
Figma property names and order follow one rule (#5577): a property that a switch or a variant shows starts with `↳ `,
and a switch's text is named for the switch. Field label's `↳ required marker` is now `↳ required text`. The text a
filled field shows is `entered text`, where it was `value`, on Text field, Textarea, Search field, Password field and
Card number field. Textarea's `count` is `↳ count`, Slider's `value text` and `range text` are `↳ value text` and
`↳ range text`, and Pagination.Item's `previous label` and `next label` are `↳ previous label` and `↳ next label`.
Banner's slot is `↳ body content`, where it was `richBody`, and `rich body` is Banner's last switch, so the slot sits
right under it. The slot's layer is named `body content`, without the arrow. An update renames each property in place, so every placed instance keeps its values. It does not
reorder an existing set, because Figma has no way to move a property. No code prop changes.
