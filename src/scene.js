import {clamp,ease,hash,rng,TAU} from './config.js';
import {blend,painter} from './draw.js';
import {glyph} from './fonts.js';
export {loadFonts, clearGlyphCache} from './fonts.js';
import {flower,leaf} from './botany.js';
import {butterfly,butterflyList} from './butterflies.js';

const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a))})`;
};

function linesFor(items,s,limit){
 const lines=[[]];let width=0, word=[];
 const cap=limit/s*1.004;
 const flush=()=>{
  const sum=word.reduce((a,g)=>a+g.advance,0);
  if(width>0&&width+sum>cap){lines.push([]);width=0;}
  if(sum>cap){
   for(const g of word){
    if(width>0&&width+g.advance>cap){lines.push([]);width=0;}
    lines.at(-1).push(g);width+=g.advance;
   }
  }else{
   for(const g of word){lines.at(-1).push(g);width+=g.advance;}
  }
  word=[];
 };
 for(const g of items){
  if(g.ch==='\n'){flush();lines.push([]);width=0;}
  else if(/^\s$/u.test(g.ch)){flush();lines.at(-1).push(g);width+=g.advance;}
  else word.push(g);
 }
 flush();return lines;
}
export function layout(items,w,h,s,isPoster=false,isSample=false){
 const small=w<580, limit=w*(isSample?.77:small?.82:.77), short=Math.min(w,h);
 let size=short*(isPoster?.235:small?.205:.252)*s.size;
 let prevChar=' ';
 const data=items.map(g=>{
  let ch=g.ch;
  if(ch!=='\n'){
   if(s.textCase==='upper')ch=ch.toUpperCase();
   else if(s.textCase==='lower')ch=ch.toLowerCase();
   else if(s.textCase==='title')ch=/^\s$/u.test(prevChar)?ch.toUpperCase():ch.toLowerCase();
  }
  prevChar=g.ch;
  const shape=glyph(s.font,ch);
  const space=/^\s$/u.test(ch);
  return {...g,ch,shape,advance:ch==='\n'?0:Math.max(.065,shape.advance+s.tracking+(space?(s.wordSpacing??.02):0))};
 });
 let run=0,longestWord=0;
 for(const g of data){
  if(g.ch==='\n'||/^\s$/u.test(g.ch))run=0;
  else {run+=g.advance;if(run>longestWord)longestWord=run;}
 }
 const desired=limit/Math.max(longestWord,.01);
 size=Math.min(size,Math.max(desired*.985,size*.55));
 let lines=linesFor(data,size,limit);
 for(let i=0;i<12&&((lines.length-1)*s.lineHeight+1.05)*size>h*.6;i++){
  size*=.85;lines=linesFor(data,size,limit);
 }
 const centerY=h*(isPoster?.49:isSample?.508:.50)+h*.26*(s.lift||0);
 const lastIndex=new Map(items.slice(0,-1).map((g,i)=>[g.id,items[i+1]]));
 const result=[];
 lines.forEach((line,i)=>{
  let n=line.length;while(n&&/^\s$/u.test(line[n-1].ch))n--;
  const length=line.slice(0,n).reduce((a,g)=>a+g.advance*size,0);
  let x=s.align==='left'?(w-limit)/2:s.align==='right'?(w+limit)/2-length:(w-length)/2;
  const y=centerY+(.29+(i-(lines.length-1)/2)*s.lineHeight)*size;
  for(const g of line){result.push({...g,x,y,cx:x+g.shape.advance*size*.5,size,cut:lastIndex.get(g.id)?.ch===' ',cutBirth:lastIndex.get(g.id)?.birth});x+=g.advance*size;}
 });
 return result;
}
const plants=new Map();
function samplePlant(x,y,dx,dy,kind,r,phase,front=false,curve=.55){
 return {x,y,dx,dy,side:Math.sign(dx||1),curve,kind,r,m:phase,front,leafs:4,delay:phase*.16,rot:(phase-.5)*.65};
}
const specimenPlants=[
 samplePlant(-1.21,-.33,-.75,-.78,'poppy',.24,.58),samplePlant(-1.12,-.22,-.82,-.34,'cherry',.13,.63),
 samplePlant(-1.23,-.24,-.4,-1.05,'dahlia',.19,.49),samplePlant(-.99,-.25,-.21,-.9,'peony',.27,.41),
 samplePlant(-.72,-.27,-.18,-.85,'tulip',.2,.34),samplePlant(-.58,-.22,.14,-.67,'cherry',.105,.22),
 samplePlant(-.32,-.44,.14,-.72,'poppy',.3,.61),samplePlant(-.12,-.3,.1,-.84,'cosmos',.17,.52),
 samplePlant(.09,-.39,.35,-.87,'dahlia',.18,.2),samplePlant(.34,-.31,.3,-.74,'anemone',.19,.44),
 samplePlant(.62,-.32,.31,-.68,'cherry',.135,.36),samplePlant(.82,-.26,.26,-.8,'hydrangea',.18,.5),
 samplePlant(1.18,-.22,.33,-.77,'foxglove',.16,.58),samplePlant(1.43,-.32,.62,-.75,'poppy',.22,.31),
 samplePlant(1.55,-.21,.77,-.34,'passion',.15,.64),
 samplePlant(-1.45,.03,-.8,.39,'cherry',.118,.62,true),samplePlant(-1.15,-.11,-.55,.53,'orchid',.175,.49,true),
 samplePlant(-.89,.04,-.44,.6,'lavender',.17,.36,true),samplePlant(-.69,.02,-.22,.82,'poppy',.25,.34,true),
 samplePlant(-.44,-.05,-.3,.56,'tulip',.18,.24,true),samplePlant(-.28,-.05,-.27,.53,'dahlia',.14,.11,true),
 samplePlant(.24,-.01,.17,.49,'cherry',.11,.52,true),samplePlant(.44,-.07,.22,.6,'anemone',.17,.31,true),
 samplePlant(.62,-.02,.23,.67,'peony',.26,.83,true),samplePlant(.86,.02,.3,.62,'cosmos',.15,.65,true),
 samplePlant(1.22,-.05,.35,.47,'passion',.17,.72,true),samplePlant(1.45,-.02,.76,.62,'cherry',.13,.43,true),
 samplePlant(1.62,-.15,.8,.18,'orchid',.153,.37,true),samplePlant(-1.6,-.06,-.78,.24,'hydrangea',.15,.27,true),
];
function kindFor(s,r){
 if(s.flower!=='mix')return s.flower;
 const mix=Object.entries(s.mix||{}).filter(([k,w])=>w>0&&speciesHas(k)),total=mix.reduce((a,[,w])=>a+w,0);
 if(!total)return 'rose';
 let v=r*total;
 for(const [k,w] of mix){if((v-=w)<=0)return k;}
 return mix[0][0];
}
const knownSpecies=new Set(['rose','sunflower','dahlia','peony','cherry','passion','orchid','foxglove','poppy','tulip','anemone','cosmos','lavender','hydrangea']);
const speciesHas=k=>knownSpecies.has(k);
const bloomScale={hydrangea:1.14,lavender:.9,tulip:1.08,cosmos:.95,anemone:1.02,foxglove:.92,cherry:.98};

export function garden(g,s){
 if(/^\s+$/u.test(g.ch))return [];
 const key=JSON.stringify([s.seed,g.id,g.ch,s.flower,s.mix,s.density,s.leaves,s.stem,s.spread,s.height,s.curve,s.bloom,s.asymmetry,s.placement]);
 const cacheKey=key+'|'+g.shape.advance;
 if(plants.has(cacheKey))return plants.get(cacheKey);
 const r=rng(hash(key)), result=[];
 const spread=s.spread??1, height=s.height??1;
 function add(i,cut=false){
  const m=r(),side=r()<.5?-1:1,down=s.placement==='letters'&&i!==0&&r()<.47;
  const out=s.placement==='canopy'?.13:0;
  const x=(r()-.5)*g.shape.advance*.58,y=s.placement==='meadow'?.11:cut?-.19:-.08-r()*.43;
  const dx=side*(.1+r()*.38+out)*s.stem*spread,dy=(down?1:-1)*(.37+r()*.45+out)*s.stem*height;
  const kind=kindFor(s,r());
  result.push({id:g.id+':'+i,x,y,dx,dy,side,curve:s.curve*(.2+r()*.72),kind,r:(.10+r()*.098)*s.bloom*(bloomScale[kind]||1),
   m,front:down||i>0&&r()<.34,leafs:Math.round((2+r()*2)*s.leaves),delay:i*.11,rot:(r()-.5)*s.asymmetry,cut});
 }
 const n=Math.min(5,Math.floor(s.density*1.8+r()));for(let i=0;i<n;i++)add(i);
 if(n)add(n,true);
 if(plants.size>3000)plants.clear();plants.set(cacheKey,result);return result;
}
function onStem(p,x,y,u,wind){
 const dx=p.dx+wind*.23, dy=p.dy;
 return [x+dx*u+Math.sin(Math.PI*u)*p.side*p.curve*.25,y+dy*u+Math.sin(TAU*u)*p.curve*.055];
}
function branch(b,c,from,to,width){
 b.stroke([from,[(from[0]+to[0])*.5,(from[1]+to[1])*.5+.036],to],c,width);
}
function plant(b,p,s,age,phase,scale,sample=false,cutAge=0){
 const t=age*s.speed-p.delay;
 if(t<=0)return;
 const c=s.colors;
 let tone=c;
 if(sample)tone={...c,petals:blend(c.petals,p.m>.5?'#ad484e':'#f3b9a2',Math.abs(p.m-.5)*1.7),accents:blend(c.accents,'#eeb889',p.m*.25)};
 const stemLight=blend(c.foliage,c.accents,.23),stemDark=blend(c.foliage,c.paper,.29);
 const wind=s.wind*(s.motion==='reach'? .8*Math.sin(phase+.22*p.m) : s.motion==='gust' ? .72*Math.sin(phase+p.m*3)+.45*Math.sin(3*phase+p.m) : Math.sin(phase+p.m*5)+.31*Math.sin(2*phase+p.m*TAU));
 const grow=ease(t/.63), x=p.x,y=p.y;
 b.group(0,0,scale);
 const points=[];
 for(let j=0;j<=13;j++)points.push(onStem(p,x,y,j/13*grow,wind));
 b.stroke(points,stemDark,.012);b.stroke(points,stemLight,.0044);
 for(let j=0;j<p.leafs;j++){
  const u=.18+.61*(j+.34)/Math.max(1,p.leafs);if(u>grow)continue;
  const [lx,ly]=onStem(p,x,y,u,wind), sign=j%2?1:-1;
  const a=Math.atan2(p.dy,p.dx)+sign*(.75+p.m*.81)+wind*.115;
  leaf(b,lx,ly,a,(.14+.15*Math.sin((j+1)*2+p.m)**2)*(sample?1.25:1),ease((t-u*.65)/.36),c,(j+p.m)%3/3);
 }
 if(s.placement==='canopy'&&!sample&&grow>.56){
  const u=.52,from=onStem(p,x,y,u,wind),j=ease((t-.4)/.6),to=[from[0]-p.side*.26*j,from[1]-.25*j];
  branch(b,stemLight,from,to,.007);b.group(...to,p.r*.51);flower(b,p.kind,tone,ease((t-.66)/.5),phase,p.m+.15,s.asymmetry,s.wind);b.end();
 }
 const open=clamp((t-.43)/.88);
 const clustered=p.kind==='cherry'||p.kind==='orchid'||p.kind==='foxglove';
 if(clustered){
  const count=p.kind==='foxglove'?7:p.kind==='orchid'?4:5;
  for(let j=0;j<count;j++){
   const u=p.kind==='foxglove'?.38+j*.10:p.kind==='orchid'?.53+j*.14:.71+j*.063;
   if(u>grow)continue;
   const p0=onStem(p,x,y,u,wind),jOpen=ease((t-.39-j*.067)/.64);
   const side=j%2?1:-1;
   const dx=(p.kind==='orchid'?p.side:side)*(p.kind==='foxglove'?.092:p.kind==='cherry'?.15:.11)*(1-j*.052)*jOpen;
   const py=p0[1]+(p.kind==='foxglove'?.055:p.kind==='cherry'?-.12:-.025)*jOpen;
   const p1=[p0[0]+dx,py];branch(b,stemLight,p0,p1,.006);
   const r=p.r*(p.kind==='foxglove'?1.14-j*.118:p.kind==='cherry'?.63+j*.03:.64+j*.074);
   b.group(...p1,r,r,p.kind==='foxglove'?-side*.3:p.rot+j*.2);
   if(p.kind==='foxglove'&&j>4){b.group(0,0,.65,.73);flower(b,p.kind,tone,jOpen*.78,phase,p.m,s.asymmetry,s.wind);b.end();}
   else flower(b,p.kind,tone,jOpen,phase,p.m+j*.13,s.asymmetry,s.wind);
   b.end();
  }
 }else if(open>0){
  const tip=onStem(p,x,y,grow,wind);
  if(open<.33){const u=ease(open/.33);leaf(b,...tip,-1.2,p.r*.7,1-u,c,p.m);}
  b.group(...tip,p.r,p.r,p.rot+wind*.21+(p.cut?Math.sin(cutAge*13)*Math.exp(-cutAge*7)*.28:0));
  flower(b,p.kind,tone,open,phase,p.m,s.asymmetry,s.wind);b.end();
 }
 b.end();
}

// The active word sends out a curling tendril. Space retracts it and
// releases the terminal bloom instead of growing a stem on the blank glyph.
function tendril(b,g,pose,s,cutAge){
 const grow=ease((pose.age*s.speed-.11)/.57);
 const retract=g.cut?1-.92*ease(cutAge/.23):1;
 const t=grow*retract*clamp(s.density,.15,1),points=[];
 if(t<.012)return;
 const sway=Math.sin(pose.phase+1.8)*s.wind*.08;
 b.group(g.cx,g.y,g.size);
 for(let i=0;i<=24;i++){
  const u=i/24*t, ang=u*3.45;
  points.push([g.shape.advance*.18+(u*.4+Math.sin(ang)*.09)*s.stem,-.25-Math.sin(Math.PI*u*.72)*(.16+s.curve*.16)+sway*u]);
 }
 b.stroke(points,blend(s.colors.foliage,s.colors.accents,.19),.0067);b.end();
}
export function loopPose(s,t,i,total){
 const u=((t/s.duration)%1+1)%1,p=u*TAU;
 const phase=s.motion==='gust'?p+Math.sin(p)*.72:s.motion==='reach'?p+i*.27:p;
 const growTime=2.2/Math.max(.15,s.speed);
 if(s.motion==='grow')return {phase,age:growTime*ease(Math.sin(Math.PI*u)**2),alpha:1};
 if(s.motion==='typed'){
  const start=.58*i/Math.max(1,total-1), fade=1-ease((u-.80)/.19);
  return {phase,age:Math.max(0,(u-start)*s.duration),alpha:ease((u-start)*19)*fade};
 }
 if(s.motion==='scatter'){
  const offset=(hash(String(i))%1000)/1000,start=.57*offset, fade=1-ease((u-.63-.14*offset)/.22);
  return {phase,age:growTime*ease((u-start)/.27)*fade,alpha:1};
 }
 return {phase,age:growTime,alpha:1};
}

// —— butterfly flight ————————————————————————————————————————————————
function flightAt(s,i,u,w,h){
 const seed=hash('flight'+(i+1)*97+(s.seed||0));
 const r1=((seed%997)/997),r2=(((seed>>>10)%997)/997),r3=(((seed>>>20)%997)/997);
 const mode=s.flight||'drift';
 let cx=w*(.5+(r1-.5)*.14+(i%3-1)*.045),cy=h*(.45+(r2-.5)*.16+(i%2?-.045:.04));
 let rx=w*(.3+.06*r3),ry=h*(.18+.05*r1);
 if(mode==='flutter'){rx=w*.27;ry=h*.17;}
 else if(mode==='hover'){rx=w*.11;ry=h*.075;cy=h*(.4+(r2-.5)*.2);}
 else if(mode==='float'){rx=w*.23;ry=h*.11;cy=h*.3;}
 else if(mode==='parade'){rx=w*.4;ry=h*.1;cy=h*(.58+(r2-.5)*.06);}
 else if(mode==='swarm'){rx=w*.19;ry=h*.13;}
 let x=cx+rx*Math.cos(u+r1*TAU);
 let y=cy+ry*Math.sin(u*2+r2*TAU);
 if(mode==='flutter'){x+=Math.sin(u*7+r1*9)*w*.018;y+=Math.cos(u*9+r2*5)*h*.014;}
 if(mode==='hover'){y+=Math.sin(u*3)*h*.012;}
 if(mode==='float'){y+=Math.sin(u*5+r3*6)*h*.02;}
 return {x,y};
}
function kindsFor(s,count){
 const mixed=butterflyList.map(k=>k.key);
 if(s.butterflyType&&s.butterflyType!=='mixed'&&mixed.includes(s.butterflyType))return new Array(count).fill(s.butterflyType);
 const seed=hash('flock'+(s.seed||0));
 return Array.from({length:count},(_,i)=>mixed[(seed+i*3)%mixed.length]);
}
function atmosphere(b,w,h,s,c,phase){
 if(s.aura>0){
  const glow=blend(c.accents,c.petals,.4);
  b.radialFill(w*.5,h*.47,Math.max(w,h)*.6,[[0,rgba(glow,.24*s.aura)],[.45,rgba(glow,.1*s.aura)],[1,rgba(glow,0)]]);
 }
 if(s.vignette>0){
  const shade=blend(c.paper,'#000000',.55);
  b.radialFill(w*.5,h*.5,Math.max(w,h)*.74,[[0,rgba(shade,0)],[.52,rgba(shade,0)],[1,rgba(shade,.6*s.vignette)]]);
 }
 if(s.grain>0)b.grain(w,h,c.text,.13*s.grain,(s.seed||1)%97);
 const motes=Math.round(s.motes||0);
 if(motes>0){
  for(let i=0;i<motes;i++){
   const seed=hash('mote'+i+(s.seed||0));
   const x=w*(((seed%997)/997)*.92+.04)+Math.sin(phase*.7+i)*w*.006;
   const y=h*((((seed>>>10)%997)/997)*.82+.08)+Math.cos(phase*.9+i*1.7)*h*.008;
   const r=Math.min(w,h)*(.0016+.0026*((seed>>>20)%10)/10);
   b.group(x,y,1,1,0,.18+.28*((seed>>>3)%10)/10);
   b.dot(0,0,r,blend(c.accents,c.text,.35));
   b.end();
  }
 }
}

export function paint(ctx,scene){
 const {w,h,settings:s,letters,time=0,loop=false,sample=false,transparent=false,now=0,paused=false,reduced=false,caret=false}=scene;
 const b=painter(ctx), c=s.colors, phase=((time/s.duration)%1)*TAU;
 if(!transparent){
  b.rect(0,0,w,h,c.paper);
  atmosphere(b,w,h,s,c,phase);
 }
 const living=letters.filter(g=>!/^\s+$/u.test(g.ch));
 const activeId=letters.filter(g=>g.dead==null).at(-1)?.id;
 const poses=living.map((g,i)=>{
  const pose=loop?loopPose(s,time,i,living.length):{phase,alpha:1,age:reduced?3/s.speed:Math.max(0,(now-g.birth)/1000)};
  const d=g.dead==null?1:1-ease((now-g.dead)/320);
  return {g,pose,d};
 });
 const layer=front=>{
  if(sample&&living.length){
   const size=living[0].size, x=w/2,y=h*.508+.29*size;
   const fit=Math.min(size*.89,w*.175,h*.23);
   b.group(x,y);
   const pose=loop?loopPose(s,time,0,1):{age:3/s.speed,phase,alpha:1};
   for(const p of specimenPlants)if(p.front===front)plant(b,p,s,pose.age*pose.alpha,pose.phase,fit,true);
   b.end();
  }else for(const {g,pose,d} of poses){
   if(d<.005||pose.alpha<.005)continue;
   b.group(g.cx,g.y,1,1,0,pose.alpha*d);
   const cutAge=loop?Math.max(0,pose.age-.38):reduced?3/s.speed:Math.max(0,(now-g.cutBirth)/1000);
   if(!front&&s.placement==='letters'&&(g.id===activeId||(g.cut&&cutAge<.28)))tendril(b,g,pose,s,cutAge);
   for(const p of garden(g,s)){
    if(p.front!==front||(p.cut&&!g.cut))continue;
    plant(b,p,s,(p.cut?cutAge:pose.age)*d,pose.phase,g.size,false,cutAge);
   }
   b.end();
  }
 };
 layer(false);
 for(const {g,pose,d} of poses){
  if(d<.005||pose.alpha<.005)continue;
  const enter=sample||loop||paused||reduced?1:ease((now-g.birth)/145);
  b.group(g.x,g.y+(1-enter)*g.size*.085,g.size,g.size,0,pose.alpha*d*enter);
  b.glyph(g.shape,c.text);b.end();
 }
 layer(true);
 // butterflies hover between the planting and the letterforms
 const count=clamp(Math.round(s.butterflies??0),0,8);
 if(count>0&&living.length){
  const kinds=kindsFor(s,count), rand=rng(hash('bfs'+(s.seed||0)));
  for(let i=0;i<count;i++){
   const off=i*2.39996323+rand()*.4;
   const u=phase+off;
   const p0=flightAt(s,i,u,w,h), p1=flightAt(s,i,u+.02,w,h);
   const angle=Math.atan2(p1.y-p0.y,p1.x-p0.x)+Math.PI/2;
   const depth=.78+.34*((i*37+((s.seed||0)%17))%10)/10;
   const r=Math.min(w,h)*(.019+.006*((i%3)/2))*s.butterflySize*depth;
   butterfly(b,p0.x,p0.y,r,phase+off,c,angle,kinds[i],{harmony:s.butterflyTint??.38,flap:s.butterflyBeat??1,offset:i*2.1,alpha:.84+.16*depth});
  }
 }
 if(caret&&!sample){
  const last=letters.filter(l=>l.dead==null).at(-1), on=paused||reduced||now%1100<630;
  if(on){const x=last?last.x+last.advance*last.size+w*.008:w*.5;const y=last?last.y-last.size*.62:h*.455;
   b.rect(x,y,1,Math.max(18,last?last.size*.72:46),blend(c.text,c.paper,.22));}
 }
 return b;
}
