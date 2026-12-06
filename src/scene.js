import {clamp,ease,hash,rng,TAU} from './config.js';
import {blend,painter} from './draw.js';
import {glyph} from './fonts.js';
import {butterfly,flower,leaf} from './botany.js';

function linesFor(items,s,limit){
 const lines=[[]];let width=0, word=[];
 const flush=()=>{
  const sum=word.reduce((a,g)=>a+g.advance,0);
  if(width>0&&width+sum>limit/s){lines.push([]);width=0;}
  for(const g of word){
   if(width>0&&width+g.advance>limit/s){lines.push([]);width=0;}
   lines.at(-1).push(g);width+=g.advance;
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
 const data=items.map(g=>{const shape=glyph(s.font,g.ch);return {...g,shape,advance:g.ch==='\n'?0:Math.max(.065,shape.advance+s.tracking+(g.ch===' '?.025:0))};});
 const longest=data.reduce((a,g)=>g.ch==='\n'?[a[0],Math.max(a[1],a[0])].map((v,i)=>i?v:0):[a[0]+g.advance,a[1]],[0,0]);
 const desired=limit/Math.max(longest[0],longest[1],.01);
 size=Math.min(size,Math.max(desired,size*.64));
 let lines=linesFor(data,size,limit);
 for(let i=0;i<12&&((lines.length-1)*s.lineHeight+1.05)*size>h*.6;i++){
  size*=.85;lines=linesFor(data,size,limit);
 }
 const centerY=h*(isPoster?.49:isSample?.508:.50);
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
 samplePlant(-1.19,-.32,-.73,-.76,'poppy',.24,.58),samplePlant(-1.09,-.2,-.8,-.32,'cherry',.13,.63),
 samplePlant(-1.21,-.23,-.38,-1.03,'dahlia',.19,.49),samplePlant(-.97,-.24,-.19,-.88,'peony',.27,.41),
 samplePlant(-.58,-.22,.14,-.67,'cherry',.105,.22),samplePlant(-.32,-.43,.14,-.71,'poppy',.31,.61),
 samplePlant(.07,-.38,.35,-.86,'dahlia',.18,.2),samplePlant(.62,-.32,.31,-.67,'cherry',.135,.36),
 samplePlant(1.18,-.21,.32,-.76,'foxglove',.16,.58),samplePlant(1.43,-.31,.61,-.74,'poppy',.22,.31),
 samplePlant(1.53,-.2,.76,-.33,'passion',.15,.64),
 samplePlant(-1.43,.03,-.8,.39,'cherry',.118,.62,true),samplePlant(-1.12,-.1,-.55,.53,'orchid',.175,.49,true),
 samplePlant(-.69,.02,-.22,.82,'poppy',.25,.34,true),samplePlant(-.28,-.04,-.27,.53,'dahlia',.14,.11,true),
 samplePlant(.24,-.01,.17,.49,'cherry',.11,.52,true),samplePlant(.62,-.02,.23,.67,'peony',.26,.83,true),
 samplePlant(1.22,-.04,.35,.47,'passion',.17,.72,true),samplePlant(1.45,-.02,.76,.62,'cherry',.13,.43,true),
 samplePlant(1.61,-.15,.8,.18,'orchid',.153,.37,true),
];
function kindFor(s,r){
 if(s.flower!=='mix')return s.flower;
 const mix=Object.entries(s.mix).filter(([,w])=>w>0),total=mix.reduce((a,[,w])=>a+w,0);
 let v=r*total;
 for(const [k,w] of mix){if((v-=w)<=0)return k;}
 return 'rose';
}
export function garden(g,s){
 if(/^\s+$/u.test(g.ch))return [];
 const key=JSON.stringify([s.seed,g.id,g.ch,s.flower,s.mix,s.density,s.leaves,s.stem,s.curve,s.bloom,s.asymmetry,s.placement]);
 const cacheKey=key+'|'+g.shape.advance;
 if(plants.has(cacheKey))return plants.get(cacheKey);
 const r=rng(hash(key)), result=[];
 function add(i,cut=false){
  const m=r(),side=r()<.5?-1:1,down=s.placement==='letters'&&i!==0&&r()<.47;
  const out=s.placement==='canopy'?.13:0;
  const x=(r()-.5)*g.shape.advance*.58,y=s.placement==='meadow'?.11:cut?-.19:-.08-r()*.43;
  const dx=side*(.1+r()*.38+out)*s.stem,dy=(down?1:-1)*(.37+r()*.45+out)*s.stem;
  const kind=kindFor(s,r());
  result.push({id:g.id+':'+i,x,y,dx,dy,side,curve:s.curve*(.2+r()*.72),kind,r:(.10+r()*.098)*s.bloom,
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
export function paint(ctx,scene){
 const {w,h,settings:s,letters,time=0,loop=false,sample=false,transparent=false,now=0,paused=false,reduced=false,caret=false}=scene;
 const b=painter(ctx), c=s.colors, phase=((time/s.duration)%1)*TAU;
 if(!transparent)b.rect(0,0,w,h,c.paper);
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
 if((s.butterfly||s.motion==='visitor')&&living.length){
  const u=s.motion==='visitor'?phase-.55:phase+.6;
  butterfly(b,w*.5+w*.225*Math.cos(u),h*(sample?.394:.34)+h*.071*Math.sin(2*u),Math.min(w,h)*(sample?.019:.014),phase,c,Math.sin(u)*.5-.3);
 }
 if(caret&&!sample){
  const last=letters.filter(l=>l.dead==null).at(-1), on=paused||reduced||now%1100<630;
  if(on){const x=last?last.x+last.advance*last.size+w*.008:w*.5;const y=last?last.y-last.size*.62:h*.455;
   b.rect(x,y,1,Math.max(18,last?last.size*.72:46),blend(c.text,c.paper,.22));}
 }
 return b;
}
