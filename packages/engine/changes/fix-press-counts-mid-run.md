---
engine: patch
---
A press on Stop, or on any control in the plugin's Updates drawer, counts when a progress message lands while it is down (#6502). The drawer rebuilt its buttons at each message, so a press that one landed in did nothing. It now redraws once the press ends. No token, component or generated file changes.
