---
engine: minor
---
Component metadata. Each component page's Styles table now says which prop sets an axis that has no prop of its own name, such as `status` set by `validation` (#4529). `commonPartners` now lists every component that nests this one (#4526). Components that nest the focus ring no longer list a `focus-ring` color in their tokens; the ring takes its color from the nested Focus ring, as before (#4553).
