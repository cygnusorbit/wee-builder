# Shared style compiler fixtures

Every `*.json` file here is `{ "selector": string, "style": <any JSON value>, "css": string }`.

The PHP compiler (`src/Style/Compiler.php`, Task 6) and the JavaScript compiler
(`src/editor/style/compile.js`, Task 8) must both satisfy, for every file:

    compile(selector, style) === css        // byte for byte

`style` is passed exactly as decoded from JSON (PHP: `json_decode( $json, true )`,
JS: `JSON.parse`). `css` is the canonical minified output.

Add a fixture whenever a rule changes. Never edit `css` to make one side pass.

## Canonical rules

1. Non-object `style` (string, number, null, list) gives `""`. Device keys are
   exactly `desktop`, `tablet`, `mobile` (case-sensitive); other keys and
   non-object device values are ignored. In JS read keys with own-property checks.
2. Output order is desktop, tablet, mobile. Desktop is a plain rule; tablet is
   wrapped in `@media (max-width:1024px){...}`; mobile in `@media (max-width:767px){...}`.
   A device with no valid declarations gives no output at all.
3. Rule format: `SELECTOR{prop:value;prop:value}`. No spaces after `:`, no trailing `;`.
4. Property order inside a rule is the whitelist order, not input order:
   padding, margin, gap, color, backgroundColor, fontFamily, fontSize, fontWeight, lineHeight,
   letterSpacing, textAlign, borderWidth, borderStyle, borderColor, borderRadius,
   width, maxWidth, minHeight, display, flexDirection, flexWrap, justifyContent,
   alignItems. The camelCase to kebab-case mapping is an explicit table. Only exact
   camelCase keys are read (`background-color` is unknown and ignored).
5. Values: ONLY strings and integers are accepted. An integer is accepted when
   it is within +/-9007199254740991 (the JS safe-integer range) and becomes
   `String(n)` (PHP `(string)`); unit-less integers are emitted as-is (`padding:10`).
   Floats (1.5, -0.0, any float), out-of-range integers, booleans, null, arrays
   and objects (except box values below) are dropped. JS cannot tell `5.0` from
   `5`, so fixtures never use integral float literals; the one exception is
   `-0.0`, which JS drops with `Object.is(n, -0)` and PHP drops as a float. In JS
   accept `Number.isSafeInteger(n) && !Object.is(n, -0)`. Strings are trimmed of
   ASCII whitespace (space, tab, CR, LF, FF, VT) on both ends; an empty result
   is dropped. `"0"` is valid.
6. A value is dropped if it contains any of `; { } < > \ /*` or a quote (`"` `'`),
   a square bracket (`[` `]`), or an ASCII control character (0x00-0x1F, 0x7F)
   after trimming, or
   `url(` `expression(` `@import` compared ASCII case-insensitively (lowercase
   only A-Z in JS), or unbalanced parentheses (depth never below zero, zero at the end).
7. Box values (`padding`, `margin` only):
   - String or number: shorthand, e.g. `padding:10px 20px`.
   - Object `{top,right,bottom,left}`: each side validated like any value; an
     invalid, empty or missing side is unset; unknown side keys are ignored.
     - All four set: shorthand in fixed order top right bottom left, never
       collapsed: `padding:1px 2px 3px 4px`, `margin:0 0 0 0`.
     - Fewer than four set: per-side longhand for the set sides, in order top,
       right, bottom, left: `margin-top:10px;margin-bottom:20px`.
     - None set: nothing.
   - The output sits at the property's whitelist position. An object on any
     other property is dropped.
8. Selector must be non-blank (not only spaces) and match
   `^[A-Za-z0-9_\-.#:>, \[\]="'()*+~]+$`: ASCII only, and the only whitespace is
   the plain space. Newline, CR, tab and form feed are rejected (do NOT use JS
   `\s`, which matches more). It is also rejected when `(`/`)` or `[`/`]` are
   unbalanced (depth below zero at any point, or non-zero at the end) or when it
   has an odd number of `"` or of `'`. Use `\z`-style anchoring in PHP, not a `$`
   that tolerates a trailing newline. Rejected means the result is `""`. The
   selector is emitted untrimmed.

## hide(selector, devices)

Fixtures in `tests/fixtures/style-hide/*.json`, shape
`{ "selector": string, "devices": array, "css": string }`; both sides must satisfy
`hide(selector, devices) === css`. Devices are emitted in order desktop, tablet,
mobile, once each; unknown, wrongly-cased or non-string names are ignored; an
invalid selector (same check as rule 8) gives `""`. Output per device:

| device | output |
| --- | --- |
| desktop | `@media (min-width:1025px){SEL{display:none}}` |
| tablet | `@media (min-width:768px) and (max-width:1024px){SEL{display:none}}` |
| mobile | `@media (max-width:767px){SEL{display:none}}` |

## Files

Style: `desktop-only`, `tablet-media`, `mobile-media`, `ordering`, `unknown-property`,
`injection`, `brackets`, `partial-no-desktop`, `empty`, `spacing-box`, `invalid-device`,
`numeric-and-type-safety`, `numeric-ranges`, `margin-box-partial`, `non-array-style`,
`null-style`, `selector-rejected`, `selector-allowed`, `selector-unbalanced-bracket`,
`selector-unbalanced-paren`, `selector-odd-quote`, `selector-newline`, `selector-tab`.

Hide: `single-device`, `all-three`, `duplicates-collapsed`, `unknown-device-ignored`,
`empty-list`, `bad-selector`.
