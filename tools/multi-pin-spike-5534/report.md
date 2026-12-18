# Spike #5534: more than one pin per palette

## 1. L* check and the Univers targets against Prism3 steps
- #C1C1C1: L* 78.07 → target 80 → weight 200 (article: 78.07, 80, 200).
- Today's base placement, autoPlaceStep (even OKLCH L 0.975→0.16): #C1C1C1 (OKLCH L 0.811) → step 200.

| Univers target L* | weight | Prism3 step | generated L*: neutral | blue #0057B8 | yellow #F2C500 | even-L autoPlace window (L*, grey) |
|---|---|---|---|---|---|---|
| 100 | 000 | none (palette.white) | — | — | — | — |
| 97.5 | 025 | 025 | 97.2 | 97.1 | 97.1 | 94.8–100.0 |
| 95 | 050 | 050 | 92.3 | 92.4 | 91.9 | 89.9–94.4 |
| 90 | 100 | 100 | 87.7 | 87.6 | 86.8 | 84.9–89.5 |
| 85 | 150 | 150 | 82.7 | 82.9 | 81.2 | 79.9–84.6 |
| 80 | 200 | 200 | 78.0 | 78.0 | 76.8 | 74.8–79.5 |
| 75 | 250 | 250 | 73.2 | 73.2 | 72.3 | 70.0–74.4 |
| 70 | 300 | 300 | 68.4 | 68.7 | 67.5 | 65.1–69.6 |
| 65 | 350 | 350 | 63.8 | 63.8 | 62.9 | 59.8–64.7 |
| 60 | 400 | 400 | 58.9 | 58.8 | 58.6 | 55.1–59.4 |
| 55 | 450 | 450 | 54.2 | 54.3 | 53.9 | 50.0–54.8 |
| 50 | 500 | 500 | 49.4 | 49.2 | 49.5 | 45.2–49.6 |
| 45 | 550 | 550 | 44.2 | 44.0 | 44.2 | 39.9–44.8 |
| 40 | 600 | 600 | 38.9 | 38.3 | 38.8 | 35.3–39.5 |
| 35 | 650 | 650 | 33.9 | 33.5 | 33.7 | 30.2–34.9 |
| 30 | 700 | 700 | 28.7 | 28.4 | 28.5 | 25.3–29.7 |
| 25 | 750 | 750 | 23.4 | 23.0 | 23.4 | 20.3–24.9 |
| 20 | 800 | 800 | 18.3 | 17.8 | 18.3 | 15.2–19.9 |
| 15 | 850 | 850 | 13.1 | 12.6 | 13.0 | 10.3–14.7 |
| 10 | 900 | 900 | 7.7 | 7.5 | 7.9 | 5.5–9.8 |
| 5 | 950 | 950 | 3.6 | 3.8 | 3.8 | 0.0–5.1 |
| 0 | 999 | none (palette.black) | — | — | — | — |

Over an 18×18×18 sRGB grid (5832 colors): the L* snap and today's autoPlaceStep pick the same step for 2392 (41.0%), one step apart for 3157, two or more for 270; 5 snap to white (000) and 8 to black (999).

## Greys, warm and cool undertones (neutral palette)

| pin | hex | OKLCH L, C, h | L* | rule T: Univers target → step | rule R: nearest ramp step | today autoPlace | Δh° vs base | ΔH (OKLab) | off-family ΔE00 |
|---|---|---|---|---|---|---|---|---|---|
| base | #767676 | 0.566, 0.000, 0.0 | 49.64 | 50 → 500 | 500 | 500 | — | — | — |
| extra1 | #EDEAE4 | 0.938, 0.009, 84.6 | 92.77 | 95 → 050 | 050 | 050 | 84.6 | 0.000 | 3.0 |
| extra2 | #B5B9BF | 0.784, 0.010, 258.3 | 75.00 | 75 → 250 | 250 | 200 | 101.7 | 0.000 | 3.3 |
| extra3 | #3E3A35 | 0.351, 0.010, 73.6 | 24.66 | 25 → 750 | 750 | 750 | 73.6 | 0.000 | 3.6 |
| extra4 | #1F2328 | 0.254, 0.011, 254.0 | 13.51 | 15 → 850 | 850 | 850 | 106.0 | 0.000 | 3.7 |

Base only: contracts all pass; min adjacent ΔE00 2.47 (900/950). Matches the engine's own generateRamp: yes, byte-identical.

### 1 extra pin

| pin | step | reading A: ΔL* vs unpinned step | ΔE00 pin vs unpinned step (reading B error) | neighbours ΔL* (−1 / +1) |
|---|---|---|---|---|
| #EDEAE4 | 050 | 0.43 | 3.05 | 0.00 / 0.35 |

Steps moved (not pinned): 100 +0.4, 150 +0.4, 200 +0.4, 250 +0.4, 300 +0.4, 400 +0.4. Min adjacent ΔE00 2.47 (900/950). New contract failures: none.

Ramp: 025 #f7f7f7 · **050 #edeae4** · 100 #dddddd · 150 #cfcfcf · 200 #c2c2c2 · 250 #b5b5b5 · 300 #a8a8a8 · 350 #9b9b9b · 400 #8f8f8f · 450 #828282 · **500 #767676** · 550 #696969 · 600 #5c5c5c · 650 #505050 · 700 #444444 · 750 #383838 · 800 #2d2d2d · 850 #222222 · 900 #171717 · 950 #0d0d0d

- rule R (nearest ramp step): steps 500, 050; pin ΔL* vs its unpinned step 0.43; largest unpinned-step shift 0.38 L*; accepted; new contract failures: none.
- rule T for base and extras (base re-placed by L*): steps 500, 050; pin ΔL* vs its unpinned step 0.43; largest unpinned-step shift 0.38 L*; accepted; new contract failures: none.

### 2 extra pins

| pin | step | reading A: ΔL* vs unpinned step | ΔE00 pin vs unpinned step (reading B error) | neighbours ΔL* (−1 / +1) |
|---|---|---|---|---|
| #EDEAE4 | 050 | 0.43 | 3.05 | 0.00 / 0.71 |
| #B5B9BF | 250 | 1.69 | 3.50 | 1.45 / 1.49 |

Steps moved (not pinned): 100 +0.7, 150 +1.1, 200 +1.5, 300 +1.5, 350 +0.8, 400 +0.8, 450 +0.4. Min adjacent ΔE00 2.47 (900/950). New contract failures: none.

Ramp: 025 #f7f7f7 · **050 #edeae4** · 100 #dedede · 150 #d1d1d1 · 200 #c5c5c5 · **250 #b5b9bf** · 300 #ababab · 350 #9d9d9d · 400 #909090 · 450 #838383 · **500 #767676** · 550 #696969 · 600 #5c5c5c · 650 #505050 · 700 #444444 · 750 #383838 · 800 #2d2d2d · 850 #222222 · 900 #171717 · 950 #0d0d0d

- rule R (nearest ramp step): steps 500, 050, 250; pin ΔL* vs its unpinned step 0.43, 1.69; largest unpinned-step shift 1.49 L*; accepted; new contract failures: none.
- rule T for base and extras (base re-placed by L*): steps 500, 050, 250; pin ΔL* vs its unpinned step 0.43, 1.69; largest unpinned-step shift 1.49 L*; accepted; new contract failures: none.

### 3 extra pins

| pin | step | reading A: ΔL* vs unpinned step | ΔE00 pin vs unpinned step (reading B error) | neighbours ΔL* (−1 / +1) |
|---|---|---|---|---|
| #EDEAE4 | 050 | 0.43 | 3.05 | 0.00 / 0.71 |
| #B5B9BF | 250 | 1.69 | 3.50 | 1.45 / 1.49 |
| #3E3A35 | 750 | 1.14 | 3.65 | 0.87 / 0.47 |

Steps moved (not pinned): 100 +0.7, 150 +1.1, 200 +1.5, 300 +1.5, 350 +0.8, 400 +0.8, 450 +0.4, 550 +0.4, 600 +0.4, 650 +0.8, 700 +0.9, 800 +0.5, 850 +0.5, 900 +0.5. Min adjacent ΔE00 2.78 (900/950). New contract failures: none.

Ramp: 025 #f7f7f7 · **050 #edeae4** · 100 #dedede · 150 #d1d1d1 · 200 #c5c5c5 · **250 #b5b9bf** · 300 #ababab · 350 #9d9d9d · 400 #909090 · 450 #838383 · **500 #767676** · 550 #6a6a6a · 600 #5d5d5d · 650 #525252 · 700 #464646 · **750 #3e3a35** · 800 #2e2e2e · 850 #232323 · 900 #181818 · 950 #0d0d0d

- rule R (nearest ramp step): steps 500, 050, 250, 750; pin ΔL* vs its unpinned step 0.43, 1.69, 1.14; largest unpinned-step shift 1.49 L*; accepted; new contract failures: none.
- rule T for base and extras (base re-placed by L*): steps 500, 050, 250, 750; pin ΔL* vs its unpinned step 0.43, 1.69, 1.14; largest unpinned-step shift 1.49 L*; accepted; new contract failures: none.

### 4 extra pins
Refused (DRAFT messages):
- `cap` neutral: 4 additional colors, and a palette takes at most 3 beside its base. Remove 1, or make one its own palette.

## Five blues

| pin | hex | OKLCH L, C, h | L* | rule T: Univers target → step | rule R: nearest ramp step | today autoPlace | Δh° vs base | ΔH (OKLab) | off-family ΔE00 |
|---|---|---|---|---|---|---|---|---|---|
| base | #0057B8 | 0.474, 0.169, 257.2 | 38.33 | 40 → 600 | 600 | 600 | — | — | — |
| extra1 | #D6E6F7 | 0.918, 0.029, 249.8 | 90.60 | 90 → 100 | 050 | 050 | 7.4 | 0.009 | 3.2 |
| extra2 | #5B9BE0 | 0.676, 0.122, 251.7 | 62.55 | 65 → 350 | 350 | 350 | 5.5 | 0.014 | 4.5 |
| extra3 | #003B7A | 0.359, 0.121, 255.5 | 25.36 | 25 → 750 | 750 | 700 | 1.6 | 0.004 | 1.2 |
| extra4 | #1A2F5A | 0.313, 0.082, 262.9 | 20.01 | 20 → 800 | 800 | 750 | 5.8 | 0.012 | 3.5 |

Base only: contracts all pass; min adjacent ΔE00 3.24 (025/050). Matches the engine's own generateRamp: yes, byte-identical.

### 1 extra pin

| pin | step | reading A: ΔL* vs unpinned step | ΔE00 pin vs unpinned step (reading B error) | neighbours ΔL* (−1 / +1) |
|---|---|---|---|---|
| #D6E6F7 | 100 | 2.89 | 2.54 | 1.45 / 2.55 |

Steps moved (not pinned): 050 +1.4, 150 +2.6, 200 +2.2, 250 +1.9, 300 +1.2, 350 +1.1, 400 +0.8, 450 +0.4. Min adjacent ΔE00 2.21 (025/050). New contract failures: none.

Ramp: 025 #f3f7fd · 050 #e8eef6 · **100 #d6e6f7** · 150 #cad7e9 · 200 #b7c9e2 · 250 #a4bbdc · 300 #90add7 · 350 #7da0d1 · 400 #6992cc · 450 #5584c7 · 500 #4076c2 · 550 #2767bd · **600 #0057b8** · 650 #004ba1 · 700 #00408b · 750 #003475 · 800 #002a60 · 850 #001f4b · 900 #001538 · 950 #000c26

- rule R (nearest ramp step): steps 600, 050; pin ΔL* vs its unpinned step -1.82; largest unpinned-step shift 1.79 L*; accepted; new contract failures: 550 on 050: 4.39 (needs 4.5).
- rule T for base and extras (base re-placed by L*): steps 600, 100; pin ΔL* vs its unpinned step 2.89; largest unpinned-step shift 2.55 L*; accepted; new contract failures: none.

### 2 extra pins

| pin | step | reading A: ΔL* vs unpinned step | ΔE00 pin vs unpinned step (reading B error) | neighbours ΔL* (−1 / +1) |
|---|---|---|---|---|
| #D6E6F7 | 100 | 2.89 | 2.54 | 1.45 / 1.87 |
| #5B9BE0 | 350 | -1.40 | 5.05 | -0.70 / -1.05 |

Steps moved (not pinned): 050 +1.4, 150 +1.9, 200 +1.1, 250 +0.3, 300 -0.7, 400 -1.1, 450 -0.4. Min adjacent ΔE00 2.21 (025/050). New contract failures: none.

Ramp: 025 #f3f7fd · 050 #e8eef6 · **100 #d6e6f7** · 150 #c8d5e8 · 200 #b3c6e1 · 250 #9eb7da · 300 #89a8d4 · **350 #5b9be0** · 400 #628dcb · 450 #5182c6 · 500 #4076c2 · 550 #2767bd · **600 #0057b8** · 650 #004ba1 · 700 #00408b · 750 #003475 · 800 #002a60 · 850 #001f4b · 900 #001538 · 950 #000c26

- rule R (nearest ramp step): steps 600, 050, 350; pin ΔL* vs its unpinned step -1.82, -1.40; largest unpinned-step shift 1.85 L*; accepted; new contract failures: 550 on 050: 4.39 (needs 4.5).
- rule T for base and extras (base re-placed by L*): steps 600, 100, 350; pin ΔL* vs its unpinned step 2.89, -1.40; largest unpinned-step shift 1.87 L*; accepted; new contract failures: none.

### 3 extra pins

| pin | step | reading A: ΔL* vs unpinned step | ΔE00 pin vs unpinned step (reading B error) | neighbours ΔL* (−1 / +1) |
|---|---|---|---|---|
| #D6E6F7 | 100 | 2.89 | 2.54 | 1.45 / 1.87 |
| #5B9BE0 | 350 | -1.40 | 5.05 | -0.70 / -1.05 |
| #003B7A | 750 | 2.57 | 2.44 | 1.36 / 1.54 |

Steps moved (not pinned): 050 +1.4, 150 +1.9, 200 +1.1, 250 +0.3, 300 -0.7, 400 -1.1, 450 -0.4, 650 +0.8, 700 +1.4, 800 +1.5, 850 +1.4, 900 +0.5. Min adjacent ΔE00 2.21 (025/050). New contract failures: none.

Ramp: 025 #f3f7fd · 050 #e8eef6 · **100 #d6e6f7** · 150 #c8d5e8 · 200 #b3c6e1 · 250 #9eb7da · 300 #89a8d4 · **350 #5b9be0** · 400 #628dcb · 450 #5182c6 · 500 #4076c2 · 550 #2767bd · **600 #0057b8** · 650 #004da4 · 700 #004391 · **750 #003b7a** · 800 #002d67 · 850 #002250 · 900 #00163a · 950 #000c26

- rule R (nearest ramp step): steps 600, 050, 350, 750; pin ΔL* vs its unpinned step -1.82, -1.40, 2.57; largest unpinned-step shift 1.85 L*; accepted; new contract failures: 550 on 050: 4.39 (needs 4.5).
- rule T for base and extras (base re-placed by L*): steps 600, 100, 350, 750; pin ΔL* vs its unpinned step 2.89, -1.40, 2.57; largest unpinned-step shift 1.87 L*; accepted; new contract failures: none.

### 4 extra pins
Refused (DRAFT messages):
- `cap` primary: 4 additional colors, and a palette takes at most 3 beside its base. Remove 1, or make one its own palette.

## Genome-style example: a base plus three similar-hue extras

| pin | hex | OKLCH L, C, h | L* | rule T: Univers target → step | rule R: nearest ramp step | today autoPlace | Δh° vs base | ΔH (OKLab) | off-family ΔE00 |
|---|---|---|---|---|---|---|---|---|---|
| base | #D6002A | 0.553, 0.223, 23.4 | 44.90 | 45 → 550 | 500 | 500 | — | — | — |
| extra1 | #FAD2D8 | 0.899, 0.045, 7.9 | 87.67 | 90 → 100 | 100 | 100 | 15.5 | 0.027 | 4.9 |
| extra2 | #F0687D | 0.690, 0.168, 13.1 | 61.58 | 60 → 400 | 350 | 350 | 10.3 | 0.035 | 6.8 |
| extra3 | #8A0019 | 0.400, 0.161, 22.8 | 28.05 | 30 → 700 | 700 | 650 | 0.6 | 0.002 | 0.6 |
| extra4 | #5C0011 | 0.300, 0.121, 20.7 | 17.07 | 15 → 850 | 800 | 800 | 2.7 | 0.008 | 1.5 |

Base only: contracts 500 pivot: 5.39 on white, 3.89 on black (needs 4.5 on both); min adjacent ΔE00 3.92 (700/750). Matches the engine's own generateRamp: yes, byte-identical.

### 1 extra pin

| pin | step | reading A: ΔL* vs unpinned step | ΔE00 pin vs unpinned step (reading B error) | neighbours ΔL* (−1 / +1) |
|---|---|---|---|---|
| #FAD2D8 | 100 | 0.84 | 4.35 | 0.38 / 0.81 |

Steps moved (not pinned): 050 +0.4, 150 +0.8, 200 +0.8, 250 +0.5, 300 +0.7, 350 +0.6, 400 +0.3, 450 +0.1. Min adjacent ΔE00 3.92 (700/750). New contract failures: none.

Ramp: 025 #fef4f3 · 050 #f8e5e4 · **100 #fad2d8** · 150 #f0c3c0 · 200 #edb0ac · 250 #ea9c97 · 300 #e78883 · 350 #e4726e · 400 #e05959 · 450 #db3c43 · **500 #d6002a** · 550 #c00024 · 600 #aa001f · 650 #95001a · 700 #800015 · 750 #6c0010 · 800 #58000b · 850 #460007 · 900 #340004 · 950 #230002

- rule R (nearest ramp step): steps 500, 100; pin ΔL* vs its unpinned step 0.84; largest unpinned-step shift 0.81 L*; accepted; new contract failures: none.
- rule T for base and extras (base re-placed by L*): steps 550, 100; pin ΔL* vs its unpinned step -0.07; largest unpinned-step shift 0.25 L*; accepted; new contract failures: none.

### 2 extra pins

| pin | step | reading A: ΔL* vs unpinned step | ΔE00 pin vs unpinned step (reading B error) | neighbours ΔL* (−1 / +1) |
|---|---|---|---|---|
| #FAD2D8 | 100 | 0.84 | 4.35 | 0.38 / 1.94 |
| #F0687D | 400 | 6.12 | 8.83 | 5.68 / 3.36 |

Steps moved (not pinned): 050 +0.4, 150 +1.9, 200 +2.7, 250 +3.7, 300 +4.9, 350 +5.7, 450 +3.4. Min adjacent ΔE00 3.92 (700/750). New contract failures: none.

Ramp: 025 #fef4f3 · 050 #f8e5e4 · **100 #fad2d8** · 150 #f1c7c3 · 200 #eeb7b3 · 250 #eca8a3 · 300 #ea9893 · 350 #e78782 · **400 #f0687d** · 450 #de4e50 · **500 #d6002a** · 550 #c00024 · 600 #aa001f · 650 #95001a · 700 #800015 · 750 #6c0010 · 800 #58000b · 850 #460007 · 900 #340004 · 950 #230002

- rule R (nearest ramp step): steps 500, 100, 350; pin ΔL* vs its unpinned step 0.84, 0.79; largest unpinned-step shift 1.30 L*; accepted; new contract failures: none.
- rule T for base and extras (base re-placed by L*): steps 550, 100, 400; pin ΔL* vs its unpinned step -0.07, 2.39; largest unpinned-step shift 2.41 L*; accepted; new contract failures: none.

### 3 extra pins

| pin | step | reading A: ΔL* vs unpinned step | ΔE00 pin vs unpinned step (reading B error) | neighbours ΔL* (−1 / +1) |
|---|---|---|---|---|
| #FAD2D8 | 100 | 0.84 | 4.35 | 0.38 / 1.94 |
| #F0687D | 400 | 6.12 | 8.83 | 5.68 / 3.36 |
| #8A0019 | 700 | 2.35 | 1.97 | 1.82 / 1.92 |

Steps moved (not pinned): 050 +0.4, 150 +1.9, 200 +2.7, 250 +3.7, 300 +4.9, 350 +5.7, 450 +3.4, 550 +0.7, 600 +1.1, 650 +1.8, 750 +1.9, 800 +1.5, 850 +0.8, 900 +0.2. Min adjacent ΔE00 3.56 (600/650). New contract failures: none.

Ramp: 025 #fef4f3 · 050 #f8e5e4 · **100 #fad2d8** · 150 #f1c7c3 · 200 #eeb7b3 · 250 #eca8a3 · 300 #ea9893 · 350 #e78782 · **400 #f0687d** · 450 #de4e50 · **500 #d6002a** · 550 #c30025 · 600 #af0020 · 650 #9d001c · **700 #8a0019** · 750 #740012 · 800 #5e000c · 850 #490007 · 900 #350004 · 950 #230002

- rule R (nearest ramp step): steps 500, 100, 350, 700; pin ΔL* vs its unpinned step 0.84, 0.79, 2.35; largest unpinned-step shift 1.92 L*; accepted; new contract failures: none.
- rule T for base and extras (base re-placed by L*): steps 550, 100, 400, 700; pin ΔL* vs its unpinned step -0.07, 2.39, -0.67; largest unpinned-step shift 2.41 L*; accepted; new contract failures: none.

### 4 extra pins
Refused (DRAFT messages):
- `cap` primary: 4 additional colors, and a palette takes at most 3 beside its base. Remove 1, or make one its own palette.

## 4. Failure cases, provoked
- **hue too far: an orange in a blue palette** (#0057B8, #F28C28): `hue`; built ramp: no new contract failure.
  - primary: #F28C28 is too far from the palette's hue to place (ΔE 43.0 from the palette's own color at that lightness; the limit is 10). Add it as its own palette instead.
- **hue too far: a teal in a blue palette** (#0057B8, #00A3A1): `hue`; built ramp: no new contract failure.
  - primary: #00A3A1 is too far from the palette's hue to place (ΔE 24.9 from the palette's own color at that lightness; the limit is 10). Add it as its own palette instead.
- **two pins want the same step** (#0057B8, #6FA8DC, #73A5E0): `same-step`; built ramp: no new contract failure.
  - primary: #6FA8DC and #73A5E0 both land on step 350 (L* 66.9 and 66.5). Keep one, or move one to a lighter or darker color.
- **a pin collides with the base** (#0057B8, #0A5BB5): `same-step`; built ramp: no new contract failure.
  - primary: #0057B8 and #0A5BB5 both land on step 600 (L* 38.3 and 39.4). Keep one, or move one to a lighter or darker color.
- **a pin on 500 that breaks the pivot** (#0057B8, #4B7BBE): `role-500`; built ramp: 500 pivot: 4.31 on white, 4.88 on black (needs 4.5 on both); 550 on 050: 4.49 (needs 4.5).
  - primary: #4B7BBE lands on step 500, which must read at 4.5:1 on both white and black; it reads 4.31 on white and 4.88 on black. Use a color between L* 48.9 and 49.9 for 500, or one that lands on 450 or 550.
- **base placed by today's rule, extra by L*: order break** (#D6002A, #DC1030): `order`; built ramp: monotonic: 550 lighter than 500; 550 on 050: 4.12 (needs 4.5).
  - primary: #DC1030 at step 550 is not darker than #D6002A at step 500, so the steps would run out of order.
- **a pin on 500 inside the pivot window** (#0057B8, #5577A8): accepted; built ramp: no new contract failure.
- **a pin that snaps to white** (#767676, #FEFEFE): `no-step`; built ramp: no new contract failure.
  - neutral: #FEFEFE (L* 99.7) is closest to white (000), which is not a palette step. Use the palette's 025 or pick a darker color.
- **a pin that snaps to black** (#767676, #050505): `no-step`; built ramp: no new contract failure.
  - neutral: #050505 (L* 1.4) is closest to black (999), which is not a palette step. Use the palette's 950 or pick a lighter color.
- **more than the cap** (#0057B8, #D6E6F7, #5B9BE0, #003B7A, #1A2F5A): `cap`; built ramp: no new contract failure.
  - primary: 4 additional colors, and a palette takes at most 3 beside its base. Remove 1, or make one its own palette.
- **out-of-gamut chroma** (oklch 0.600 0.300 255, authored in OKLCH): inGamut false; sRGB shows at most 0.198. A hex pin is always in gamut, so this case exists only for OKLCH input.
- **order break between two pins** (L* and OKLCH L disagree near a target boundary): #707078 (L* 47.48, OKLCH L 0.548, step 550) and #787248 (L* 47.62, OKLCH L 0.547, step 500).
- The 500 pivot window is luminance 0.175–0.183, which is L* 48.88–49.90. A pin snaps to 500 for L* 47.5–52.5, so 20.3% of the 500 snap band keeps the pivot.

## Hue threshold data: off-family ΔE00 as a pin (the palette's own color at OKLCH L +0.08) rotates away from the base hue
| base | Δh 5° | 10° | 15° | 20° | 30° | 45° | 60° |
|---|---|---|---|---|---|---|---|
| #0057B8 (C 0.169) | 2.3 | 4.7 | 7.0 | 9.0 | 13.3 | 19.3 | 24.8 |
| #D6002A (C 0.223) | 3.7 | 7.5 | 11.6 | 15.7 | 22.2 | 29.0 | 35.7 |
| #2E7D32 (C 0.135) | 2.3 | 4.2 | 6.2 | 8.1 | 12.3 | 18.5 | 25.5 |
| #F2C500 (C 0.172) | 1.5 | 2.9 | 5.0 | 6.6 | 9.4 | 13.3 | 16.8 |
| #767676 (C 0.000) | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| #8A8178 (C 0.017) | 0.5 | 0.9 | 0.9 | 2.2 | 2.7 | 4.2 | 5.0 |

