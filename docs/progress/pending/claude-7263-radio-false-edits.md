## (2027-01-02) — The new disabled fill reaches a box or circle whose border was set by hand (#7263)

After #7213, 8 disabled Radio variants read as edited, and the list couldn't say which setting. They were edited: this
file's Radio had a hand-set 1px ring on all 60 (#6969), written down as a person's by an earlier update. An earlier check
listed none because an edit is listed only on a variant about to be written.

Two defects were real. The list could not name an edit a record holds as accepted, and it now names a plain number where
the plan binds a variable. And Keep held the new disabled fill back, since an update keeps edits by layer and the circle or
box is the variant's own frame. The fill is now written onto a kept frame that has no paint, on a variant stamped before
revision 147, the first that drew it, so a fill somebody took off later stays off. Executor revision 150, reaching no set:
every variant that needs the fill is already due.

Rejected: keeping edits setting by setting, which is the general answer and a much larger change to the builder.
