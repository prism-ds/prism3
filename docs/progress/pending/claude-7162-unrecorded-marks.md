## (2027-01-01) — Use Prism3's writes a variant with no record in one go, whatever is on a layer it drops (#7162)

**What was wrong.** A variant Prism3 has no record of, with a note on a layer the update drops or an icon there turned by hand, was left by the first update, which said it had changed while the update was running. The second one wrote it.

**The cause.** Overwrite takes only the marks its check listed, so that one put on during the run stays (#7117). The check can list nothing on a variant with no record (#7098), so a note that had been there all along read as new.

**What changed.** What is on every layer of such a variant, as the run's check reads it, counts as chosen over. A note put on after that still stays. It is no executor change.
