import test from 'node:test';
import assert from 'node:assert/strict';
import {GardenText} from '../src/model.js';

test('append, cut, wither, clear, undo and redo keep surviving identities',()=>{
 const m=new GardenText();m.replace('Bud',0);const [b,u,d]=m.items;
 m.replace('Bud ',10);assert.deepEqual(m.items.slice(0,3),[b,u,d]);
 m.replace('Bud 🌷',20);m.replace('Bud ',30);assert.deepEqual(m.items.slice(0,3),[b,u,d]);
 m.replace('',40);assert.equal(m.text,'');m.restore();assert.equal(m.text,'Bud ');m.restore(true);assert.equal(m.text,'');
});
test('graphemes and multiline paste are atomic and reload keeps glyph identifiers',()=>{
 const m=new GardenText();m.replace('A\r\nकि👩🏾‍🌾',10);assert.deepEqual(m.items.map(g=>g.ch),['A','\n','कि','👩🏾‍🌾']);
 const loaded=new GardenText(m.items);assert.deepEqual(loaded.items.map(g=>g.id),m.items.map(g=>g.id));
 assert.equal(loaded.text,'A\nकि👩🏾‍🌾');m.restore();assert.equal(m.text,'');
});

import {bouquets,palettes,species,defaults,motions,flights,ratios,transformText,split} from '../src/config.js';
import {butterflyList} from '../src/butterflies.js';

test('every bouquet uses real species, palettes and flight styles',()=>{
 const paletteNames=new Set(palettes.map(p=>p[0]));
 expectBouquets(paletteNames);
 function expectBouquets(names){
  for(const b of bouquets){
   assert.ok(names.has(b.palette),`missing palette ${b.palette}`);
   assert.ok(flights[b.flight],`missing flight ${b.flight}`);
   assert.ok(motions[b.motion],`missing motion ${b.motion}`);
   for(const key of Object.keys(b.mix))assert.ok(species[key],`missing species ${key}`);
   assert.ok(b.butterflies>=0&&b.butterflies<=8);
  }
 }
});
test('defaults cover every species, palette colour and butterfly count',()=>{
 for(const key of Object.keys(species))assert.equal(typeof defaults.mix[key],'number');
 for(const key of ['paper','petals','foliage','accents','text'])assert.match(defaults.colors[key],/^#[0-9a-f]{6}$/i);
 assert.ok(defaults.butterflies>=0&&defaults.butterflies<=8);
 assert.ok(flights[defaults.flight]);
 assert.equal(butterflyList.length,8);
 assert.equal(new Set(butterflyList.map(b=>b.key)).size,8);
 for(const key of Object.keys(ratios))assert.ok(ratios[key].length===2);
});
test('letter case transforms leave the source text untouched',()=>{
 assert.equal(transformText('wild garden','upper'),'WILD GARDEN');
 assert.equal(transformText('Wild Garden','lower'),'wild garden');
 assert.equal(transformText('wild garden','title'),'Wild Garden');
 assert.equal(transformText('wild garden','none'),'wild garden');
 assert.deepEqual(split('a🌷b'),['a','🌷','b']);
});
