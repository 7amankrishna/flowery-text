import opentype from 'opentype.js';
import playfair from '@fontsource/playfair-display/files/playfair-display-latin-700-normal.woff?url';
import cormorant from '@fontsource/cormorant-garamond/files/cormorant-garamond-latin-600-italic.woff?url';
import sans from '@fontsource/dm-sans/files/dm-sans-latin-600-normal.woff?url';
import mono from '@fontsource/dm-mono/files/dm-mono-latin-400-normal.woff?url';
import bodoni from '@fontsource/bodoni-moda/files/bodoni-moda-latin-600-normal.woff?url';
import fraunces from '@fontsource/fraunces/files/fraunces-latin-600-normal.woff?url';
import italiana from '@fontsource/italiana/files/italiana-latin-400-normal.woff?url';
import garamond from '@fontsource/eb-garamond/files/eb-garamond-latin-600-normal.woff?url';
export const faces={
 playfair:{name:'Playfair Display',url:playfair,family:'Playfair Display'},
 cormorant:{name:'Cormorant Italic',url:cormorant,family:'Cormorant Garamond'},
 sans:{name:'DM Sans',url:sans,family:'DM Sans'},
 mono:{name:'DM Mono',url:mono,family:'DM Mono'},
 bodoni:{name:'Bodoni Moda',url:bodoni,family:'Bodoni Moda'},
 fraunces:{name:'Fraunces',url:fraunces,family:'Fraunces'},
 italiana:{name:'Italiana',url:italiana,family:'Italiana'},
 garamond:{name:'EB Garamond',url:garamond,family:'EB Garamond'},
};
export async function loadFonts(){
 await Promise.all(Object.values(faces).map(async f=>{
  try {const response=await fetch(f.url);f.font=opentype.parse(await response.arrayBuffer());}catch(error){console.warn('Font unavailable:',f.name,error);}
 }));
}
const cached = new Map();
const measure=document.createElement('canvas').getContext('2d');
export function glyph(face,ch){
 const key=face+'|'+ch;
 if(cached.has(key))return cached.get(key);
 const f=faces[face]?.font;
 const gs=f?.stringToGlyphs(ch);
 let shape;
 if(gs?.length && gs.every(g=>g.index!==0)){
  const p=f.getPath(ch,0,0,100),commands=p.commands;
  const path=commands.map(c=>c.type+({M:[c.x,c.y],L:[c.x,c.y],Q:[c.x1,c.y1,c.x,c.y],C:[c.x1,c.y1,c.x2,c.y2,c.x,c.y],Z:[]}[c.type]).map(n=>+(n/100).toFixed(5)).join(' ')).join('');
  shape={path,advance:f.getAdvanceWidth(ch,100)/100};
 }else{
  measure.font='100px serif';shape={text:ch,advance:measure.measureText(ch).width/100};
 }
 cached.set(key,shape);return shape;
}
export function clearGlyphCache(){cached.clear();}
