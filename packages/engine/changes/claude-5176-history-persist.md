---
engine: patch
---
The Updates drawer's History tab now says it covers the current session only (#5176). History has held only the runs from the current plugin session since #4992 S4, and nothing writes it to the file, so a finished run is gone after the plugin closes. A line under the rows now says so, and the owner decides whether runs should persist. Plugin only; no committed artifact moves.
