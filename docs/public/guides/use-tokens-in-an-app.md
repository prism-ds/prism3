# Use the tokens in an app

<!-- DRAFT for owner review: only what was added or changed after 2026-12-31 (#5981). `packages/tokens/check-guide.mjs` runs this page's code on every change, except the commands that download a new project, which it lists by name. -->

You have a brand in Studio, or a ZIP a designer sent you. This page takes you to a button in that brand's color, in light and dark. Pick one route and follow it. No brand yet? Follow [Start here](start-here.md) first.

| Your app uses | Download in Export | Go to |
|---|---|---|
| shadcn/ui | **shadcn/ui theme** | [shadcn/ui](#shadcnui) |
| Tailwind CSS v4 | **Tailwind theme** | [Tailwind](#tailwind) |
| Plain CSS | **Brand brief** | [Plain CSS](#plain-css) |
| Its own token build, or anything else | **Token files** | [Your own build](#your-own-build) |

## Before you export

- Set the **Token namespace** under **Theme** › **Brand**: type it, choose **Rename namespace**, then **Rename every token path**. Until you do both, the files keep the old name. It starts every token name, so changing it later renames them all. <!-- src: apps/studio/src/domains/brand.ts@"action: 'Rename every token path',".."'Rename namespace'" -->
- Turn on **Dark** under **Modes**, on the same tab. A brand started from a color has only Light, and then there is no dark theme to switch to.

In **Export**, find the row from the table and choose its **Download**. <!-- src: apps/studio/src/shell/bar.ts@"const h1 = h('h1', undefined, 'Export')".."const word = r.busy ?" -->

This page's examples use `untitled` for file names and `acme` for token names. Use your own. A brand started from a color exports as `untitled`, whatever you name it.

## What's in the download

| Row in Export | File | What it holds |
|---|---|---|
| **Token files** | `untitled.base.tokens.json` | Every token, at its light value. |
| | `untitled.dark.overlay.tokens.json` | Only the tokens that change in dark. There is one such file for each extra mode. |
| | `untitled.arabic.script.tokens.json` | Only with Arabic turned on: the type styles in Arabic. |
| **shadcn/ui theme** | `untitled.shadcn.registry-item.json` | The theme, as a file the shadcn command line installs. |
| | `untitled.shadcn.css` | The same colors as plain CSS, to read or copy from. |
| **Tailwind theme** | `untitled.tailwind.theme.css` | The theme for Tailwind CSS v4. It downloads by itself, not in a ZIP. |

Token files are JSON in the DTCG format, the shared standard for design tokens. None of them loads your brand's font: see [Fonts](#fonts).

## shadcn/ui

1. If you don't have a shadcn/ui project, make one:

```bash
npx shadcn@latest init --template vite --base radix --preset nova --name my-app --no-monorepo
cd my-app
```

2. Unzip the download into the project's folder, then install the theme. Answer `y` when it asks to overwrite the existing theme:

```bash
npx shadcn@latest add ./untitled.shadcn.registry-item.json
```

3. Start the app:

```bash
npm run dev
```

**Check:** the page's Button is your brand's color. Press D, which this starter uses to switch themes, and the page turns dark. In your own app, put `class="dark"` on `<html>`.

Buttons keep shadcn's sizes: the theme sets color, corners, font and motion. Three shadcn styles draw text below 4.5:1, and [the README](https://github.com/prism-ds/prism3/blob/main/apps/studio/README.md#the-shadcnui-theme) has a one-class fix for each.

## Tailwind

1. If you don't have a project, make one:

```bash
npm create vite@latest my-app -- --template react-ts
cd my-app
npm install
```

2. Add Tailwind:

```bash
npm install tailwindcss @tailwindcss/vite
```

3. Turn it on in `vite.config.ts`:

```ts
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
});
```

4. Put `untitled.tailwind.theme.css` in `src/`, and replace what's in `src/index.css`. The last line makes Tailwind's own `dark:` classes follow the same switch as the theme:

```css
@import "tailwindcss";
@import "./untitled.tailwind.theme.css";

@custom-variant dark (&:where(.dark, .dark *));
```

5. Use the brand's names as classes. Replace `src/App.tsx`, then run `npm run dev`:

```tsx
export default function App() {
  return (
    <main className="min-h-screen bg-background p-8 text-foreground">
      <button className="rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground">Save</button>
    </main>
  );
}
```

**Check:** the button is your brand's color. Add `class="dark"` to `<html>` in `index.html`, and the page turns dark.

## Plain CSS

Studio's Export has no CSS choice yet. Prism3's command line writes the CSS from your brand's brief. You need Git, and Node 22 or later.

1. Get Prism3, beside your app's folder:

```bash
git clone https://github.com/prism-ds/prism3.git
cd prism3
npm ci
```

2. Put `untitled.design.md` beside the `prism3` folder, then write the CSS:

```bash
npx tsx packages/engine/cli.ts ../untitled.design.md --out ../tokens --css
```

The last line it prints names the file: `tokens/css/untitled.css`.

3. Copy that file into your app's `src/`, and use it in your stylesheet:

```css
@import "./untitled.css";

:root:not([data-theme]) { color-scheme: light dark; }
[data-theme$="light"] { color-scheme: light; }
[data-theme$="dark"] { color-scheme: dark; }

body {
  background: var(--acme-color-background-primary);
  color: var(--acme-color-text-primary);
}

.button {
  min-height: var(--acme-size-md-height);
  padding: 0 var(--acme-space-200);
  border: 0;
  border-radius: var(--acme-radius-md);
  background: var(--acme-color-interactive-primary-fill-rest);
  color: var(--acme-color-interactive-primary-on-fill);
  font: var(--acme-type-label-md-emphasis);
}

.button:hover {
  background: var(--acme-color-interactive-primary-fill-hover);
}
```

4. Add `<button class="button">Save</button>` to a page.

**Check:** the button is your brand's color. The page follows your system's light or dark setting. Set `data-theme="dark"` on `<html>` to hold it dark.

This file also makes headings smaller on a phone and shortens motion for people who ask for less. With Arabic turned on, text under `lang="ar"` takes the Arabic type.

## More than one brand

If the file has more than one brand, the same download holds them all. Set two attributes, on `<html>` or on any element:

| | Brand | Light or dark |
|---|---|---|
| Plain CSS | `data-brand="brand-b"` | `data-theme="dark"`, or `light`, `hc-light` or `hc-dark` |
| shadcn/ui and Tailwind | `data-brand="brand-b"` | `class="dark"` |

- The name is the brand's mode in Figma's `brand` collection, in lowercase with hyphens. In Studio it's under the brand's name, on **Brand** › **Modes**. With no `data-brand`, the page shows the main brand.
- Brands can nest. An element takes the nearest `data-brand` above it. Put one on a card, and a button in the card changes.
- Load each brand's font the same way: see [Fonts](#fonts).
- Light inside dark works in plain CSS only. In shadcn/ui and Tailwind, nothing inside `class="dark"` goes back to light, and there is no high contrast.
- Older browsers show the main brand. `data-brand` needs Chrome or Edge 118, Safari 17.4 or Firefox 146. In plain CSS, `data-theme="brand-b-dark"` picks both at once in any browser.
- In the token files, each brand's modes are overlays of their own, such as `untitled.brand-b-dark.overlay.tokens.json`. `untitled.brands.json` says which overlay is which brand's.

**Check:** add `data-brand` with the second brand's name to `<html>`. The button takes that brand's color.

## Your own build

Any tool that reads DTCG can use the token files. This is the smallest build with Style Dictionary, a common one.

1. Unzip the download into a `tokens/` folder in your app, and add Style Dictionary:

```bash
npm install --save-dev style-dictionary
```

2. Save this as `build-tokens.mjs`:

```js
import StyleDictionary from 'style-dictionary';

const brand = 'untitled';

const build = (mode, selector) => new StyleDictionary({
  include: [`tokens/${brand}.base.tokens.json`],
  source: mode === 'light' ? [] : [`tokens/${brand}.${mode}.overlay.tokens.json`],
  platforms: {
    css: {
      transformGroup: 'css',
      buildPath: 'src/tokens/',
      files: [{
        destination: `${mode}.css`,
        format: 'css/variables',
        options: { selector, outputReferences: true },
      }],
    },
  },
}).buildAllPlatforms();

await build('light', ':root');
await build('dark', '[data-theme="dark"]');
```

3. Run it:

```bash
node build-tokens.mjs
```

**Check:** it lists `src/tokens/light.css` and `src/tokens/dark.css`. It also warns that some type details don't fit CSS's `font` shorthand; that is expected. Import both files, light first, and use the `body` and `.button` rules from [Plain CSS](#plain-css). Set `data-theme="dark"` on `<html>`, and the page turns dark.

This build differs from the ready-made CSS in three ways. It doesn't follow the system's dark setting, it keeps type at desktop size and in your brand's own script, and its fonts have no fallback.

## Fonts

Every route names your brand's font, and none loads it. Until you load it, text shows in another font. Load it under the exact family name. For Inter, from npm:

```bash
npm install @fontsource/inter
```

Then, at the top of your stylesheet:

```css
@import "@fontsource/inter/400.css";
@import "@fontsource/inter/600.css";
```

**Check:** in the browser's developer tools, select the text and read the rendered font. It says Inter.

## Light, dark and high contrast

| Route | Dark | Follows the system | High contrast |
|---|---|---|---|
| shadcn/ui, Tailwind | `class="dark"` | No, your app sets the class | Not included |
| Plain CSS | `data-theme="dark"` | Yes, when `data-theme` isn't set | `data-theme="hc-light"` or `hc-dark` |
| Your own build | The selector you chose | Only if you add it | One more `build` line for each |

High contrast is in the files once it's on in **Modes**. If one page uses both shadcn/ui and the plain CSS, set both together: `<html class="dark" data-theme="dark">`.

## Take a new version

1. Export again, replace the files, and run your route's command again.
2. Compare the old and new files. A changed value needs nothing from you.
3. If a name is gone, find it in your code and use its new name. CSS reports no error for a missing name: the style goes blank.

The [release notes](../releases/index.md) say which names moved.
