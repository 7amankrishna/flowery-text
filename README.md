# Type Garden Studio

A browser-based botanical typography studio, built on the visual and interaction language of [Type Garden](https://type-garden.vercel.app/) by [Akshat Agarwal](https://x.com/art_akshat). The initial checkout contained only this README; the original rose geometry was adapted from the [public source mirror](https://github.com/Aksadio/type-garden/blob/a35ccc4a163f689ee2cbe7604900e2e75d87039ca/index.html). The additional species are original procedural drawings.

## Run locally

Requires Node.js 22.12 or newer.

```sh
npm ci && npm run dev
```

Open `http://localhost:5173`. For Vercel, import this repository as a **Vite** project. `npm run build` writes `dist/`; there is no API, account, or environment variable to configure.

## Plant and print

- **Type** to plant. **Space** cuts the current word's tendril, **Backspace** withers a letter, and **Enter** clears the canvas (on touch keyboards, Done simply dismisses the keyboard). Undo, redo and clear sit in the toolbar and respond to `Ctrl/⌘ Z`, `Ctrl/⌘ Shift Z` and `Ctrl Y`. Paste can include line breaks. Tap the canvas to type on touch devices.
- **Studio** contains Flowers, Typography, Color, Motion, and Export. The starter specimen is optional: typing replaces it, or choose **Plant this sample** to edit it. Pick from eight curated bouquets, fourteen flower species and eight butterfly species (monarch, blue morpho, swallowtail, peacock, cabbage white, luna moth, glasswing, painted lady), then tune everything. New typing starts in **Mulberry silk**; the original high-contrast **Rose noir** is one tap away. Tune density, bloom, stems, curvature, leaves, asymmetry, spread, height, letter placement, per-species mix weights, typeface, case, letter, word and line spacing, scale, paper grain, vignette, aura, drifting motes, flight path, wing beat, size, tint, loop speed and duration.
- **Make it yours.** Every palette can be recoloured with five colour wells; save named custom palettes, then apply one to the whole garden. Bouquets can be applied whole or used as a starting point, and the shuffle button deals a new seed, palette and mix. Text, glyph IDs, settings and custom palettes stay in browser storage.
- **Poster** uses the current text and defaults to a 1080 × 1080, 30 fps loop. Portrait and landscape ratios are one tap away; posters can be square (1:1), portrait (4:5) or landscape (16:9). The timeline can freeze a frame for export. PNG and SVG capture the displayed artwork without UI or the typing caret; PNG has a 1×–3× resolution control. SVG outlines bundled typefaces and embeds raster fallbacks for glyphs the bundled fonts do not cover. Animated export uses fixed frame times. MP4 requires an available H.264 WebCodecs encoder; PNG frame ZIP works without one.
- **On a phone**, the studio becomes a bottom sheet: drag its handle down to dismiss, tap the tabs, and the live preview stays visible above it. Tools and the stage toolbar scroll sideways instead of squeezing. The garden scales to the viewport, safe areas are respected, and taps on the paper open the keyboard.

## Shortcuts

| Key | Action |
| --- | --- |
| Any letter | Plant it |
| Space | Cut the current word's tendril |
| Backspace | Wither the last letter |
| Enter | Clear the garden (desktop) |
| `Ctrl/⌘ Z` | Undo |
| `Ctrl/⌘ Shift Z`, `Ctrl Y` | Redo |
| `Esc` | Close studio or help |
| `?` | Open help |
| `Tab` / arrows | Move through controls; sliders respond to arrows |

## Verification

```sh
npm run build
npm test
npx playwright install chromium
npm run test:browser
```

The unit tests check text editing, garden models and the shape of the config catalog (every bouquet points at a real palette, species and flight style; defaults cover every species and butterfly count). The browser suite exercises `Bud`, multiline paste, touch input and IME composition, settings navigation, `Wild\nGarden` in Poster, deterministic SVG regeneration after reload, same-size preview/PNG equality, transparent PNG crop, ZIP frames, loop endpoints, and cancellation. It checks MP4 when the test browser supplies an encoder, otherwise it checks the ZIP fallback notice. Set `CHROMIUM_PATH` to test with a locally supplied Chromium binary.

Without Chromium available, install the optional headless helpers once with `npm i --no-save jsdom @napi-rs/canvas`, then run `npx vite build --config tools/ui.config.js && node tools/ui-smoke.mjs` (add `MOBILE=1` or `REDUCE=1`) boots the real app in jsdom and exercises every studio tab; `tools/run-preview.mjs` renders artwork sheets headlessly with `@napi-rs/canvas` (`SAMPLE=1`, `BUTTERFLIES=1`, `FLOWERS=1`, `THUMBS=1`).
