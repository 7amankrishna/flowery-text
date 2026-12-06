import fs from 'node:fs';
import path from 'node:path';
import {JSDOM} from 'jsdom';
import {createCanvas, Path2D as NPath2D} from '@napi-rs/canvas';

const html = fs.readFileSync('index.html', 'utf8').replace('<script type="module" src="/src/main.js"></script>', '');
const dom = new JSDOM(html, {url: 'http://localhost/', pretendToBeVisual: true});
const {window} = dom;

// fonts
const fontDir = 'node_modules/@fontsource';
const dirs = ['playfair-display/files','cormorant-garamond/files','dm-sans/files','dm-mono/files','bodoni-moda/files','fraunces/files','italiana/files','eb-garamond/files'];
const available = new Map();
for (const d of dirs) for (const f of fs.readdirSync(path.join(fontDir, d))) if (f.endsWith('.woff')) available.set(f, path.join(fontDir, d, f));
const realFetch = globalThis.fetch;
globalThis.fetch = async (url) => {
  const name = String(url).split('/').pop();
  const file = available.get(name) || available.get(name.replace(/-[A-Za-z0-9_-]{8}\.woff$/, '.woff'));
  if (file) { const b = fs.readFileSync(file); return {arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)}; }
  return realFetch(url);
};

const errors = [];
window.addEventListener('error', e => errors.push(e.error || e.message));
process.on('uncaughtException', e => { errors.push(e); console.error('UNCAUGHT', e); });

const ctxFor = new WeakMap();
window.HTMLCanvasElement.prototype.getContext = function (type) {
  if (type !== '2d') return null;
  let entry = ctxFor.get(this);
  if (!entry) {
    const c = createCanvas(Math.max(1,this.width||300), Math.max(1,this.height||150));
    const g = c.getContext('2d');
    const pattern = g.createPattern.bind(g), draw = g.drawImage.bind(g);
    g.createPattern = (img, rep) => pattern(img?.__napi || img, rep);
    g.drawImage = (img, ...rest) => draw(img?.__napi || img, ...rest);
    this.__napi = c; entry = {canvas: c}; ctxFor.set(this, entry);
  }
  return entry.canvas.getContext('2d');
};
window.HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,';

globalThis.window = window;
globalThis.document = window.document;
globalThis.HTMLElement = window.HTMLElement;
globalThis.HTMLCanvasElement = window.HTMLCanvasElement;
globalThis.Image = window.Image;
globalThis.Path2D = NPath2D;
try{Object.defineProperty(globalThis,'localStorage',{value:window.localStorage,configurable:true});}catch{}
try{Object.defineProperty(globalThis,'navigator',{value:window.navigator,configurable:true});}catch{}
globalThis.location = window.location;
globalThis.devicePixelRatio = 2;
globalThis.ResizeObserver = class { constructor(cb){this.cb=cb;} observe(el){ this.cb([{target:el, contentRect:{width:900,height:700}}]); } unobserve(){} disconnect(){} };
const mobile = process.env.MOBILE === '1';
const reduce = process.env.REDUCE === '1';
window.matchMedia = (q) => ({matches: /prefers-reduced-motion/.test(q) ? reduce : mobile ? /max-width:860px|pointer:\s*coarse/.test(q) : false, media:q, addEventListener(){}, removeEventListener(){}, addListener(){}, removeListener(){}});
globalThis.matchMedia = window.matchMedia;
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
let rafCount = 0;
window.requestAnimationFrame = (cb) => { if (rafCount++ < 6) setTimeout(() => cb(rafCount * 16), 0); return rafCount; };
globalThis.requestAnimationFrame = window.requestAnimationFrame;
window.cancelAnimationFrame = () => {};
window.visualViewport = {height: 900, addEventListener(){}};
window.Element.prototype.scrollTo = () => {};
window.Element.prototype.setPointerCapture = () => {};

const log = (...a) => console.log(...a);
const step = (name, fn) => { try { fn(); log('ok -', name); } catch (e) { errors.push(e); console.error('FAIL -', name, e); } };

await import('../.ui/main.js');
await new Promise(r => setTimeout(r, 120));

const $ = id => window.document.getElementById(id);
step('initial state', () => {
  if ($('studio').hidden !== true) throw new Error('studio should start hidden');
  if ($('typeInput').value !== '') throw new Error('input should be empty');
  if ($('swatches').children.length < 8) throw new Error('swatches missing');
});
step('open studio', () => $('studioToggle').click());
step('flowers tab', () => { $('tab-Flowers').click(); if (!$('flower-mix')) throw new Error('flower grid missing'); });
step('bouquet preset', () => window.document.querySelector('.bouquet-card')?.click());
step('flower card', () => $('flower-peony')?.click());
step('typography tab', () => $('tab-Typography').click());
step('typeface', () => window.document.querySelector('.font-card')?.click());
step('color tab', () => $('tab-Color').click());
step('palette card', () => window.document.querySelector('.palette-card')?.click());
step('motion tab', () => $('tab-Motion').click());
step('butterfly type', () => window.document.querySelector('.butterfly-card:nth-child(3)')?.click());
step('flight style', () => window.document.querySelector('.segment')?.click());
step('export tab', () => $('tab-Export').click());
step('save look', () => {
  const name = window.document.querySelector('input[aria-label="Look name"]');
  name.value = 'Test look';
  [...window.document.querySelectorAll('#studioBody button')].find(b => b.textContent === 'Save look').click();
  if (!window.document.querySelector('.look-chip')) throw new Error('look not saved');
});
step('apply look', () => window.document.querySelector('.look-apply')?.click());
step('close studio', () => $('studioClose').click());
step('type text', () => {
  const i = $('typeInput'); i.value = 'hello garden';
  i.dispatchEvent(new window.InputEvent('input', {bubbles: true, inputType: 'insertText'}));
  if (!window._tgDebugText && $('typeInput').value !== 'hello garden') throw new Error('typing failed');
});
step('palette swatch', () => window.document.querySelector('.swatch')?.click());
step('surprise', () => $('shuffle').click());
step('help', () => { $('helpBtn').click(); if ($('help').hidden) throw new Error('help hidden'); $('helpClose').click(); });
step('plant sample', () => { $('plantSample').click(); if ($('typeInput').value !== 'in bloom') throw new Error('sample not planted'); });
step('poster mode', () => { $('posterMode').click(); if ($('posterTools').hidden) throw new Error('poster tools hidden'); });
step('poster regrow', () => $('posterRegrow').click());
step('type mode', () => { $('typeMode').click(); if ($('typeInput').hidden) throw new Error('input hidden in type mode'); });
step('undo redo', () => { $('undo').click(); $('redo').click(); });
step('type long', () => {
  const i = $('typeInput'); i.value = 'a wild and wonderful garden of earthly delights';
  i.dispatchEvent(new window.InputEvent('input', {bubbles: true, inputType: 'insertText'}));
  if (i.value.length < 10) throw new Error('text lost');
});
step('open studio on phone/main', () => { $('studioToggle').click(); $('studioSize').click(); });
step('open tab export', () => $('tab-Export').click());
step('clear text', () => { $('typeInput').value=''; $('typeInput').dispatchEvent(new window.InputEvent('input',{bubbles:true,inputType:'deleteContentBackward'})); });
step('empty sample button', () => { if ($('empty').hidden) throw new Error('empty state hidden'); $('showSample').click(); });
await new Promise(r => setTimeout(r, 200));
log('errors:', errors.length);
for (const e of errors) console.error('ERROR:', e && e.stack || e);
process.exit(errors.length ? 1 : 0);
