import fs from 'node:fs';
import path from 'node:path';
import opentype from 'opentype.js';
const dir='node_modules/@fontsource';
const files={
 playfair:`${dir}/playfair-display/files/playfair-display-latin-700-normal.woff`,
 cormorant:`${dir}/cormorant-garamond/files/cormorant-garamond-latin-600-italic.woff`,
 sans:`${dir}/dm-sans/files/dm-sans-latin-600-normal.woff`,
 mono:`${dir}/dm-mono/files/dm-mono-latin-400-normal.woff`,
};
export const faces={playfair:{name:'Playfair Display'},cormorant:{name:'Cormorant Italic'},sans:{name:'DM Sans'},mono:{name:'DM Mono'}};
export async function loadFonts(){
 for(const [k,f] of Object.entries(files)){faces[k].font=opentype.parse(fs.readFileSync(path.resolve(f)).buffer);}
}
const cached=new Map();
export function glyph(face,ch){
 const key=face+'|'+ch;if(cached.has(key))return cached.get(key);
 const f=faces[face]?.font;const gs=f?.stringToGlyphs(ch);let shape;
 if(gs?.length&&gs.every(g=>g.index!==0)){
  const p=f.getPath(ch,0,0,100);
  const path=p.commands.map(c=>c.type+({M:[c.x,c.y],L:[c.x,c.y],Q:[c.x1,c.y1,c.x,c.y],C:[c.x1,c.y1,c.x2,c.y2,c.x,c.y],Z:[]}[c.type]).map(n=>+(n/100).toFixed(5)).join(' ')).join('');
  shape={path,advance:f.getAdvanceWidth(ch,100)/100};
 }else shape={text:ch,advance:.5};
 cached.set(key,shape);return shape;
}
export function clearGlyphCache(){cached.clear();}
