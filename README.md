# Type Garden Studio

A browser-based botanical typography studio, built on the visual and interaction language of [Type Garden](https://type-garden.vercel.app/) by [Akshat Agarwal](https://x.com/art_akshat). The initial checkout contained only this README; the original rose geometry was adapted from the [public source mirror](https://github.com/Aksadio/type-garden/blob/a35ccc4a163f689ee2cbe7604900e2e75d87039ca/index.html). The additional species are original procedural drawings.

## Run locally

Requires Node.js 22.12 or newer.

```sh
npm ci && npm run dev
```

Open `http://localhost:5173`. For Vercel, import this repository as a **Vite** project. `npm run build` writes `dist/`; there is no API, account, or environment variable to configure.

## Plant and print

- **Type** to plant. **Space** cuts the current word's tendril, **Backspace** withers a letter, and **Enter** clears the canvas. Undo/redo are available from the toolbar and with `Ctrl/⌘ Z`, `Ctrl/⌘ Shift Z`, or `Ctrl Y`. Paste can include line breaks. Tap the canvas to type on touch devices.
- **Studio** contains Flowers, Typography, Color, Motion, and Export. The starter specimen is optional: typing replaces it, or choose **Plant this sample** to edit it. The original Rose noir palette is selected for new typing. Text, glyph IDs, settings, and custom palettes stay in browser storage.
- **Poster** uses the current text and defaults to a 1080 × 1080, 30 fps loop. The timeline can freeze a frame for export. PNG and SVG capture the displayed artwork without UI or the typing caret. The high-resolution slider affects PNG stills only. SVG outlines bundled typefaces and embeds raster fallbacks for glyphs the bundled fonts do not cover. Animated export uses fixed frame times. MP4 requires an available H.264 WebCodecs encoder; PNG frame ZIP works without one.

## Verification

```sh
npm run build
npm test
npx playwright install chromium
npm run test:browser
```

The browser suite exercises `Bud`, multiline paste, touch input and IME composition, settings navigation, `Wild\nGarden` in Poster, deterministic SVG regeneration after reload, same-size preview/PNG equality, transparent PNG crop, ZIP frames, loop endpoints, and cancellation. It checks MP4 when the test browser supplies an encoder, otherwise it checks the ZIP fallback notice. Set `CHROMIUM_PATH` to test with a locally supplied Chromium binary.
