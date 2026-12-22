---
engine: minor
---
Plugin: the agent link's `restyle-text` can match a published library's text styles, named by key in `styleKeys` and imported with a timeout, each key reported in the result (#5366). `set-properties` and `swap-instances` now save their named version before they import a component by key, not after (#5333), and writes that overlap in one run save one version (#5332). The desktop bridge's `figma_run` lists `run-code` and `scan-facts` in its input schema (#5353); `run-code` is still refused by a release build.
