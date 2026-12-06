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
