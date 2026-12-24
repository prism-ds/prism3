# TokenPress: development history

The rules for working here are in [README.md](./README.md#working-on-tokenpress): where to edit, what Figma's sandbox
allows, the build and the version. This file holds only the history behind three features.

## Text decoration

**User Requirement**: Add `textDecoration` property to typography tokens in W3C DTCG format.

**Implementation Approach**:
- Read actual Figma `textStyle.textDecoration` property (not naming conventions)
- Convert Figma values to DTCG format: `'UNDERLINE' → 'underline'`, `'STRIKETHROUGH' → 'line-through'`, `'NONE' → 'none'`
- Only include `textDecoration` property when value is not 'none'
- **NO naming pattern dependencies** (no "-link" suffix logic)

The method is `convertFigmaTextDecoration` in `src/plugin/converters/typography-converter.ts`.

## Output Format Examples

### Typography Token with TextDecoration
```json
{
  "$type": "typography",
  "$value": {
    "fontFamily": "{pds.font.family.body}",
    "fontSize": "{pds.font.size.body.lg}",
    "fontWeight": 700,
    "letterSpacing": "{pds.font.letterspacing.body.none}",
    "lineHeight": 1.5,
    "textDecoration": "underline"
  },
  "$extensions": {
    "figma": {
      "styleId": "S:75b125a012827dceb23b9bfc38583e05df8ed352",
      "textDecoration": "UNDERLINE"
    }
  }
}
```

## Recent Development History

### Session: Cubic Bezier & Transition Composite Tokens Implementation
**Goal**: Convert easing tokens to DTCG-compliant cubicBezier arrays and compile transition composites
**Date**: October 2025
**Approach**:
- Parse easing strings to cubic bezier arrays according to DTCG spec
- Compile transition property tokens (duration/delay/timingFunction) into composite tokens
- Remove individual properties after compilation

**Result**: Successfully implemented, tested, and built

**Key Changes** (all in `src/plugin/exporter.ts`):
1. Added `CUBIC_BEZIER_MAP` constant mapping easing names to arrays
2. Implemented `parseCubicBezier()` method for string-to-array conversion
3. Implemented `resolveEasingValue()` for reference resolution
4. Updated `mapVariableTypeToDTCG()` to detect easing tokens → `'cubicBezier'` type
5. Updated `convertVariableValue()` to handle cubicBezier type conversion
6. Added `compileTransitionComposites()` for recursive transition compilation
7. Integrated compilation into `buildDTCGFile()` pipeline

**Output Format Changes**:
```json
// BEFORE (string easing)
"easing": {
  "ease-out": { "$type": "string", "$value": "cubic-bezier(0, 0, 0.58, 1)" }
}

// AFTER (cubicBezier array)
"easing": {
  "ease-out": { "$type": "cubicBezier", "$value": [0, 0, 0.58, 1] }
}

// BEFORE (separate properties)
"transition": {
  "enter": {
    "duration": { "$type": "duration", "$value": {...} },
    "delay": { "$type": "number", "$value": {...} },
    "timingfunction": { "$type": "string", "$value": "{...}" }
  }
}

// AFTER (composite)
"transition": {
  "enter": {
    "$type": "transition",
    "$value": {
      "duration": {...},
      "delay": {...},
      "timingFunction": [0, 0, 0.58, 1]
    }
  }
}
```

### Session: TextDecoration Implementation
**Goal**: Add textDecoration property to typography tokens
**Approach**: Read Figma textStyle.textDecoration, convert to DTCG format
**Result**: Successfully implemented, working in production

**Key Changes**:
1. Added `textDecoration` to DTCGTypography interface
2. Implemented `convertFigmaTextDecoration()` method
3. Updated typography export logic
4. Fixed ES2018 compatibility issues
5. Resolved UI loading problems
6. Removed temporary test/debug code
