---
engine: patch
---
The `prism3-rebind` consistency audit reads "phone" as a mobile word (#5433). A frame named "Orders / Phone" is mobile by its name, and it is the same page as "Orders / Desktop", so the pairing and page-to-page checks compare the two. Before, the two were separate pages and neither check compared them. The binding check also skips a paint at 0% opacity, as it already skipped a hidden one: an invisible stroke or fill is no longer reported as a raw color. No emitted artifact changes.
