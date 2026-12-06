const clean = n => +n.toFixed(5);
const esc = s => s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const midpoint = (a,b) => [(a[0]+b[0])/2,(a[1]+b[1])/2];
function pointsPath(p,closed){
 if(p.length<2)return '';
 const coords=a=>a.map(clean).join(' ');
 let out='M'+coords(closed?midpoint(p.at(-1),p[0]):p[0]);
 for(let i=closed?0:1;i<(closed?p.length:p.length-1);i++)out+='Q'+coords(p[i])+' '+coords(midpoint(p[i],p[(i+1)%p.length]));
 return out+(closed?'Z':'L'+coords(p.at(-1)));
}
const rasterCache=new Map();
const grainCache=new Map();
function grainTile(color,alpha,seed,size=128){
 const key=[color,alpha,seed,size].join('|');
 if(grainCache.has(key))return grainCache.get(key);
 const c=document.createElement('canvas');c.width=size;c.height=size;
 const g=c.getContext('2d');let x=(seed*2654435761)>>>0;
 const rnd=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};
 g.fillStyle=color;g.globalAlpha=alpha;
 for(let i=0;i<size*2.2;i++){const r=.35+rnd()*1.15;g.beginPath();g.arc(rnd()*size,rnd()*size,r,0,Math.PI*2);g.fill();}
 grainCache.set(key,c);if(grainCache.size>24)grainCache.delete(grainCache.keys().next().value);
 return c;
}
export function painter(ctx){
 const xml=[], defs=[], layers=[1];let defCount=0;
 const nextId=()=>'g'+(defCount++);
 const opacity=()=>layers.at(-1)===1?'':` opacity="${clean(layers.at(-1))}"`;
 return {
  path(d,fill='none',stroke='none',width=1){
   if(!d)return;
   if(ctx){const p=new Path2D(d);if(fill!=='none'){ctx.fillStyle=fill;ctx.fill(p);}if(stroke!=='none'){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke(p);}}
   else xml.push(`<path d="${d}" fill="${fill}"${stroke!=='none'?` stroke="${stroke}" stroke-width="${clean(width)}" stroke-linecap="round" stroke-linejoin="round"`:''}${opacity()}/>`);
  },
  group(x,y,sx=1,sy=sx,angle=0,alpha=1){
   if(ctx){ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(sx,sy);ctx.globalAlpha*=alpha;}
   else {layers.push(layers.at(-1)*alpha);xml.push(`<g transform="translate(${clean(x)} ${clean(y)}) rotate(${clean(angle*180/Math.PI)}) scale(${clean(sx)} ${clean(sy)})">`);}
  },
  end(){if(ctx)ctx.restore();else {layers.pop();xml.push('</g>');}},
  rect(x,y,w,h,color){if(ctx){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}else xml.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"${opacity()}/>`);},
  dot(x,y,r,color){if(r<=0)return;if(ctx){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}else xml.push(`<circle cx="${clean(x)}" cy="${clean(y)}" r="${clean(r)}" fill="${color}"${opacity()}/>`);},
  fill(p,col){this.path(pointsPath(p,true),col);},
  stroke(p,col,w){this.path(pointsPath(p,false),'none',col,w);},
  glyph(shape,color){
   if(shape.path!==undefined){this.path(shape.path,color);return;}
   // Preserve the browser's fallback/emoji shaping inside a self-contained SVG.
   const key=shape.text+'|'+color;
   if(!rasterCache.has(key)){
    const c=document.createElement('canvas');c.width=Math.ceil((shape.advance+.5)*256);c.height=512;const g=c.getContext('2d');
    g.font='256px serif';g.textBaseline='alphabetic';g.fillStyle=color;g.fillText(shape.text,64,320);
    rasterCache.set(key,{c,width:c.width/256});if(rasterCache.size>128)rasterCache.delete(rasterCache.keys().next().value);
   }
   const image=rasterCache.get(key);
   if(ctx)ctx.drawImage(image.c,-.25,-1.25,image.width,2);
   else {image.data??=image.c.toDataURL();xml.push(`<image x="-.25" y="-1.25" width="${image.width}" height="2" href="${image.data}"${opacity()}/>`);}
  },
  linearRect(x,y,w,h,stops,vertical=true){
   const id='lg'+nextId();
   if(ctx){
    const g=vertical?ctx.createLinearGradient(x,y,x,y+h):ctx.createLinearGradient(x,y,x+w,y);
    for(const [o,c] of stops)g.addColorStop(Math.max(0,Math.min(1,o)),c);
    ctx.fillStyle=g;ctx.fillRect(x,y,w,h);
   }else{
    defs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="${vertical?0:1}" y2="${vertical?1:0}">${stops.map(([o,c])=>`<stop offset="${clean(o)}" stop-color="${c}"/>`).join('')}</linearGradient>`);
    xml.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id})"${opacity()}/>`);
   }
  },
  radialFill(cx,cy,r,stops){
   const id='rg'+nextId();
   if(ctx){
    const g=ctx.createRadialGradient(cx,cy,0,cx,cy,r);
    for(const [o,c] of stops)g.addColorStop(Math.max(0,Math.min(1,o)),c);
    ctx.fillStyle=g;ctx.fillRect(cx-r,cy-r,r*2,r*2);
   }else{
    defs.push(`<radialGradient id="${id}">${stops.map(([o,c])=>`<stop offset="${clean(o)}" stop-color="${c}"/>`).join('')}</radialGradient>`);
    xml.push(`<rect x="${clean(cx-r)}" y="${clean(cy-r)}" width="${clean(r*2)}" height="${clean(r*2)}" fill="url(#${id})"${opacity()}/>`);
   }
  },
  grain(w,h,color,alpha,seed=1,tile=128){
   if(alpha<=.002)return;
   if(ctx){
    const pattern=ctx.createPattern(grainTile(color,alpha,seed*97+1,tile),'repeat');
    ctx.save();ctx.fillStyle=pattern;ctx.fillRect(0,0,w,h);ctx.restore();
   }else{
    const id='pt'+nextId(),tileId=`${seed}:${color}:${alpha}`;
    const cached=grainCache.get(tileId);
    const dots=cached?.dots||Array.from({length:tile*2.2},(_,i)=>{let v=Math.imul(seed*2654435761+i*374761393,1664525)>>>0;const a=(v>>>8)/16777216;v=Math.imul(v+1013904223,1664525)>>>0;const b=(v>>>8)/16777216;v=Math.imul(v+1013904223,1664525)>>>0;const c=(v>>>8)/16777216;return [a*tile,b*tile,.35+c*.55];});
    if(!cached)grainCache.set(tileId,{dots});
    defs.push(`<pattern id="${id}" width="${tile}" height="${tile}" patternUnits="userSpaceOnUse" patternTransform="rotate(${(seed%13)-6})"><g fill="${color}" opacity="${clean(alpha)}">${dots.map(([x,y,r])=>`<circle cx="${clean(x)}" cy="${clean(y)}" r="${clean(r)}"/>`).join('')}</g></pattern>`);
    xml.push(`<rect x="0" y="0" width="${w}" height="${h}" fill="url(#${id})"${opacity()}/>`);
   }
  },
  svg(w,h,title){return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><title>${esc(title)}</title>${defs.length?`<defs>${defs.join('')}</defs>`:''}${xml.join('')}</svg>`;},
 };
}
const blends=new Map();
export function blend(a,b,t){
 t=Math.round(t*32)/32;const key=a+b+t;if(blends.has(key))return blends.get(key);
 const aa=parseInt(a.slice(1),16),bb=parseInt(b.slice(1),16);
 const value='#'+[16,8,0].map(i=>Math.round(((aa>>i)&255)*(1-t)+((bb>>i)&255)*t).toString(16).padStart(2,'0')).join('');
 if(blends.size>4096)blends.clear();blends.set(key,value);return value;
}
