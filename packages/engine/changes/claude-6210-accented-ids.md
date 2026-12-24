---
engine: minor
---
A brand name with accents keeps its letters in the file names (#6210). `Ünï Cödé` exports as `uni-code`, and `Łódź` as `lodz`; they were `n-c-d` and `d`. Letters such as ø, ł, ß and æ are kept too, as `o`, `l`, `ss` and `ae`. The id comes from the name only when a brand is first read: a standard `design.md`, a file scan or a name typed in Studio. A saved brand keeps the id it has. A standard `design.md` with an accented name, built again, writes its files under the new name.
