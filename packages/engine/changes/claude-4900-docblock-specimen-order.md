---
engine: patch
---
Plugin: a usage panel drawn in the same run that builds `_Doc-block` shows its own component in its specimens (#4900). In a new file, the run that builds `_Doc-block` and the sets it is made from draws their waiting panels, Tag's first. On the host, a new instance of the template listed its Specimen property only from the next turn. So Tag's anatomy specimen kept the template's default Badge, and the run said "_Doc-block has no Specimen property". The waiting panels are now drawn once a new instance of the template lists that property, after handing the thread back to Figma for up to about half a second. No committed artifact moves.
