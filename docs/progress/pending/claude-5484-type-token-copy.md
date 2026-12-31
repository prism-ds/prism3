## (2026-12-30) — A Type token's name in the preview copies it (#5484)

**What changed.** On Type, pressing a token name in the preview (type sample, scale, font families and faces) copies it, as a color's name does (Q-CT23 A). No control is added to a settings row.

**Why / what a diff cannot show.** The chips keep the size they had: they take `.tpill` with a button reset, not the color chips' smaller `.sg-tp`, so the preview's tables do not reflow. Radius, shadow and layout token names stay as text: the decision names Type's.
