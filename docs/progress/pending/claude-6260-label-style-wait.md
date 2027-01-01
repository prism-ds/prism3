## (2026-12-31) — Update file notices a size or an effect changed while it styles that label (#6260)

**What changed.** A text size, font or effect somebody sets on a layer while Update file waits on its own style write to that same layer is now kept, named in the result and counted by the next check. Before, everything a style can set was skipped after that write, so the next update reset it.

**How it tells.** Right before a style write, the layer's type and effects are read. After it, the layer has to hold the style Prism3 wrote, or the values it had where the write takes a style off or is refused. A size or an effect set by hand takes the style off in Figma, so it reads as somebody's. A text style write no longer excuses the effects, nor an effect style write the type.

**Tests.** Every wait inside a variant now also gets a size, a blur and a removed property link, and each of the four style writes has its own case. The links and the type were compared before with no test holding them.

**What it costs.** About twenty property reads for each style write, and none elsewhere.
