---
engine: minor
---
The engine's main entry now exports the file-scan review model (#2075 S1: `reviewFromSeed`, `confirmPick`, `changePick`, `acceptAll`, `canUse`, `confirmedInput`, `checkDraft`, `reviewSidecar`, `reviewDesignMd` and their types), with `seedFromFacts`, `idFromName` (the draft's id from the scanned file's name), `requireFactsFormat` and the facts report types, so Studio and the plugin can draw the review screen. The `harness` entry adds `scanFileFacts` and `sourceFromSnapshot` for the surfaces' tests. The agent reference (`docs/public/reference/commands.json`) lists `scan-facts` as a command every build answers, no longer dev-only. No token, no emitted artifact and `CONTRACT_VERSION` move.
