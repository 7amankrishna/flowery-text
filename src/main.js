import './style.css';
import {defaults,specimen as specimenSettings,palettes,paletteColors,species,bouquets,motions,flights,textCases,ratios,split,clamp} from './config.js';
import {faces,loadFonts,clearGlyphCache} from './fonts.js';
import {flower} from './botany.js';
import {butterfly,butterflyList} from './butterflies.js';
import {painter} from './draw.js';
import {layout,paint} from './scene.js';
import {GardenText} from './model.js';
import {icons} from './icons.js';
import {animate,download,encoderConfig,still} from './export.js';

const $=id=>document.getElementById(id), input=$('typeInput'), stage=$('stage'), canvas=$('garden'), ctx=canvas.getContext('2d');
const storeKey='type-garden-studio-v1', sampleWord='in bloom';
let saved={};try{saved=JSON.parse(localStorage.getItem(storeKey)||'{}')||{};}catch{}
let s={...structuredClone(defaults),...saved.settings};
s.mix={...defaults.mix,...(saved.settings?.mix||{})};
s.colors={...defaults.colors,...(saved.settings?.colors||{})};
if(saved.settings&&saved.settings.butterflies===undefined&&saved.settings.butterfly!==undefined)s.butterflies=saved.settings.butterfly?3:0;
const model=new GardenText(saved.items||[]);
let custom=Array.isArray(saved.custom)?saved.custom:[];
let looks=Array.isArray(saved.looks)?saved.looks:[];
let intro=saved.intro!==false;
let mode='type', isOpen=false, tab='Flowers', sample=saved.sample!==false&&!model.text, planted=Boolean(saved.planted), sampleEdited=Boolean(saved.sampleEdited);
let paused=false, audition=false, clock=0, liveTime=0, lastFrame=0, composed=false, lastScene=null, lastPaintKey='', removed=[], dirty=true;
let transition=null;
let w=1,h=1,dx=1,dy=1, cachedLayout=null, job=null, exportMessage='', progress=null, codec=null, codecKey='', toastTimer, studioScroll=0;
let drag=null;
const reduce=matchMedia('(prefers-reduced-motion: reduce)'), phone=matchMedia('(max-width:860px)'), coarse=matchMedia('(pointer:coarse)');
const sampleItems=split(sampleWord).map((ch,i)=>({id:String(i),ch,birth:-1e6}));
const tabs=['Flowers','Typography','Color','Motion','Export'];
const option=(value,label)=>{const n=document.createElement('option');n.value=value;n.textContent=label;return n;};
const setOptions=(el,entries,value)=>{el.replaceChildren(...entries.map(([k,n])=>option(k,n)));el.value=value;};
const paletteEntries=()=>[...palettes,...custom].map(p=>[p[0],p[0]]).concat(s.palette==='Custom colors'?[['Custom colors','Custom colors']]:[]);
const editable=el=>el?.closest('input,textarea,select,[contenteditable=true]');
const control=el=>el?.closest('button,a,summary,[role=tab]');
const findPalette=name=>[...palettes,...custom].find(p=>p[0]===name);
const fmtPct=v=>`${Math.round(v*100)}%`;
const fmtTimes=v=>`${(+v).toFixed(2)}×`;
function save(){try{localStorage.setItem(storeKey,JSON.stringify({settings:s,items:model.items.map(({ch,id})=>({ch,id})),custom,looks,sample,planted,sampleEdited,intro}));}catch{/* Storage is optional. */}}
function invalidate(){dirty=true;cachedLayout=null;}
function notice(text){clearTimeout(toastTimer);const el=$('toast');el.hidden=false;el.textContent=text;toastTimer=setTimeout(()=>el.hidden=true,3600);}
function focusType(){if(mode==='type'&&(!isOpen||!phone.matches))input.focus({preventScroll:true});}
function refocusDesktop(){if(!coarse.matches&&!isOpen&&mode==='type')focusType();}
function syncInputs(source){
 for(const el of [input,$('posterWords'),$('studioWords')])if(el&&el!==source&&el.value!==model.text)el.value=model.text;
 if(source&&source.value!==model.text)source.value=model.text;
}
const flowerLabel=()=>s.flower==='mix'?'Mixed garden':(species[s.flower]||'Rose');
if(!motions[s.motion])s.motion=defaults.motion;
if(!flights[s.flight])s.flight=defaults.flight;
if(s.flower!=='mix'&&!species[s.flower])s.flower=defaults.flower;
if(!ratios[s.ratio])s.ratio=defaults.ratio;
if(!faces[s.font])s.font=defaults.font;
if(!textCases[s.textCase])s.textCase=defaults.textCase;
if(s.butterflyType!=='mixed'&&!butterflyList.some(b=>b.key===s.butterflyType))s.butterflyType='mixed';
if(s.palette!=='Custom colors'&&!findPalette(s.palette))s.palette='Custom colors';
for(const key of Object.keys(defaults.mix))if(!Number.isFinite(+s.mix[key]))s.mix[key]=defaults.mix[key];
if(!Number.isFinite(+s.butterflies))s.butterflies=defaults.butterflies;
function summary(){
 const n=split(model.text).filter(c=>!/^\s$/u.test(c)).length;
 const plants=n?`${n} letter${n===1?'':'s'}`:sample?'Sample garden':'Empty garden';
 return `${plants} · ${flowerLabel()} · ${s.butterflies?`${s.butterflies} butterfly${s.butterflies===1?'':'s'}`:'no butterflies'}`;
}
function syncChrome(){
 const p=mode==='poster', showSample=!p&&sample&&!model.text, isEmpty=!showSample&&!model.text;
 $('typeMode').setAttribute('aria-pressed',String(!p));$('posterMode').setAttribute('aria-pressed',String(p));
 $('posterTools').hidden=!p;input.hidden=p;$('specimen').hidden=!showSample;$('empty').hidden=showSample||Boolean(model.text);
 $('empty').querySelector('p').textContent=p?'Type words to print':'Type to grow.';
 $('empty').querySelector('.empty-copy').textContent=p?'Your poster appears here, word by word.':'Every letter plants its own blooms.';
 $('empty').querySelector('.empty-actions').hidden=p;
 stage.dataset.poster=p;stage.dataset.empty=isEmpty;
 document.querySelector('.key-hints').hidden=p;
 $('stageLabel').textContent=p?'POSTER PREVIEW':'LIVE CANVAS';$('figure').textContent=p?'FIG. 02 / POSTER':'FIG. 01 / TYPE';
 const letters=split(model.text).filter(c=>!/^\s$/u.test(c)).length;
 $('stageFoot').textContent=model.text?`${letters} LETTER${letters===1?'':'S'} · ${s.palette.toUpperCase()}`:'A STUDY IN TYPE & FLORA';
 $('stageStatus').textContent=showSample?'◌  SAMPLE GARDEN':paused?'Ⅱ  PAUSED':p?'◌  LOOP PREVIEW':model.text?'◌  GARDEN GROWING':'◌  READY TO PLANT';
 stage.style.setProperty('--canvas-ui',showSample&&!sampleEdited?'#b6a0a5':s.colors.text);
 stage.dataset.specimen=showSample&&!sampleEdited;stage.classList.toggle('has-sample',showSample);
 $('undo').disabled=!model.past.length;$('redo').disabled=!model.future.length;$('clearGarden').disabled=!model.text;
 $('paletteLabel').textContent=s.palette;
 for(const el of $('swatches').children)el.setAttribute('aria-pressed',String(el.dataset.palette===s.palette));
 $('posterMotion').value=s.motion;
 setOptions($('posterPalette'),paletteEntries(),s.palette);
 const [pw,ph]=ratios[s.ratio];$('posterInfo').textContent=`${pw} × ${ph} · ${s.duration}s · 30 fps`;
 const sum=$('studioSummary');if(sum)sum.textContent=summary();
 const coach=$('coach');
 if(coach)coach.hidden=!(intro&&!model.text&&!showSample)||isOpen||p;
}
function observeRemoval(old,clear=false){
 transition=!clear&&!sample&&!paused&&!reduce.matches&&mode==='type'&&lastScene?{at:liveTime,old:new Map(lastScene.letters.filter(g=>g.dead==null).map(g=>[g.id,g]))}:null;
 if(mode==='poster'||reduce.matches||paused||clear){removed=[];return;}
 const next=new Map(model.items.map(g=>[g.id,g]));
 if(lastScene)for(const g of lastScene.letters){
  if(g.dead!=null||!old.some(x=>x.id===g.id&&x.ch===g.ch))continue;
  const replacement=next.get(g.id);if(!replacement||replacement.ch!==g.ch)removed.push({...g,dead:liveTime});
 }
}
function edit(text,source=null,clear=false){
 const old=model.items;
 if(!model.replace(text,liveTime-(paused?3000/s.speed:0))){
  if(clear&&sample){sample=false;save();syncChrome();invalidate();}
  syncInputs(source);return;
 }
 sample=false;planted=false;audition=false;intro=false;observeRemoval(old,clear);syncInputs(source);syncChrome();invalidate();save();
}
function history(redo=false){
 const old=model.items;
 if(!model.restore(redo))return;
 sample=false;planted=false;audition=false;observeRemoval(old);syncInputs();syncChrome();invalidate();save();
}
const invalidationKeys=['flower','mix','seed','size','font','stem','leaves','placement','bloom','density','curve','asymmetry','tracking','lineHeight','align','spread','height','wordSpacing','textCase','lift'];
function change(key,val,{refresh=false,reseed=false,quiet=false}={}){
 if(sample&&key!=='ratio'&&key!=='scale')sampleEdited=true;
 if(invalidationKeys.includes(key))planted=false;
 if(key==='butterflies')s={...s,butterflies:clamp(Math.round(val),0,8)};
 else s={...s,[key]:val};
 if(reseed)model.items=model.items.map(g=>({...g,birth:liveTime}));
 if(key==='motion'){clock=0;audition=mode==='type'&&Boolean(model.text||sample);}
 syncChrome();if(key==='ratio')resize();invalidate();save();
 if(refresh&&isOpen)renderPanel(true);
}
function applyPalette(name){
 const p=findPalette(name);
 if(!p)return;
 if(sample)sampleEdited=true;
 s={...s,palette:name,colors:paletteColors(p)};syncChrome();invalidate();save();refreshSwatches();
 if(isOpen&&tab==='Color')renderPanel(true);
}
function setMotion(id){s={...s,motion:id,duration:motions[id][1]};clock=0;audition=mode==='type'&&Boolean(model.text||sample);change('motion',id,{refresh:true});}
function regrow(){
 const seed=crypto.getRandomValues(new Uint32Array(1))[0];clock=0;audition=false;change('seed',seed,{refresh:true,reseed:true});
 notice(`Garden regrown · seed ${seed}`);
}
function applyBouquet(b){
 const p=findPalette(b.palette);
 if(sample)sampleEdited=true;
 s={...s,flower:'mix',mix:{...b.mix},butterflies:b.butterflies,butterflyType:b.butterflyType,flight:b.flight};
 if(p){s.palette=p[0];s.colors=paletteColors(p);}
 if(b.motion){s.motion=b.motion;s.duration=motions[b.motion][1];}
 s.seed=7+((Date.now()/1000|0)%100);
 clock=0;audition=mode==='type'&&Boolean(model.text||sample);syncChrome();invalidate();save();refreshSwatches();
 if(isOpen)renderPanel(true);
 notice(`${b.name} planted · ${b.palette}`);
}
function surprise(){
 if(sample)sampleEdited=true;
 const b=bouquets[Math.floor(Math.random()*bouquets.length)], p=palettes[Math.floor(Math.random()*palettes.length)];
 s={...s,flower:'mix',mix:{...b.mix},palette:p[0],colors:paletteColors(p),butterflies:1+Math.floor(Math.random()*4),butterflyType:b.butterflyType,flight:b.flight,motion:b.motion,duration:motions[b.motion][1],seed:crypto.getRandomValues(new Uint32Array(1))[0]};
 clock=0;audition=mode==='type'&&Boolean(model.text||sample);syncChrome();invalidate();save();refreshSwatches();
 if(isOpen)renderPanel(true);
 notice(`${b.name} · ${p[0]}`);
}
function resetKeys(keys,label='section'){
 if(sample)sampleEdited=true;
 for(const k of keys)s={...s,[k]:structuredClone(defaults[k])};
 if(keys.includes('palette'))s.colors={...defaults.colors};
 clock=0;syncChrome();invalidate();save();if(keys.includes('palette'))refreshSwatches();if(isOpen)renderPanel(true);notice(`${label} reset.`);
}
function resetAll(){
 s={...structuredClone(defaults)};clock=0;sampleEdited=true;syncChrome();invalidate();save();if(isOpen)renderPanel();notice('Every setting is back to the house style.');
}
function chooseMode(next){
 if(next===mode)return;
 mode=next;audition=false;clock=0;removed=[];syncInputs();syncChrome();resize();invalidate();if(isOpen&&tab==='Export')renderPanel(true);refocusDesktop();
}
function studioRole(modal){
 $('studio').setAttribute('role',modal?'dialog':'complementary');
 if(modal)$('studio').setAttribute('aria-modal','true');else $('studio').removeAttribute('aria-modal');
}
function openStudio(next,category=tab){
 if(next&&!isOpen&&category)tab=category;
 isOpen=next;tab=category;
 $('studio').hidden=!next;$('studioToggle').setAttribute('aria-expanded',String(next));
 document.querySelector('.studio-plus').textContent=next?'−':'+';
 const modal=next&&phone.matches;studioRole(modal);document.querySelector('.workbench').inert=modal;document.querySelector('.footer').inert=modal;
 document.querySelector('.modes').inert=modal;document.querySelector('.brand').inert=modal;
 document.body.classList.toggle('studio-open',modal);
 if(!next)document.body.classList.remove('studio-tall');
 if(next){
  renderPanel();
  (modal?$('studioClose'):$(`tab-${tab}`))?.focus({preventScroll:true});
 }else{
  $('studio').classList.remove('is-tall','dragging');
  $('studio').style.transform='';
  $('studioSize').setAttribute('aria-label','Expand studio');
  $('studioSize').setAttribute('title','Expand studio');
  $('studioSize').style.transform='';
  if(phone.matches)$('studioToggle').focus({preventScroll:true});
 }
 syncChrome();resize();invalidate();
}
function chooseTab(k,focus=false){tab=k;renderPanel();if(focus)$(`tab-${k}`).focus();}
const btn=(label,fn,extra='')=>{const e=document.createElement('button');e.type='button';e.className='button '+extra;e.textContent=label;e.addEventListener('click',fn);return e;};
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function labeled(label,node){const n=el('label','field',label);n.append(node);return n;}
function selectField(label,entries,value,fn){const n=el('select');n.id='select-'+label.toLowerCase().replaceAll(' ','-');setOptions(n,entries,value);n.addEventListener('change',()=>fn(n.value));return labeled(label,n);}
function range(label,key,min,max,step,display=v=>String(+v.toFixed(2)),fn=v=>change(key,v),value){
 const v=value!==undefined?value:(key==='timeline'?clock:s[key]??min),n=el('label','field'),row=el('span','range-label',label),out=el('span','range-value',display(v));out.setAttribute('aria-hidden','true');
 const f=el('input');f.type='range';f.min=min;f.max=max;f.step=step;f.value=clamp(v,min,max);f.id='range-'+key;f.setAttribute('aria-label',label);f.dataset.setting=key;n.htmlFor=f.id;row.append(out);n.append(row,f);
 f.addEventListener('input',()=>{out.textContent=display(+f.value);fn(+f.value);});return n;
}
function segmented(label,entries,value,fn){
 const wrap=el('div','segmented-field'),lab=el('span','segmented-label',label),row=el('div','segmented');
 row.setAttribute('role','group');row.setAttribute('aria-label',label);
 for(const [k,name] of entries){
  const b=el('button','segment',name);b.type='button';b.setAttribute('aria-pressed',String(k===value));
  b.addEventListener('click',()=>{fn(k);if(!row.isConnected)return;for(const other of row.children)other.setAttribute('aria-pressed',String(other.dataset.value===k));});
  b.dataset.value=k;row.append(b);
 }
 wrap.append(lab,row);return wrap;
}
function chipRow(entries,value,fn,cls=''){
 const row=el('div','chips '+cls);
 for(const [k,name] of entries){
  const b=el('button','chip'+(k===value?' is-on':''),name);b.type='button';b.dataset.value=k;b.setAttribute('aria-pressed',String(k===value));
  b.addEventListener('click',()=>{fn(k);for(const o of row.children)o.classList.toggle('is-on',o.dataset.value===k);});
  row.append(b);
 }
 return row;
}
function section(title,hint,reset,resetLabel='Reset'){
 const sec=el('section','panel-section'),head=el('div','section-head');
 head.append(el('h3','section-title',title));
 if(reset){const b=el('button','link-button',resetLabel);b.type='button';b.addEventListener('click',reset);head.append(b);}
 sec.append(head);
 if(hint)sec.append(el('p','section-hint',hint));
 return sec;
}
function thumbnail(id,ratio=1){
 const cv=document.createElement('canvas');cv.width=96;cv.height=88;cv.setAttribute('aria-hidden','true');
 const g=cv.getContext('2d');g.fillStyle=s.colors.paper;g.fillRect(0,0,96,88);
 const b=painter(g), colors={...s.colors};
 if(id==='mix'){
  for(const [kind,x,y,r] of [['cherry',28,44,17],['poppy',63,31,20],['dahlia',59,63,15]]){b.group(x,y,r);flower(b,kind,colors,1,0,.5,.44,0,true);b.end();}
  return cv;
 }
 if(id==='foxglove'){
  b.stroke([[32,81],[47,51],[48,15]],colors.foliage,1.5);
  for(let i=0;i<6;i++){const x=46+(i%2?1:-1)*(11-i),y=67-i*9,r=23-i*2.4;b.stroke([[48,y-5],[x,y-4]],colors.foliage,1.1);b.group(x,y,r,r,(i%2?.25:-.25));flower(b,id,colors,1,0,.51,.44,0,true);b.end();}
  return cv;
 }
 if(id==='lavender'){
  b.group(48,46,46*ratio);flower(b,id,colors,1,0,.51,.44,0,true);b.end();
  return cv;
 }
 if(id==='tulip'){
  b.group(48,47,26*ratio);flower(b,id,colors,1,0,.51,.44,0,true);b.end();
  return cv;
 }
 if(id==='hydrangea'||id==='anemone'){
  b.group(48,45,38*ratio);flower(b,id,colors,1,0,.51,.44,0,true);b.end();
  return cv;
 }
 b.group(48,44,32*ratio);flower(b,id,colors,1,0,.51,.44,0,true);b.end();
 return cv;
}
function butterflyThumb(key){
 const cv=document.createElement('canvas');cv.width=88;cv.height=70;cv.setAttribute('aria-hidden','true');
 const g=cv.getContext('2d');g.fillStyle=s.colors.paper;g.fillRect(0,0,88,70);
 const b=painter(g);
 if(key==='mixed'){
  const keys=butterflyList.slice(0,4).map(k=>k.key);
  keys.forEach((k,i)=>butterfly(b,26+(i%2)*32,22+Math.floor(i/2)*28,13,.6+i,s.colors,i%2?.2:-.2,k,{harmony:s.butterflyTint,flap:s.butterflyBeat,offset:i}));
  return cv;
 }
 butterfly(b,44,36,24,.7,s.colors,0,key,{harmony:s.butterflyTint,flap:s.butterflyBeat});
 return cv;
}
const flowerOrder=[...Object.keys(species),'mix'];
function flowerGrid(){
 const grid=el('div','flower-grid');
 for(const key of flowerOrder){
  const name=key==='mix'?'Mixed garden':species[key];
  const card=el('button','flower-card');card.type='button';card.id='flower-'+key;card.setAttribute('aria-pressed',String(s.flower===key));
  card.title=name;card.append(thumbnail(key));card.append(el('span','flower-name',name));
  card.addEventListener('click',()=>change('flower',key,{refresh:true}));
  grid.append(card);
 }
 return grid;
}
function bouquetThumb(b){
 const cv=document.createElement('canvas');cv.width=84;cv.height=84;cv.setAttribute('aria-hidden','true');
 const colors=paletteColors(findPalette(b.palette)||palettes[0]),g=cv.getContext('2d');
 g.fillStyle=colors.paper;g.fillRect(0,0,84,84);
 const br=painter(g);
 const kinds=Object.entries(b.mix).filter(([,w])=>w>0).sort((a,c)=>c[1]-a[1]).map(([k])=>k);
 const spots=[[27,34,20],[54,40,16],[38,58,19]];
 spots.forEach(([x,y,r],i)=>{br.group(x,y,r);flower(br,kinds[i%Math.max(1,kinds.length)]||'rose',colors,1,0,.5,.44,0,true);br.end();});
 butterfly(br,66,17,9,.7,colors,0,'monarch',{harmony:.35});
 return cv;
}
function bouquetGrid(){
 const grid=el('div','bouquet-grid');
 for(const b of bouquets){
  const p=findPalette(b.palette)||palettes[0];
  const card=el('button','bouquet-card');card.type='button';
  const copy=el('span','bouquet-copy');copy.append(el('b','',b.name),el('small','',b.palette));
  const sw=el('span','bouquet-swatches');
  for(const col of [p[1],p[2],p[3],p[4]]){const d=el('i');d.style.background=col;sw.append(d);}
  copy.append(sw);
  card.append(bouquetThumb(b),copy);
  card.addEventListener('click',()=>applyBouquet(b));
  grid.append(card);
 }
 return grid;
}
function paletteGrid(){
 const grid=el('div','palette-grid');
 for(const p of [...palettes,...custom]){
  const card=el('button','palette-card');card.type='button';card.setAttribute('aria-pressed',String(p[0]===s.palette));card.title=p[0];
  const sw=el('span','palette-mini');
  for(const col of [p[1],p[2],p[3],p[4]]){const i=el('i');i.style.background=col;sw.append(i);}
  card.append(sw,el('span','palette-name',p[0]));
  card.addEventListener('click',()=>applyPalette(p[0]));
  grid.append(card);
 }
 return grid;
}
function colorRow(label,key,onChange){
 const row=el('label','color-row'),name=el('span','color-name',label),field=el('span','color-field'),f=el('input'),hex=el('input','hex-input');
 f.type='color';f.value=s.colors[key];f.setAttribute('aria-label',label+' color');
 hex.type='text';hex.value=s.colors[key].toUpperCase();hex.maxLength=7;hex.spellcheck=false;hex.setAttribute('aria-label',label+' hex value');
 const apply=(value,fromHex=false)=>{
  if(!/^#[0-9a-f]{6}$/i.test(value))return;
  if(sample)sampleEdited=true;
  s={...s,colors:{...s.colors,[key]:value},palette:'Custom colors'};
  f.value=value;hex.value=value.toUpperCase();syncChrome();invalidate();save();
  if(!fromHex&&isOpen&&tab==='Color')updatePaletteSelection();
 };
 f.addEventListener('input',()=>apply(f.value));
 f.addEventListener('change',()=>{if(isOpen&&tab==='Color')renderPanel(true);});
 hex.addEventListener('change',()=>{let v=hex.value.trim();if(v&&v[0]!=='#')v='#'+v;if(/^#[0-9a-f]{6}$/i.test(v))apply(v,true);else hex.value=s.colors[key].toUpperCase();});
 field.append(f,hex);row.append(name,field);return row;
}
function updatePaletteSelection(){
 for(const card of document.querySelectorAll('.palette-card'))card.setAttribute('aria-pressed',String(card.title===s.palette));
 const sel=$('posterPalette');if(sel)sel.value=s.palette;
}
function exportGrid(){
 const grid=el('div','export-grid');
 for(const [label,kind,primary] of [['PNG still','png',true],['Transparent PNG','transparent'],['SVG vector','svg'],['MP4 loop','mp4'],['PNG frames ZIP','zip']]){
  const n=btn(label,()=>exportNow(kind),primary?'primary':'');n.id='export-'+kind;grid.append(n);
 }
 return grid;
}
const lookChip=look=>{
 const wrap=el('span','look-chip'),b=el('button','look-apply',look.name);b.type='button';b.title='Apply this look';
 b.addEventListener('click',()=>applyLook(look));
 const del=el('button','look-delete','×');del.type='button';del.setAttribute('aria-label',`Delete ${look.name}`);
 del.addEventListener('click',()=>{looks=looks.filter(l=>l!==look);save();renderPanel(true);notice(`${look.name} deleted.`);});
 wrap.append(b,del);return wrap;
};
function applyLook(look){
 const copy=structuredClone(look.settings);
 if(sample)sampleEdited=true;
 s={...structuredClone(defaults),...copy};
 s.mix={...defaults.mix,...(copy.mix||{})};
 s.colors={...defaults.colors,...(copy.colors||{})};
 clock=0;syncChrome();invalidate();save();refreshSwatches();renderPanel(true);notice(`${look.name} applied.`);
}
function renderPanel(keepScroll=false){
 const body=$('studioBody');studioScroll=keepScroll?body.scrollTop:0;
 const active=document.activeElement, activeId=active?.id;
 for(const button of $('studioTabs').children){const on=button.id===`tab-${tab}`;button.setAttribute('aria-selected',String(on));button.tabIndex=on?0:-1;}
 body.replaceChildren();body.setAttribute('role','tabpanel');body.setAttribute('aria-labelledby',`tab-${tab}`);
 const controls=el('div','controls');
 if(tab==='Flowers'){
  body.append(el('p','panel-intro','Start from a ready-made bouquet, then tune every stem.'));
  const bouquetsSection=section('Bouquets','One tap sets the mix, ink, butterflies and motion.');
  bouquetsSection.append(bouquetGrid());body.append(bouquetsSection);
  const speciesSection=section('Flower specimens','Pick one bloom or grow a garden of several species.');
  speciesSection.append(flowerGrid());
  if(s.flower==='mix'){
   const details=el('details','mix-details');details.append(el('summary','','Mix proportions'));
   const mixGrid=el('div','mix-grid');
   for(const [key,name] of Object.entries(species)){
    const n=el('label','mix-row',name),v=el('input');v.type='number';v.min=0;v.max=10;v.value=s.mix[key]??0;v.setAttribute('aria-label',`${name} weight`);
    v.addEventListener('input',()=>{if(v.value!=='')change('mix',{...s.mix,[key]:clamp(+v.value,0,10)},{});});
    n.append(v);mixGrid.append(n);
   }
   details.append(mixGrid);speciesSection.append(details);
  }
  body.append(speciesSection);
  const arrange=section('Arrangement','Density, spread and stem shape.',()=>resetKeys(['density','bloom','stem','spread','height','curve','leaves','asymmetry'],'Arrangement'));
  const controlsBox=el('div','controls');
  controlsBox.append(
   selectField('Growth placement',[['letters','Letter-attached'],['meadow','Baseline meadow'],['canopy','Branching canopy']],s.placement,v=>change('placement',v,{refresh:true})),
   range('Density','density',.15,2.5,.05,fmtTimes),
   range('Bloom size','bloom',.4,1.7,.05,fmtPct),
   range('Stem length','stem',.4,1.45,.05,fmtTimes),
   range('Spread','spread',.4,1.6,.05,fmtTimes),
   range('Height','height',.4,1.6,.05,fmtTimes),
   range('Curvature','curve',0,1.7,.05,fmtTimes),
   range('Leaf frequency','leaves',0,1.7,.05,fmtTimes),
   range('Asymmetry','asymmetry',0,1,.05,fmtPct)
  );
  arrange.append(controlsBox);body.append(arrange);
  const seedSection=section('Seed','The same seed always grows the same garden.');
  const seed=el('input');seed.id='seed';seed.type='number';seed.min=0;seed.max=4294967295;seed.value=s.seed;
  seed.addEventListener('input',()=>{if(seed.value!=='')change('seed',Math.trunc(clamp(+seed.value,0,4294967295)));});seed.addEventListener('blur',()=>seed.value=s.seed);
  const seedRow=el('div','split-fields');seedRow.append(labeled('Seed',seed),btn('Regrow',regrow),btn('Surprise me',surprise));
  seedSection.append(seedRow);body.append(seedSection);
 }else if(tab==='Typography'){
  body.append(el('p','panel-intro','Set words like type, then let the stems find their way around them.'));
  const words=el('textarea');words.id='studioWords';words.rows=4;words.value=model.text;words.spellcheck=false;wireWords(words);
  body.append(labeled('Words (multiline)',words));
  const typeSection=section('Typeface','Eight faces, from high-contrast display to quiet mono.',()=>change('font','playfair',{refresh:true}));
  const fontGrid=el('div','font-grid');
  for(const [key,f] of Object.entries(faces)){
   const b=el('button','font-card');b.type='button';b.setAttribute('aria-pressed',String(s.font===key));
   const sample=el('span','font-sample','Aa');sample.style.fontFamily=`'${f.family}',Georgia,serif`;
   if(key==='cormorant')sample.style.fontStyle='italic';if(key==='mono')sample.style.fontFamily="'DM Mono',monospace";
   b.append(sample,el('span','font-name',f.name));
   b.addEventListener('click',()=>change('font',key,{refresh:true}));
   fontGrid.append(b);
  }
  typeSection.append(fontGrid);body.append(typeSection);
  const sizeSection=section('Size & spacing','',()=>resetKeys(['size','tracking','wordSpacing','lineHeight','lift'],'Spacing'));
  const box=el('div','controls');
  box.append(range('Type size','size',.4,1.55,.05,fmtPct),range('Tracking','tracking',-.09,.23,.01,v=>`${v.toFixed(2)} em`),range('Word spacing','wordSpacing',-.03,.3,.01,v=>`${v.toFixed(2)} em`),range('Line height','lineHeight',.75,2,.05,fmtTimes),range('Baseline lift','lift',-.2,.2,.01,v=>`${Math.round(v*100)}%`));
  sizeSection.append(box);body.append(sizeSection);
  const alignSection=section('Alignment & case','',()=>resetKeys(['align','textCase'],'Alignment'));
  alignSection.append(segmented('Alignment',[['left','Left'],['center','Center'],['right','Right']],s.align,v=>change('align',v)),segmented('Letter case',Object.entries(textCases),s.textCase,v=>change('textCase',v)));
  body.append(alignSection);
 }else if(tab==='Color'){
  body.append(el('p','panel-intro','Choose a field palette, or mix your own inks. Every palette is a mood.'));
  const palSection=section('Palettes','Paper, petals, foliage, accent and ink.',()=>resetKeys(['palette','colors'],'Palette'));
  palSection.append(paletteGrid());body.append(palSection);
  const inkSection=section('Inkwell','Fine-tune each ink; the palette switches to Custom colors.',()=>resetKeys(['colors'],'Inks'));
  const inks=el('div','color-list');
  for(const key of ['paper','text','petals','accents','foliage'])inks.append(colorRow(key[0].toUpperCase()+key.slice(1),key));
  inkSection.append(inks);body.append(inkSection);
  const customSection=section('Save a palette','Kept in this browser so you can return to it.');
  const name=el('input');name.type='text';name.maxLength=36;name.placeholder='e.g. Evening rose';name.setAttribute('aria-label','Custom palette name');
  const row=el('div','split-fields');row.append(labeled('Palette name',name),btn('Save palette',()=>{
   const nm=name.value.trim();if(!nm){name.focus();return notice('Give the palette a name first.');}
   if(palettes.some(p=>p[0]===nm)||nm==='Custom colors')return notice('Choose a different name from the built-in palettes.');
   const {paper,text,petals,accents,foliage}=s.colors;
   custom=[...custom.filter(p=>p[0]!==nm),[nm,paper,petals,foliage,accents,text]];applyPalette(nm);renderSwatches();renderPanel(true);notice(`${nm} saved locally.`);
  }));
  customSection.append(row);body.append(customSection);
 }else if(tab==='Motion'){
  body.append(el('p','panel-intro','Shape a seamless loop, then invite a few wings.'));
  const motionSection=section('Loop motion','',()=>{resetKeys(['wind','speed','duration','motion'],'Motion');setMotion('breathe');});
  motionSection.append(chipRow(Object.entries(motions).map(([k,v])=>[k,v[0]]),s.motion,v=>setMotion(v)));
  const hint=el('p','section-hint',motions[s.motion][2]);motionSection.append(hint);
  const box=el('div','controls');
  box.append(range('Wind strength','wind',0,1.5,.05,fmtTimes),range('Growth speed','speed',.25,2.5,.05,fmtTimes),range('Loop duration','duration',1,12,.1,v=>`${v.toFixed(1)} s`,v=>{clock%=v;change('duration',v);const timeline=$('range-timeline');if(timeline)timeline.max=v;}));
  const row=el('div','button-row'),pause=btn(paused?'Resume':'Pause',()=>{paused=!paused;pause.textContent=paused?'Resume':'Pause';syncChrome();dirty=true;});pause.id='pauseBtn';
  row.append(pause,btn('Replay',()=>{paused=false;audition=mode==='type';clock=0;syncChrome();dirty=true;renderPanel(true);}));
  box.append(row,range('Timeline','timeline',0,s.duration,.01,v=>`${v.toFixed(2)} s`,v=>{audition=mode==='type';paused=true;clock=v;pause.textContent='Resume';syncChrome();dirty=true;}));
  motionSection.append(box);body.append(motionSection);
  if(reduce.matches)motionSection.append(el('p','notice','Reduced motion is enabled. Previews stay still; use the timeline to explore.'));
  const bfSection=section('Butterflies','Eight species, a mixed flock, and six ways to fly.',()=>resetKeys(['butterflies','butterflyType','butterflySize','butterflySpeed','flight','butterflyTint','butterflyBeat'],'Butterflies'));
  const bfBox=el('div','controls');
  bfBox.append(range('Butterfly visitors','butterflies',0,8,1,v=>`${Math.round(v)}`));
  const bfGrid=el('div','butterfly-grid');
  const mixed=el('button','butterfly-card');mixed.type='button';mixed.title='Mixed flock';mixed.setAttribute('aria-pressed',String(s.butterflyType==='mixed'));mixed.append(butterflyThumb('mixed'),el('span','butterfly-name','Mixed flock'));
  mixed.addEventListener('click',()=>change('butterflyType','mixed',{refresh:true}));bfGrid.append(mixed);
  for(const k of butterflyList){
   const card=el('button','butterfly-card');card.type='button';card.setAttribute('aria-pressed',String(s.butterflyType===k.key));card.title=k.name;
   card.append(butterflyThumb(k.key),el('span','butterfly-name',k.name));
   card.addEventListener('click',()=>change('butterflyType',k.key,{refresh:true}));bfGrid.append(card);
  }
  bfBox.append(bfGrid);
  bfBox.append(range('Wing span','butterflySize',.5,2,.05,v=>`${Math.round(v*100)}%`),range('Flight speed','butterflySpeed',.4,2.5,.05,fmtTimes),range('Wingbeat','butterflyBeat',.4,2,.05,fmtTimes),range('Colour harmony','butterflyTint',0,1,.05,fmtPct));
  bfBox.append(segmented('Flight style',Object.entries(flights).map(([k,v])=>[k,v[0]]),s.flight,v=>change('flight',v)));
  bfBox.append(el('p','section-hint',flights[s.flight]?.[1]||''));
  bfSection.append(bfBox);body.append(bfSection);
  const atmo=section('Atmosphere','Paper and air.',()=>resetKeys(['grain','vignette','aura','motes'],'Atmosphere'));
  const abox=el('div','controls');abox.append(range('Paper grain','grain',0,1,.05,fmtPct),range('Vignette','vignette',0,1,.05,fmtPct),range('Light glow','aura',0,1,.05,fmtPct),range('Pollen motes','motes',0,40,1,v=>`${Math.round(v)}`));
  atmo.append(abox);body.append(atmo);
 }else{
  body.append(el('p','panel-intro','Still images use the current artwork frame. Animation starts at the beginning of the selected loop.'));
  const printSection=section('Print size','',()=>resetKeys(['ratio','scale'],'Export size'));
  printSection.append(selectField('Poster crop',Object.entries(ratios).map(([k,[pw,ph]])=>[k,`${k[0].toUpperCase()+k.slice(1)} · ${pw} × ${ph}`]),s.ratio,v=>change('ratio',v,{refresh:true})),selectField('PNG resolution',[[1,'1× · Preview dimensions'],[2,'2× · High resolution'],[3,'3× · Extra high resolution']],String(s.scale),v=>change('scale',+v)));
  printSection.append(el('span','notice',mode==='type'?'Type stills use the live canvas crop. Switch to Poster for print ratios.':`${ratios[s.ratio].join(' × ')} · animated loop at 30 fps`));
  body.append(printSection);
  const stillSection=section('Download','');
  stillSection.append(exportGrid());body.append(stillSection);
  const statusSection=section('Render status','');
  const info=el('div','notice');info.id='codecNotice';statusSection.append(info);
  const status=el('div','notice');status.id='exportStatus';status.setAttribute('role','status');statusSection.append(status);
  const p=el('progress');p.id='exportProgress';p.setAttribute('aria-label','Export progress');statusSection.append(p);
  const cancel=btn('Cancel export',()=>job?.abort());cancel.id='cancelExport';statusSection.append(cancel);
  body.append(statusSection);
  const lookSection=section('Your looks','Save the current flowers, ink, type and motion as a reusable look.');
  const looksRow=el('div','looks-row'),lookName=el('input');lookName.type='text';lookName.maxLength=36;lookName.placeholder='Name this look';lookName.setAttribute('aria-label','Look name');
  looksRow.append(labeled('Look name',lookName),btn('Save look',()=>{
   const nm=lookName.value.trim();if(!nm){lookName.focus();return notice('Name the look first.');}
   looks=[...looks.filter(l=>l.name!==nm),{name:nm,settings:structuredClone(s)}].slice(-12);
   save();renderPanel(true);notice(`${nm} saved.`);
  }));
  lookSection.append(looksRow);
  if(looks.length){const list=el('div','looks');for(const look of looks)list.append(lookChip(look));lookSection.append(list);}
  body.append(lookSection);
  const resetSection=section('Start over','');
  resetSection.append(btn('Reset every setting',resetAll,'danger'));
  resetSection.append(el('p','section-hint','Words and saved looks stay put; the studio returns to the house style.'));
  body.append(resetSection);
 }
 body.scrollTop=studioScroll;updateExportUI();checkCodecGuard();
 if(keepScroll&&activeId&&active!==document.activeElement)$(activeId)?.focus({preventScroll:true});
 if(tab==='Export'&&isOpen)checkCodec();
}
function wireWords(n){
 let composing=false;
 n.addEventListener('compositionstart',()=>composing=true);
 n.addEventListener('compositionend',()=>{composing=false;queueMicrotask(()=>{if(!composing)edit(n.value,n);});});
 n.addEventListener('input',e=>{if(!composing&&!e.isComposing)edit(n.value,n);});
}
function refreshSwatches(){if(!document.activeElement?.closest?.('#swatches'))renderSwatches();}
function renderSwatches(){
 const box=$('swatches');box.replaceChildren();
 const all=[...palettes,...custom], selected=all.find(p=>p[0]===s.palette);
 const list=(selected?[selected,...all.filter(p=>p!==selected)]:all).slice(0,10);
 for(const [name,paper,flowerColor] of list){
  const sw=btn('',e=>{applyPalette(name);if(e.detail)refocusDesktop();});sw.className='swatch';sw.title=name;sw.dataset.palette=name;sw.setAttribute('aria-label',name);
  sw.style.setProperty('--sw-bg',paper);sw.style.setProperty('--sw-flower',flowerColor);box.append(sw);
 }
 syncChrome();
}
function checkCodecGuard(){const info=$('codecNotice');if(info&&info.textContent==='')info.textContent='Checking MP4 encoder…';}
input.addEventListener('compositionstart',()=>composed=true);
input.addEventListener('compositionend',()=>{composed=false;queueMicrotask(()=>{if(!composed&&mode==='type')edit(input.value,input);});});
input.addEventListener('beforeinput',e=>{
 if(composed||e.isComposing)return;
 if(e.inputType==='insertLineBreak'||e.inputType==='insertParagraph'){
  if(e.cancelable){e.preventDefault();if(coarse.matches){input.blur();return;}edit('',input,true);}
 }else if(e.inputType==='historyUndo'||e.inputType==='historyRedo'){
  if(e.cancelable){e.preventDefault();history(e.inputType==='historyRedo');}
 }
});
input.addEventListener('input',e=>{
 if(composed||e.isComposing||mode!=='type')return;
 if(e.inputType==='insertLineBreak'||e.inputType==='insertParagraph'){if(coarse.matches){input.blur();return;}edit('',input,true);}
 else edit(input.value,input);
});
const handleHistory=e=>{
 const k=e.key.toLowerCase();if(!(e.ctrlKey||e.metaKey)||e.altKey||!['z','y'].includes(k))return false;
 e.preventDefault();history(k==='y'||e.shiftKey);return true;
};
window.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.isComposing||composed||e.keyCode===229)return;
 if(e.key==='Escape'){
  if(!$('help').hidden){e.preventDefault();openHelp(false);return;}
  if(isOpen){e.preventDefault();openStudio(false);return;}
 }
 if(e.key==='?'&&!editable(e.target)){e.preventDefault();openHelp($('help').hidden);return;}
 if(!$('help').hidden)return;
 if(mode!=='type'||(editable(e.target)&&e.target!==input)||control(e.target))return;
 if(handleHistory(e))return;
 if(e.key==='Enter'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();if(coarse.matches){input.blur();return;}edit('',input,true);return;}
 if(e.target===input||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='Backspace'){e.preventDefault();edit(split(model.text).slice(0,-1).join(''));}
 else if(e.key.length===1){e.preventDefault();edit(model.text+e.key);focusType();}
});
window.addEventListener('paste',e=>{
 if(!$('help').hidden||mode!=='type'||composed||e.target===input||editable(e.target)||control(e.target))return;
 const words=e.clipboardData?.getData('text/plain');if(words){e.preventDefault();edit(model.text+words);focusType();}
});
wireWords($('posterWords'));
function viewport(){
 const vv=window.visualViewport;if(!vv)return;
 const keyboard=mode==='type'&&document.activeElement===input&&vv.height<window.innerHeight-110;
 $('app').style.height=keyboard?`${vv.height}px`:'';
}
window.visualViewport?.addEventListener('resize',viewport);input.addEventListener('blur',viewport);
stage.addEventListener('click',e=>{if(!control(e.target)){const wasFocused=document.activeElement===input;focusType();if(!wasFocused&&input.value===model.text&&!composed)input.setSelectionRange(input.value.length,input.value.length);}});
function dismissSample(){sample=false;planted=false;intro=false;syncChrome();invalidate();save();refocusDesktop();}
function plantSample(){
 const curated=!sampleEdited;
 edit(sampleWord);planted=curated;
 if(curated)s={...s,font:specimenSettings.font,size:specimenSettings.size,flower:'mix',mix:{...specimenSettings.mix},colors:{...specimenSettings.colors},palette:'Custom colors',butterflies:specimenSettings.butterflies,butterflyType:specimenSettings.butterflyType,flight:specimenSettings.flight,motion:specimenSettings.motion,wind:specimenSettings.wind,spread:specimenSettings.spread,grain:specimenSettings.grain,vignette:specimenSettings.vignette,aura:specimenSettings.aura};
 clock=0;intro=false;syncChrome();invalidate();save();if(isOpen)renderPanel();refocusDesktop();
}
$('plantSample').onclick=plantSample;
$('hideSample').onclick=dismissSample;
$('showSample').onclick=()=>{sample=true;sampleEdited=s.palette!==defaults.palette||s.flower!==defaults.flower||s.font!==defaults.font;syncChrome();invalidate();save();};
$('startBouquet').onclick=()=>openStudio(true,'Flowers');
$('typeMode').onclick=()=>chooseMode('type');$('posterMode').onclick=()=>chooseMode('poster');
$('studioToggle').onclick=()=>openStudio(!isOpen);$('studioClose').onclick=()=>openStudio(false);$('studioDone').onclick=()=>openStudio(false);
$('undo').onclick=e=>{history();if(e.detail)refocusDesktop();};$('redo').onclick=e=>{history(true);if(e.detail)refocusDesktop();};
$('clearGarden').onclick=()=>{edit('',input,true);if(!coarse.matches)focusType();};
$('posterRegrow').onclick=regrow;$('posterExport').onclick=()=>openStudio(true,'Export');
$('posterMotion').onchange=e=>setMotion(e.target.value);$('posterPalette').onchange=e=>applyPalette(e.target.value);
$('quickPng').onclick=()=>exportNow('png');$('quickSvg').onclick=()=>exportNow('svg');
$('shuffle').onclick=surprise;
$('morePalettes').onclick=()=>openStudio(true,'Color');
$('stageStudio').onclick=()=>openStudio(true,'Flowers');
$('helpBtn').onclick=()=>openHelp(true);$('helpClose').onclick=()=>openHelp(false);$('studioHelp').onclick=()=>openHelp(true);
$('coachTry').onclick=()=>{intro=false;save();syncChrome();openStudio(true,'Flowers');};
$('coachClose').onclick=()=>{intro=false;save();syncChrome();};
$('help').addEventListener('click',e=>{if(e.target===$('help'))openHelp(false);});
function openHelp(next){
 const h=$('help');
 if(next&&isOpen)openStudio(false);
 h.hidden=!next;
 document.querySelector('.workbench').inert=next;document.querySelector('.footer').inert=next;document.querySelector('.masthead').inert=next;document.querySelector('.masthead').classList.toggle('dim',next);
 if(next)$('helpClose').focus({preventScroll:true});else ($('helpBtn').offsetParent?$('helpBtn'):$('studioToggle')).focus({preventScroll:true});
 syncChrome();
}
function toggleSheetSize(){
 const st=$('studio');const tall=!st.classList.contains('is-tall');st.classList.toggle('is-tall',tall);
 $('studioSize').setAttribute('aria-label',tall?'Shrink studio':'Expand studio');
 $('studioSize').setAttribute('title',tall?'Shrink studio':'Expand studio');
 $('studioSize').style.transform=tall?'rotate(180deg)':'';
 document.body.classList.toggle('studio-tall',tall&&phone.matches);
}
$('studioSize').onclick=toggleSheetSize;
(function sheetDrag(){
 const st=$('studio'),handle=$('sheetHandle'),head=document.querySelector('.studio-header');
 const start=e=>{
  if(!phone.matches||e.button>0||e.target.closest('button,a,input,select,textarea'))return;
  drag={y:e.clientY,dy:0};st.classList.add('dragging');
  e.currentTarget.setPointerCapture?.(e.pointerId);
 };
 const move=e=>{
  if(!drag)return;
  drag.dy=Math.max(-80,e.clientY-drag.y);
  st.style.transform=`translateY(${drag.dy}px)`;
 };
 const end=()=>{
  if(!drag)return;
  const dy=drag.dy;drag=null;st.classList.remove('dragging');st.style.transform='';
  if(dy>110)openStudio(false);
  else if(dy<-55&&!st.classList.contains('is-tall'))toggleSheetSize();
 };
 for(const node of [handle,head]){if(!node)continue;node.addEventListener('pointerdown',start);node.addEventListener('pointermove',move);node.addEventListener('pointerup',end);node.addEventListener('pointercancel',end);}
})();
phone.addEventListener('change',()=>{
 const st=$('studio');
 if(!phone.matches){st.classList.remove('is-tall');st.style.transform='';document.body.classList.remove('studio-tall');}
 document.body.classList.toggle('studio-open',isOpen&&phone.matches);
 if(isOpen){studioRole(phone.matches);document.querySelector('.workbench').inert=phone.matches;document.querySelector('.footer').inert=phone.matches;document.querySelector('.modes').inert=phone.matches;document.querySelector('.brand').inert=phone.matches;}
 syncChrome();
});
reduce.addEventListener('change',()=>{if(reduce.matches){clock=0;removed=[];}dirty=true;});

function resize(){
 transition=null;
 const p=mode==='poster', paper=$('paper');let cssW=paper.clientWidth,cssH=paper.clientHeight;
 if(p){
  const [pw,ph]=ratios[s.ratio],cs=getComputedStyle(paper);
  const factor=Math.min(1,(cssW-2*parseFloat(cs.paddingLeft))/pw,(cssH-2*parseFloat(cs.paddingTop))/ph);
  w=pw;h=ph;cssW=Math.max(1,Math.floor(pw*factor));cssH=Math.max(1,Math.floor(ph*factor));
 }else{w=Math.max(1,cssW);h=Math.max(1,cssH);}
 const dpr=clamp(devicePixelRatio||1,1,phone.matches?1.8:2);
 canvas.style.width=`${cssW}px`;canvas.style.height=`${cssH}px`;
 canvas.width=Math.max(1,Math.round(cssW*dpr));canvas.height=Math.max(1,Math.round(cssH*dpr));
 dx=canvas.width/w;dy=canvas.height/h;invalidate();
}
new ResizeObserver(resize).observe(stage);
function currentScene(forAnimation=false){
 const ghost=mode==='type'&&sample&&!model.text;
 const samplePose=planted&&model.text===sampleWord;
 const useSample=(ghost&&!sampleEdited)||samplePose;
 const p=mode==='poster'||forAnimation;
 const [cw,ch]=forAnimation?ratios[s.ratio]:[w,h];
 const settings=ghost&&!sampleEdited?specimenSettings:s, items=ghost?sampleItems:model.items;
 const calc=()=>layout(items,cw,ch,settings,p,useSample);
 if(!forAnimation&&!cachedLayout)cachedLayout=calc();
 let letters=forAnimation?calc():cachedLayout;
 if(!forAnimation&&transition){
  const t=1-(1-clamp((liveTime-transition.at)/185))**3;
  if(t===1||reduce.matches)transition=null;
  else letters=letters.map(g=>{const from=transition.old.get(g.id);if(!from||from.ch!==g.ch)return g;const lerp=k=>from[k]+(g[k]-from[k])*t;return {...g,x:lerp('x'),y:lerp('y'),cx:lerp('cx'),size:lerp('size')};});
 }
 return {w:cw,h:ch,settings,letters:forAnimation?letters:letters.concat(removed),sample:useSample,loop:p||audition,
  time:clock,now:liveTime,paused,reduced:reduce.matches,caret:!p&&!ghost&&!useSample&&document.activeElement===input};
}
function frame(ms){
 const dt=Math.min(60,ms-(lastFrame||ms));lastFrame=ms;
 if(!paused){liveTime+=dt;if(!reduce.matches)clock=(clock+dt/1000)%s.duration;}
 if(removed.length){const prev=removed.length;removed=removed.filter(g=>liveTime-g.dead<320);if(prev!==removed.length)dirty=true;}
 const moving=!paused&&!reduce.matches;
 const timeline=$('range-timeline');if(timeline&&document.activeElement!==timeline){timeline.value=clock;const out=timeline.parentElement.querySelector('.range-value');if(out)out.textContent=`${clock.toFixed(2)} s`;}
 const key=`${moving?Math.floor(ms/27):0}|${document.activeElement===input}`;
 if(dirty||(key!==lastPaintKey&&!job)){
  lastPaintKey=key;dirty=false;lastScene=currentScene();ctx.setTransform(dx,0,0,dy,0,0);paint(ctx,lastScene);
 }
 requestAnimationFrame(frame);
}
function checkCodec(){
 const [ew,eh]=ratios[s.ratio],key=ew+'x'+eh;
 if(key===codecKey)return;codecKey=key;codec=null;
 encoderConfig(ew,eh).then(conf=>{if(codecKey!==key)return;codec=Boolean(conf);updateExportUI();});
}
function updateExportUI(){
 const info=$('codecNotice');
 for(const kind of ['png','transparent','svg','mp4','zip']){const b=$(`export-${kind}`);if(b)b.disabled=Boolean(job)||(kind==='mp4'&&codec!==true);}
 if(!info)return;
 info.textContent=codec===null?'Checking MP4 encoder…':codec?'MP4 encoder available.':'MP4 encoding is unavailable in this browser. Use PNG frames ZIP for the same loop.';
 const p=$('exportProgress');if(p){p.hidden=!job;if(progress){p.max=progress.total;p.value=progress.done;}else p.removeAttribute('value');}
 if($('cancelExport'))$('cancelExport').hidden=!job;
 if($('exportStatus'))$('exportStatus').textContent=exportMessage;
}
async function exportNow(kind){
 if(job){return notice('An export is already running.');}
 const film=kind==='mp4'||kind==='zip';
 if(film&&!model.text){notice('Plant some words to export a loop.');return;}
 if(dirty||!lastScene)lastScene=currentScene();
 const scene={...(film?currentScene(true):lastScene),caret:false};
 job=new AbortController();const {signal}=job;progress=null;exportMessage='Preparing export…';updateExportUI();
 try{
  const f=film?await animate(scene,kind,signal,(done,total)=>{
   progress={done,total};exportMessage=`Rendering frame ${done} / ${total}`;updateExportUI();
  }):await still(scene,kind,s.scale);
  if(signal.aborted)throw new DOMException('Export cancelled','AbortError');
  const extension=kind==='transparent'?'png':kind;
  download(f,`type-garden${kind==='transparent'?'-transparent':kind==='zip'?'-frames':''}.${extension}`);
  exportMessage='Download ready.';notice(exportMessage);
 }catch(error){exportMessage=error.name==='AbortError'?'Export cancelled.':error.message;notice(exportMessage);}
 finally{job=null;progress=null;updateExportUI();dirty=true;}
}
renderSwatches();
setOptions($('posterMotion'),Object.entries(motions).map(([k,v])=>[k,v[0]]),s.motion);
for(const k of tabs){const n=btn(k,()=>chooseTab(k));n.id=`tab-${k}`;n.setAttribute('role','tab');n.setAttribute('aria-controls','studioBody');$('studioTabs').append(n);}
$('studioTabs').addEventListener('keydown',e=>{
 const k=e.key;let index=tabs.indexOf(tab);if(k==='ArrowLeft')index--;else if(k==='ArrowRight')index++;else if(k==='Home')index=0;else if(k==='End')index=tabs.length-1;else return;
 e.preventDefault();chooseTab(tabs[(index+tabs.length)%tabs.length],true);
});
icons();syncInputs();syncChrome();resize();requestAnimationFrame(frame);
if(!coarse.matches)focusType();
loadFonts().then(()=>{clearGlyphCache();invalidate();});
