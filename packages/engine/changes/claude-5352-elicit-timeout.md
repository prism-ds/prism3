---
engine: minor
---
The Figma bridge tells a question nobody answered apart from one it couldn't put (#5352). When the wait for an overwrite or prune question runs out, `figma_run` now says no one answered within the wait (10 minutes by default), that nothing was sent, and that the question may show only on the machine the session runs on. Before, it said the person couldn't be asked. An error that keeps the question from being put still says that. The bridge already withdrew a timed-out question with the protocol's cancel notification; the suite now holds it.
