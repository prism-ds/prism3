---
engine: minor
---
The Updates drawer's History is now kept in the file (#5176). Each finished run is written to the file as History draws it, with its verdict, time, steps, causes and results, and with the name of the person who ran it. The file keeps its last 20 runs. When the plugin opens, History shows them, so a run is still there after the plugin is closed and reopened, and anyone else who opens the file sees the same History. A record that can't be read is dropped and History starts again. The plugin now asks Figma for the signed-in user's name to say who ran each run. Plugin only; no committed artifact moves.
