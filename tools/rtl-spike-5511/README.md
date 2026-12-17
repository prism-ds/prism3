# RTL spike (#5511), throwaway

Not shipped, not gated, never merged. Measures what generated right-to-left Figma sets would cost.

    npx tsx tools/rtl-spike-5511/rtl-spike.ts table          # every def: LTR members, RTL members, why
    ALIGN=1 npx tsx tools/rtl-spike-5511/rtl-spike.ts table  # also column and end alignment, fill-width text
    ALIGN=1 npx tsx tools/rtl-spike-5511/rtl-spike.ts three  # Button, Text field, Dialog: what the mirror changes
    ALIGN=1 npx tsx tools/rtl-spike-5511/rtl-spike.ts extra  # neutral totals; defs that need a set but have no mirror field
    PG=1 ...                                                 # count a per-glyph icon slot as needing a set

RTL sets keep the default (`rest`) and disabled states. `contract` mirrors only what the `mirror` field says;
`structural` reverses every horizontal row unless the part says `never`.
