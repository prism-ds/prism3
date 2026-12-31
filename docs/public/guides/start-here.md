# Start here

<!-- DRAFT for owner review (#5982): the wording, and where the plugin comes from, are the owner's. `apps/plugin/test-start-here.ts` follows steps 1 to 5 in the built plugin on every change, so a renamed control fails there. -->

Follow this once, from top to bottom. You start with an empty Figma file and end with a Button in your brand's color, in light and dark.

The other guides use these words:

| Word | What it means |
|---|---|
| Token | A named design choice, such as `color.text.primary`. Its value can change; its name stays. |
| Lever | One brand setting in Prism3, such as the primary color. Prism3 works out the tokens from the levers. |
| Variable | How Figma holds a token. A layer that uses the variable follows its value. |
| Mode | One set of values for the same variables, such as light or dark. |
| Component set | One Figma component with all its variants, such as Button in every size and state. |

## What you need

- The Figma desktop app. A plugin that isn't on Figma Community is added there, not in the browser.
- A Figma plan with variable modes, which starts at Professional. On a plan with too few, the plugin says so and doesn't write the theme. <!-- src: apps/plugin/src/preflight.ts@"Prism3 needs ${l.needed}. Move the file"#44f19cf3 -->

## 1. Get the plugin

The plugin isn't on Figma Community yet. You download it as a ZIP file from GitHub, where Prism3 is kept. You don't need a GitHub account. Each release has two:

| File | Plugin | Choose it when |
|---|---|---|
| `prism3-studio-` and the version | "Prism3 Studio" | You can use plugins that go online. It loads your brand's fonts from Google Fonts for the preview. <!-- src: apps/plugin/manifest.json@"\"name\": \"Prism3 Studio\"" --> |
| `prism3-studio-offline-` and the version | "Prism3 Studio Offline" | Your organization blocks plugins that go online. It makes no network calls. <!-- src: apps/plugin/manifest-offline.json@"\"name\": \"Prism3 Studio Offline\"" --> |

1. Open the [latest release](https://github.com/prism-ds/prism3/releases/latest).
2. Under Assets, at the end of the release, choose your file. The "Source code" files in the same list are not the plugin.
3. Unzip the file. On a Mac, double-click it. On Windows, right-click it and choose Extract All.
4. Move the unzipped folder somewhere you'll keep it, such as Documents. Figma opens the plugin from that folder each time, so it stops working if the folder is moved or deleted.

**Check:** the folder holds three files: `manifest.json`, `main.js` and `ui.html`.

To get a newer version later, download its ZIP file and replace the three files in that folder with the new ones.

## 2. Open it in an empty file

1. In the Figma desktop app, create a new design file.
2. In Figma's menu, choose Plugins, Development, then Import new plugin from manifest. Pick `manifest.json` in the folder from step 1.
3. Choose Plugins, Development, then the plugin's name: Prism3 Studio or Prism3 Studio Offline.

**Check:** the plugin opens on **Start**, with **Start from your brand color** first. <!-- src: apps/studio/src/state/start-review.ts@"fromColor: 'Start from your brand color'," -->

## 3. Set your brand

1. Under **Start from your brand color**, type your color's hex code, then choose **Start from this color**. <!-- src: apps/studio/src/shell/start-area.ts@"'Start from this color', adding" -->
   Start now shows three steps, with the first one done. Choose **Change it in Theme**. <!-- src: apps/studio/src/state/start-steps.ts@"change: 'Change it in Theme'" -->
2. Open the **Brand** tab. Type a **Brand name**, then a **Token namespace**: one short lowercase word, such as `acme`. It starts every token name. <!-- src: apps/studio/src/domains/brand.ts@"label: 'Brand name', forId".."label: 'Token namespace', forId" -->
3. Choose **Rename namespace**, then **Rename every token path**. The warning is for a brand already in use. Yours is new, so nothing breaks. <!-- src: apps/studio/src/domains/brand.ts@"action: 'Rename every token path',".."'Rename namespace'" -->
4. Under **Modes**, tick **Dark**. A brand started from a color has only Light on.

**Check:** the brand's name is at the top left, and you can switch the preview between **Light** and **Dark**.

## 4. Choose Button

1. Open **Components** in the rail on the left.
2. Under Buttons, tick the box beside **Button**.

**Check:** the row reads **To add**, and **Updates** at the top right has a number on it. <!-- src: apps/studio/src/state/update-file.ts@"SET_STATUS_WORD = { queued: 'To add'," -->

## 5. Write it to the file

1. Choose **Updates**. The Queue holds three things, all ticked: **Set up file**, **Variables and styles**, and **Button**. <!-- src: apps/studio/src/state/update-file.ts@"themeRow: 'Variables and styles'," -->
2. Choose **Set up and update**, and leave the plugin open while it works. <!-- src: apps/studio/src/state/update-file.ts@"goFresh: 'Set up and update'," -->

![The Queue tab of the Updates drawer, with Set up file, Variables and styles, and Button ticked, above the Set up and update button.](img/start-here-queue-light.png)

**Check:** the drawer reads **File updated**, with "3 of 3 done" under it. If a row says otherwise, [Update a Figma file](update-a-file-safely.md) explains each result. <!-- src: apps/studio/src/state/status-strip.ts@"fileUpdated: 'File updated'," -->

## 6. See it in Figma

1. Open the page `↳ Buttons`. It holds the `button` component set, in your color. <!-- src: apps/plugin/src/file-taxonomy.ts@"{ page: 'Buttons', defs" -->
2. Go to an empty page and draw a frame. Set its fill to the variable `color/background/primary`; its full name starts with your namespace.
3. From Figma's Assets panel, drag `button` into the frame.
4. Select the frame. In the right sidebar, under Appearance, choose Apply variable mode, then `color`, then `dark`.

**Check:** the frame turns nearly black. You have a themed Button.

## What to do next

- Change the brand: [Theme a brand](theme-a-brand.md). Then choose **Updates** and **Update file** to bring the file up to date. <!-- src: apps/studio/src/state/update-file.ts@"go: 'Update file'," -->
- Add more components: [Build components](build-components.md).
- Give the tokens to a developer: [Export tokens](export-tokens.md).
- Use them in code: [Use the tokens in an app](use-tokens-in-an-app.md).
