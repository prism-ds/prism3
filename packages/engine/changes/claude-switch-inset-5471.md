---
engine: minor
---
The switch thumb clears the track's 1px border at the 16 and 24px tracks (#5471, owner decision of 2026-12-18). The inset on those two rungs is 2px, so the thumbs are 12 and 20px with a 1px gap, where they were 14 and 22px touching the border. The 32, 40 and 48px tracks are unchanged. The Slider disc reads the same thumb size, so its small disc is 20px at the default density (it was 22px) and 12px at the smallest. The former thumb sizes stay on the dimension grid, so no guaranteed token name moves and `CONTRACT_VERSION` is unchanged.
