import {createCanvas} from '@napi-rs/canvas';
import fs from 'node:fs';
import {defaults, split} from '../src/config.js';
import {faces, glyph} from '../src/fonts.js';
import {layout, paint, loadFonts, clearGlyphCache} from '../src/scene.js';

export async function render({text = 'in bloom', settings = {}, out = 'preview.png', w = 1080, h = 1080, time = 0, loop = true, poster = true, sample = false}) {
  await loadFonts();
  console.log('font?', !!faces.playfair.font, faces.playfair.font && faces.playfair.font.names ? 'has names' : '');
  const gg = glyph('playfair', 'i');console.log('direct', gg.path ? 'path' : 'raster');
  clearGlyphCache();
  const gg2 = glyph('playfair', 'i');console.log('after-clear', gg2.path ? 'path' : 'raster');
  const s = {...structuredClone(defaults), ...settings};
  if (settings.mix) s.mix = {...defaults.mix, ...settings.mix};
  if (settings.colors) s.colors = {...defaults.colors, ...settings.colors};
  const items = split(text).map((ch, i) => ({id: String(i), ch, birth: -1e6}));
  const letters = layout(items, w, h, s, poster, sample);
  console.log('letter', letters[0]?.ch, letters[0]?.shape?.path ? 'path' : 'raster', s.font);
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');
  paint(ctx, {w, h, settings: s, letters, time, loop, sample, transparent: false, now: 1e6, paused: false, reduced: false, caret: false});
  fs.writeFileSync(out, canvas.toBuffer('image/png'));
  console.log('wrote', out, letters.length);
}

export async function butterflySheet({out = 'butterflies.png', c = {paper:'#f7f0e6', petals:'#d98a97', foliage:'#7e8e72', accents:'#e4b79b', text:'#3a3331'}, time = .9} = {}) {
  await loadFonts();
  const {butterfly, butterflyList} = await import('../src/butterflies.js');
  const {painter} = await import('../src/draw.js');
  const canvas = createCanvas(1200, 760);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = c.paper; ctx.fillRect(0, 0, 1200, 760);
  const b = painter(ctx);
  butterflyList.forEach((k, i) => {
    const x = 190 + (i % 4) * 280, y = 210 + Math.floor(i / 4) * 330;
    b.group(x, y, 130, 130); butterfly(b, 0, 0, 1, time, c, 0, k.key, {harmony: .2}); b.end();
    ctx.fillStyle = c.text; ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(k.name, x, y + 172);
  });
  fs.writeFileSync(out, canvas.toBuffer('image/png'));
  console.log('wrote', out);
}

export async function flowerSheet({out = 'flowers.png'} = {}) {
  await loadFonts();
  const {species} = await import('../src/config.js');
  const {flower} = await import('../src/botany.js');
  const {painter} = await import('../src/draw.js');
  const cols = 5, cell = 240, rows = Math.ceil(Object.keys(species).length / cols);
  const canvas = createCanvas(cols * cell, rows * cell + 20);
  const ctx = canvas.getContext('2d');
  const c = {paper:'#f7f0e6', petals:'#d0788a', foliage:'#75886a', accents:'#e9bd9a', text:'#3a3331'};
  ctx.fillStyle = c.paper; ctx.fillRect(0, 0, canvas.width, canvas.height);
  Object.entries(species).forEach(([key, name], i) => {
    const x = cell * (i % cols) + cell / 2, y = Math.floor(i / cols) * cell + cell / 2;
    const b = painter(ctx);
    b.group(x, y, 82, 82); flower(b, key, c, 1, .5, .5, .5, .3); b.end();
    ctx.fillStyle = c.text; ctx.font = '15px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(name, x, Math.floor(i / cols) * cell + cell - 18);
  });
  fs.writeFileSync(out, canvas.toBuffer('image/png'));
  console.log('wrote', out);
}

export async function thumbSheet({out = 'thumbs.png'} = {}) {
  await loadFonts();
  const {palettes, paletteColors, bouquets, species} = await import('../src/config.js');
  const {flower} = await import('../src/botany.js');
  const {butterfly, butterflyList} = await import('../src/butterflies.js');
  const {painter} = await import('../src/draw.js');
  const canvas = createCanvas(1100, 620);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1e181b'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#f2e8e1'; ctx.font = '14px sans-serif';
  ctx.fillText('Bouquet cards', 24, 30);
  bouquets.forEach((bk, i) => {
    const colors = paletteColors(palettes.find(p => p[0] === bk.palette) || palettes[0]);
    const x = 24 + (i % 4) * 265, y = 48 + Math.floor(i / 4) * 116;
    ctx.fillStyle = colors.paper; ctx.fillRect(x, y, 245, 96);
    ctx.strokeStyle = '#392d32'; ctx.strokeRect(x, y, 245, 96);
    const b = painter(ctx);
    const kinds = Object.entries(bk.mix).filter(([, w]) => w > 0).sort((a, c) => c[1] - a[1]).map(([k]) => k);
    [[x + 16, y + 20, 28], [x + 44, y + 26, 22], [x + 28, y + 44, 26]].forEach(([cx, cy, r], j) => {
      b.group(cx + 24, cy + 14, r); flower(b, kinds[j % Math.max(1, kinds.length)] || 'rose', colors, 1, 0, .5, .44, 0, true); b.end();
    });
    b.group(0, 0, 1); butterfly(b, x + 82, y + 20, 12, .7, colors, 0, 'monarch', {harmony: .35}); b.end();
    ctx.fillStyle = '#f2e8e1'; ctx.font = '12px sans-serif'; ctx.fillText(bk.name, x + 104, y + 42);
    ctx.fillStyle = '#8d7d82'; ctx.font = '10px monospace'; ctx.fillText(bk.palette, x + 104, y + 58);
    [colors.paper, colors.petals, colors.foliage, colors.accents].forEach((col, k) => { ctx.fillStyle = col; ctx.fillRect(x + 104 + k * 21, y + 68, 17, 6); });
  });
  ctx.fillStyle = '#f2e8e1'; ctx.font = '14px sans-serif';
  ctx.fillText('Butterfly cards (small)', 24, 300);
  const colors = paletteColors(palettes.find(p => p[0] === 'Sage & blush'));
  butterflyList.forEach((k, i) => {
    const x = 24 + (i % 8) * 132, y = 318;
    ctx.fillStyle = colors.paper; ctx.fillRect(x, y, 120, 96);
    ctx.strokeStyle = '#392d32'; ctx.strokeRect(x, y, 120, 96);
    const b = painter(ctx);
    b.group(0, 0, 1); butterfly(b, x + 60, y + 42, 24, .7, colors, 0, k.key, {harmony: .38}); b.end();
    ctx.fillStyle = '#d8c9cb'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(k.name, x + 60, y + 88); ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#f2e8e1'; ctx.font = '14px sans-serif';
  ctx.fillText('Flower cards (small)', 24, 452);
  Object.keys(species).forEach((key, i) => {
    const x = 24 + (i % 10) * 106, y = 470;
    ctx.fillStyle = colors.paper; ctx.fillRect(x, y, 96, 92);
    ctx.strokeStyle = '#392d32'; ctx.strokeRect(x, y, 96, 92);
    const b = painter(ctx);
    b.group(0, 0, 1);
    const scale = key === 'lavender' ? 38 : ['hydrangea','tulip','anemone'].includes(key) ? 33 : 32;
    b.group(x + 48, y + 44, scale); flower(b, key, colors, 1, 0, .5, .44, 0, true); b.end();
    ctx.fillStyle = '#d8c9cb'; ctx.font = '9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(species[key], x + 48, y + 88); ctx.textAlign = 'left';
  });
  fs.writeFileSync(out, canvas.toBuffer('image/png'));
  console.log('wrote', out);
}
