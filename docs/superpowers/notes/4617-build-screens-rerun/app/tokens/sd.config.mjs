// Stock Style Dictionary build of the ref-legacy token CSS, from the base + overlay
// projection in ../prism3/tokens/. No custom transforms, formats or filters: the
// `css` transform group and the `css/variables` format only (prism3-build-ui rule 3).
// Stand-in for `cli.ts --css` / `sd.ship.mjs --brand ref-legacy`, which this run doesn't have.
import StyleDictionary from "style-dictionary";

const IN = "../prism3/tokens";
const base = [`${IN}/ref-legacy.web.base.tokens.json`, `${IN}/ref-legacy.css-only.json`];
const out = "src/styles/tokens/";

const block = (name, source, selector) => ({
  source,
  log: { warnings: "disabled", verbosity: "silent" },
  platforms: {
    css: {
      transformGroup: "css",
      buildPath: out,
      files: [{ destination: `${name}.css`, format: "css/variables", options: { selector, outputReferences: true } }],
    },
  },
});

const builds = [
  block("base", base, ':root, [data-theme="light"]'),
  block("dark", [...base, `${IN}/ref-legacy.dark.overlay.tokens.json`], '[data-theme="dark"]'),
  block("dark-system", [...base, `${IN}/ref-legacy.dark.overlay.tokens.json`], ["@media (prefers-color-scheme: dark)", ":root:not([data-theme])"]),
  block("hc-light", [...base, `${IN}/ref-legacy.hc-light.overlay.tokens.json`], '[data-theme="hc-light"]'),
  block("hc-dark", [...base, `${IN}/ref-legacy.hc-dark.overlay.tokens.json`], '[data-theme="hc-dark"]'),
  block("reduced-motion", [...base, `${IN}/ref-legacy.reduced-motion.media.tokens.json`], ["@media (prefers-reduced-motion: reduce)", ':root, [data-theme]']),
];

for (const cfg of builds) {
  const sd = new StyleDictionary(cfg);
  await sd.buildAllPlatforms();
}
