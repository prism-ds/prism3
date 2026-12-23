---
engine: minor
---
The shadcn/ui and Tailwind themes give each font the token CSS's full fallback list (#5998): `"Source Sans 3", system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`, where they gave one generic name. A serif takes the serif list and a code font the monospace one, so a page whose font is slow or missing falls back to the same font from every web export. No name changes. The export guide and the `prism3-build-ui` skill now say that a web build from the token files adds its own fallback list, with the line to write.
