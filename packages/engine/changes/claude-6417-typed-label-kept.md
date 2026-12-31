---
engine: patch
---
In the Figma plugin, an update keeps the words you typed over a component's label (#6417). In Figma that changes the default of the set's text property, and Update file put Prism3's words back without saying so. It now records each default it writes, keeps one that somebody changed, and names it in the check and the result. An on/off property's default is kept the same way. In a file from before this version, a default that isn't today's is kept too, and named as one Prism3 has no record of writing. To go back to Prism3's words, type them in. Where an update would remove the property that holds words you typed, as it does on a Toast, Banner or List item from before their nested Title, the component waits and its line says what to set back.
