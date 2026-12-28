---
engine: patch
---
In the plugin, three cases in where right-to-left sets sit are fixed (#6815). A build no longer draws a usage sheet over a set somebody has put below its component; it says the set is there, and an update moves the set and draws the sheet. A component of somebody's own, far off on the page, no longer sends a new set out to it. And an update now moves only the right-to-left set that something grew over, not every one on the page. {{ENGINE_VERSION}}.
