import fs from 'node:fs';
import path from 'node:path';
import {createCanvas, Path2D as NPath2D} from '@napi-rs/canvas';
const fontDir = 'node_modules/@fontsource';
const dirs = ['playfair-display/files', 'cormorant-garamond/files', 'dm-sans/files', 'dm-mono/files', 'bodoni-moda/files', 'fraunces/files', 'italiana/files', 'eb-garamond/files'];
const available = new Map();
for (const d of dirs) for (const f of fs.readdirSync(path.join(fontDir, d))) if (f.endsWith('.woff')) available.set(f, path.join(fontDir, d, f));
globalThis.Path2D = NPath2D;
globalThis.document = {createElement(tag) {const c = createCanvas(64, 64); return tag === 'canvas' ? c : {getContext: () => c.getContext('2d')};}};
globalThis.fetch = async (url) => {
  let name = String(url).split('/').pop();
  const file = available.get(name) || available.get(name.replace(/-[A-Za-z0-9_-]{8}\.woff$/, '.woff'));
  if (file) {const b = fs.readFileSync(file); return {arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)};}
  throw new Error('missing font ' + url);
};
const {render, butterflySheet, flowerSheet, thumbSheet} = await import('../.preview/preview.js');
const [out = 'preview.png', text = 'in bloom', flower = 'mix', time = '0'] = process.argv.slice(2);
const extra = process.env.SETTINGS ? JSON.parse(process.env.SETTINGS) : {};
const {specimen} = await import('../src/config.js');
if (process.env.SHEET) await butterflySheet({out});
else if (process.env.FLOWERS) await flowerSheet({out});
else if (process.env.THUMBS) await thumbSheet({out});
else if (process.env.SAMPLE) await render({out, text, time: +time, settings: specimen, sample: true});
else await render({out, text, time: +time, settings: {flower, wind: .23, ...extra}});
