---
engine: patch
---
A rename in a component reaches its right-to-left set (#6529). When a component, a part, a property or a variant is renamed, Update file now carries it over to `rtl/<component>` and to the hidden parts it nests, as it already did for the left-to-right set: the set, its variants and its layers are renamed in place, and a placed copy keeps what was typed into it and what is in its slots. The rename ledger's functions (`partRenames`, `formerDefIds` and the rest) take a right-to-left set's name and answer in its own direction. A right-to-left set found under its component's earlier name is still read as Prism3's. No component with a right-to-left set has been renamed since the first one shipped, so no file changes today.
