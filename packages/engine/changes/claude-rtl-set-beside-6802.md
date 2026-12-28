---
engine: patch
---
In the plugin, a new right-to-left set now lands to the left of its component (#6802), level with it and clear of everything else on the page. It could land far below, under a tall sheet. Usage and specs sheets run to the right and below, so they don't reach it. A set already in a file doesn't move when a component is added. A build no longer draws a usage sheet over a set someone has put beside the component: it says the set is there. An update still moves a set out of the way, as before. {{ENGINE_VERSION}}.
