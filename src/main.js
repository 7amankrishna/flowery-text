import './style.css';
import {defaults,specimen as specimenSettings,palettes,paletteColors,species,motions,ratios,split,clamp} from './config.js';
import {faces,loadFonts,clearGlyphCache} from './fonts.js';
import {flower} from './botany.js';
import {painter} from './draw.js';
import {layout,paint} from './scene.js';
import {GardenText} from './model.js';
import {icons} from './icons.js';
import {animate,download,encoderConfig,still} from './export.js';

const $=id=>document.getElementById(id), input=$('typeInput'), stage=$('stage'), canvas=$('garden'), ctx=canvas.getContext('2d');
const storeKey='type-garden-studio-v1', sampleWord='in bloom';
let saved={};try{saved=JSON.parse(localStorage.getItem(storeKey)||'{}')||{};}catch{}
let s={...structuredClone(defaults),...saved.settings};
const model=new GardenText(saved.items||[]);
let custom=saved.custom||[], mode='type', isOpen=false, tab='Flowers', sample=saved.sample!==false&&!model.text, planted=Boolean(saved.planted), sampleEdited=Boolean(saved.sampleEdited);
let paused=false, audition=false, clock=0, liveTime=0, lastFrame=0, composed=false, lastScene=null, lastPaintKey='', removed=[], dirty=true;
let transition=null;
let w=1,h=1,dx=1,dy=1, cachedLayout=null, job=null, exportMessage='', progress=null, codec=null, codecKey='', toastTimer, studioScroll=0;
const reduce=matchMedia('(prefers-reduced-motion: reduce)'), phone=matchMedia('(max-width:760px)'), coarse=matchMedia('(pointer:coarse)');
const sampleItems=split(sampleWord).map((ch,i)=>({id:String(i),ch,birth:-1e6}));
const tabs=['Flowers','Typography','Color','Motion','Export'];
const option=(value,label)=>{const n=document.createElement('option');n.value=value;n.textContent=label;return n;};
const setOptions=(el,entries,value)=>{el.replaceChildren(...entries.map(([k,n])=>option(k,n)));el.value=value;};
const paletteEntries=()=>[...palettes,...custom].map(p=>[p[0],p[0]]).concat(s.palette==='Custom colors'?[['Custom colors','Custom colors']]:[]);
const editable=el=>el?.closest('input,textarea,select,[contenteditable=true]');
const control=el=>el?.closest('button,a,summary,[role=tab]');
function save(){try{localStorage.setItem(storeKey,JSON.stringify({settings:s,items:model.items.map(({ch,id})=>({ch,id})),custom,sample,planted,sampleEdited}));}catch{/* Storage is optional. */}}
function invalidate(){dirty=true;cachedLayout=null;}
function notice(text){clearTimeout(toastTimer);const el=$('toast');el.hidden=false;el.textContent=text;toastTimer=setTimeout(()=>el.hidden=true,3300);}
function focusType(){if(mode==='type'&&(!isOpen||!phone.matches))input.focus({preventScroll:true});}
function refocusDesktop(){if(!coarse.matches&&!isOpen&&mode==='type')focusType();}
function syncInputs(source){
 for(const el of [input,$('posterWords'),$('studioWords')])if(el&&el!==source&&el.value!==model.text)el.value=model.text;
 if(source&&source.value!==model.text)source.value=model.text;
}
function syncChrome(){
 const p=mode==='poster', showSample=!p&&sample&&!model.text;
 $('typeMode').setAttribute('aria-pressed',String(!p));$('posterMode').setAttribute('aria-pressed',String(p));
 $('posterTools').hidden=!p;input.hidden=p;$('specimen').hidden=!showSample;$('empty').hidden=p||showSample||Boolean(model.text);
 stage.dataset.poster=p;stage.dataset.empty=!showSample&&!model.text;
 $('stageLabel').textContent=p?'POSTER PREVIEW':'LIVE CANVAS';$('figure').textContent=p?'FIG. 02 / POSTER':'FIG. 01 / TYPE';
 $('stageFoot').textContent=p?`${s.ratio.toUpperCase()} PRINT`:'A STUDY IN TYPE & FLORA';
 $('stageStatus').textContent=showSample?'◌  SAMPLE GARDEN':paused?'Ⅱ  PAUSED':p?'◌  LOOP PREVIEW':model.text?'◌  GARDEN GROWING':'◌  READY TO PLANT';
 stage.style.setProperty('--canvas-ui',showSample&&!sampleEdited?'#b6a0a5':s.colors.text);
 stage.dataset.specimen=showSample&&!sampleEdited;
 $('undo').disabled=!model.past.length;$('redo').disabled=!model.future.length;
 $('paletteLabel').textContent=s.palette;
 for(const el of $('swatches').children)el.setAttribute('aria-pressed',String(el.dataset.palette===s.palette));
 $('posterMotion').value=s.motion;
 setOptions($('posterPalette'),paletteEntries(),s.palette);
 const [pw,ph]=ratios[s.ratio];$('posterInfo').textContent=`${pw} × ${ph} · ${s.duration}s · 30 fps`;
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
 sample=false;planted=false;audition=false;observeRemoval(old,clear);syncInputs(source);syncChrome();invalidate();save();
}
function history(redo=false){
 const old=model.items;
 if(!model.restore(redo))return;
 sample=false;planted=false;audition=false;observeRemoval(old);syncInputs();syncChrome();invalidate();save();
}
function change(key,val,{refresh=false,reseed=false}={}){
 if(sample&&key!=='ratio'&&key!=='scale')sampleEdited=true;
 if(['flower','mix','seed','size','font','stem','leaves','placement','bloom','density','curve','asymmetry','tracking','lineHeight','align'].includes(key))planted=false;
 s={...s,[key]:val};if(reseed)model.items=model.items.map(g=>({...g,birth:liveTime}));
 syncChrome();if(key==='ratio')resize();invalidate();save();if(refresh&&isOpen)renderPanel(true);
}
function applyPalette(name){const p=[...palettes,...custom].find(q=>q[0]===name);if(!p)return;if(sample)sampleEdited=true;s={...s,palette:name,colors:paletteColors(p)};syncChrome();invalidate();save();if(isOpen&&tab==='Color')renderPanel(true);}
function setMotion(id){s={...s,motion:id,duration:motions[id][1]};clock=0;audition=mode==='type'&&Boolean(model.text||sample);change('motion',id,{refresh:true});}
function regrow(){
 const seed=crypto.getRandomValues(new Uint32Array(1))[0];clock=0;audition=false;change('seed',seed,{refresh:true,reseed:true});
 notice(`Garden regrown · seed ${seed}`);
}
function chooseMode(next){
 if(next===mode)return;
 mode=next;audition=false;clock=0;removed=[];syncInputs();syncChrome();resize();invalidate();if(isOpen&&tab==='Export')renderPanel(true);refocusDesktop();
}
function openStudio(next,category=tab){
 isOpen=next;tab=category;$('studio').hidden=!next;$('studioToggle').setAttribute('aria-expanded',String(next));
 document.querySelector('.studio-plus').textContent=next?'−':'+';
 const modal=next&&phone.matches;document.querySelector('.workbench').inert=modal;document.querySelector('.footer').inert=modal;
 document.querySelector('.modes').inert=modal;document.querySelector('.brand').inert=modal;
 if(next){renderPanel();(modal?$('studioClose'):$(`tab-${tab}`))?.focus({preventScroll:true});}
 else $('studioToggle').focus({preventScroll:true});
 resize();invalidate();
}
function chooseTab(k,focus=false){tab=k;renderPanel();if(focus)$(`tab-${k}`).focus();}
const btn=(label,fn,extra='')=>{const e=document.createElement('button');e.type='button';e.className='button '+extra;e.textContent=label;e.addEventListener('click',fn);return e;};
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function labeled(label,node){const n=el('label','field',label);n.append(node);return n;}
function selectField(label,entries,value,fn){const n=el('select');n.id='select-'+label.toLowerCase().replaceAll(' ','-');setOptions(n,entries,value);n.addEventListener('change',()=>fn(n.value));return labeled(label,n);}
function range(label,key,min,max,step,display=v=>String(+v.toFixed(2)),fn=v=>change(key,v)){
 const v=key==='timeline'?clock:s[key],n=el('label','field'),row=el('span','range-label',label),out=el('span','range-value',display(v));out.setAttribute('aria-hidden','true');
 const f=el('input');f.type='range';f.min=min;f.max=max;f.step=step;f.value=clamp(v,min,max);f.id='range-'+key;f.setAttribute('aria-label',label);n.htmlFor=f.id;row.append(out);n.append(row,f);
 f.addEventListener('input',()=>{out.textContent=display(+f.value);fn(+f.value);});return n;
}
const entries=obj=>Object.entries(obj);
function thumbnail(id){
 const cv=document.createElement('canvas');cv.width=96;cv.height=88;cv.setAttribute('aria-hidden','true');const b=painter(cv.getContext('2d'));
 const colors={...specimenSettings.colors,petals:({sunflower:'#d1a260',orchid:'#bd81a8',foxglove:'#aa718b',cherry:'#e1a6ac',passion:'#ab83aa'})[id]||'#d38990'};
 if(id==='foxglove'){
  b.stroke([[32,79],[48,51],[49,15]],colors.foliage,1.5);
  for(let i=0;i<6;i++){const x=46+(i%2?1:-1)*(11-i), y=65-i*9, r=23-i*2.5;b.stroke([[48,y-5],[x,y-4]],colors.foliage,1.1);b.group(x,y,r,r,(i%2?.25:-.25));flower(b,id,colors,1,0,.51,.44,0,true);b.end();}
 }else if(id==='mix'){
  for(const [kind,x,y,r] of [['cherry',30,44,17],['poppy',61,32,20],['dahlia',57,62,15]]){b.group(x,y,r);flower(b,kind,colors,1,0,.51,.44,0,true);b.end();}
 }else{b.group(48,43,32);flower(b,id,colors,1,0,.51,.44,0,true);b.end();}
 return cv;
}
function renderPanel(keepScroll=false){
 const body=$('studioBody');studioScroll=keepScroll?body.scrollTop:0;
 const active=document.activeElement, activeId=active?.id;
 for(const button of $('studioTabs').children){const on=button.id===`tab-${tab}`;button.setAttribute('aria-selected',String(on));button.tabIndex=on?0:-1;}
 body.replaceChildren();body.setAttribute('role','tabpanel');body.setAttribute('aria-labelledby',`tab-${tab}`);
 const controls=el('div','controls');
 if(tab==='Flowers'){
  body.append(el('h3','section-title','Flower specimens'),el('p','','Pick a single bloom, or grow a garden with several species.'));
  const grid=el('div','flower-grid');
  for(const [key,name] of [...entries(species),['mix','Mixed garden']]){
   const card=btn(name,()=>change('flower',key,{refresh:true}),'flower-card');card.id='flower-'+key;card.setAttribute('aria-pressed',String(s.flower===key));card.className='flower-card';card.prepend(thumbnail(key));grid.append(card);
  }
  body.append(grid);
  if(s.flower==='mix'){
   const details=el('details');details.append(el('summary','','Mix proportions'));
   for(const [key,name] of entries(species)){
    const n=el('label','mix-row',name),v=el('input');v.type='number';v.min=0;v.max=10;v.value=s.mix[key];
    v.addEventListener('input',()=>{if(v.value!=='')change('mix',{...s.mix,[key]:clamp(+v.value,0,10)});});n.append(v);details.append(n);
   }
   body.append(details);
  }
  const seed=el('input');seed.id='seed';seed.type='number';seed.min=0;seed.max=4294967295;seed.value=s.seed;
  seed.addEventListener('input',()=>{if(seed.value!=='')change('seed',Math.trunc(clamp(+seed.value,0,4294967295)));});seed.addEventListener('blur',()=>seed.value=s.seed);
  const seedRow=el('div','split-fields');seedRow.append(labeled('Seed',seed),btn('Regrow',regrow));
  controls.append(selectField('Growth placement',[['letters','Letter-attached'],['meadow','Baseline meadow'],['canopy','Branching canopy']],s.placement,v=>change('placement',v)),
   range('Density','density',.15,2.5,.05),range('Bloom size','bloom',.4,1.7,.05),range('Stem length','stem',.4,1.45,.05),
   range('Curvature','curve',0,1.7,.05),range('Leaf frequency','leaves',0,1.7,.05),range('Asymmetry','asymmetry',0,1,.05),seedRow);
 }else if(tab==='Typography'){
  body.append(el('p','','Set words like type, then let the stems find their way around them.'));
  const n=el('textarea');n.id='studioWords';n.rows=4;n.value=model.text;n.spellcheck=false;wireWords(n);
  controls.append(labeled('Words (multiline)',n),selectField('Typeface',entries(faces).map(([key,f])=>[key,f.name]),s.font,v=>change('font',v)),
   range('Type size','size',.4,1.55,.05,v=>`${Math.round(v*100)}%`),range('Tracking','tracking',-.09,.23,.01,v=>`${v.toFixed(2)} em`),
   selectField('Alignment',[['left','Left'],['center','Center'],['right','Right']],s.align,v=>change('align',v)),range('Line height','lineHeight',.75,2,.05));
 }else if(tab==='Color'){
  body.append(el('p','','Choose a field palette, or mix your own inks.'));
  controls.append(selectField('Palette',paletteEntries(),s.palette,applyPalette));
  for(const key of ['paper','text','petals','accents','foliage']){
   const n=el('label','color-row',key[0].toUpperCase()+key.slice(1)),f=el('input');f.type='color';f.value=s.colors[key];
   f.addEventListener('input',()=>{if(sample)sampleEdited=true;s={...s,colors:{...s.colors,[key]:f.value},palette:'Custom colors'};syncChrome();paletteSelect.value='Custom colors';if(paletteSelect.selectedIndex<0){paletteSelect.append(option('Custom colors','Custom colors'));paletteSelect.value='Custom colors';}invalidate();save();});n.append(f);controls.append(n);
  }
  const paletteSelect=controls.querySelector('select');
  const name=el('input');name.type='text';name.maxLength=36;name.placeholder='e.g. Evening rose';
  controls.append(labeled('Custom palette name',name),btn('Save palette locally',()=>{
   const nm=name.value.trim();if(!nm){name.focus();return notice('Give the palette a name first.');}
   if(palettes.some(p=>p[0]===nm)||nm==='Custom colors')return notice('Choose a different name from the built-in palettes.');
   const {paper,text,petals,accents,foliage}=s.colors;
   custom=[...custom.filter(p=>p[0]!==nm),[nm,paper,petals,foliage,accents,text]];applyPalette(nm);notice(`${nm} saved locally.`);
  }));
 }else if(tab==='Motion'){
  body.append(el('p','','Shape a seamless loop. Replay or drag the timeline to preview the selected motion.'));
  const check=el('label','check'),f=el('input');f.type='checkbox';f.checked=s.butterfly;f.addEventListener('change',()=>change('butterfly',f.checked));check.append(f,'Butterfly visitor');
  const row=el('div','button-row'),pause=btn(paused?'Resume':'Pause',()=>{paused=!paused;pause.textContent=paused?'Resume':'Pause';syncChrome();dirty=true;});
  row.append(pause,btn('Replay',()=>{paused=false;audition=mode==='type';clock=0;syncChrome();dirty=true;pause.textContent='Pause';}));
  controls.append(selectField('Motion preset',entries(motions).map(([k,v])=>[k,v[0]]),s.motion,setMotion),range('Wind strength','wind',0,1.5,.05),range('Growth speed','speed',.25,2.5,.05,v=>`${v}×`),
   range('Loop duration','duration',1,12,.1,v=>`${v} s`,v=>{clock%=v;change('duration',v);const timeline=$('range-timeline');timeline.max=v;}),check,row,
   range('Timeline','timeline',0,s.duration,.01,v=>`${v.toFixed(2)} s`,v=>{audition=mode==='type';paused=true;clock=v;syncChrome();dirty=true;pause.textContent='Resume';}));
  if(reduce.matches)controls.append(el('p','notice','Reduced motion is enabled. Previews stay still; use the timeline to explore.'));
 }else{
  body.append(el('p','','Still images use the current artwork frame. Animation starts at the beginning of the selected loop.'));
  controls.append(selectField('Poster crop',entries(ratios).map(([k,[w,h]])=>[k,`${k[0].toUpperCase()+k.slice(1)} · ${w} × ${h}`]),s.ratio,v=>change('ratio',v,{refresh:true})),
   selectField('PNG resolution',[[1,'1× · Preview dimensions'],[2,'2× · High resolution'],[3,'3× · Extra high resolution']],String(s.scale),v=>change('scale',+v)));
  controls.append(el('span','notice',mode==='type'?'Type stills use the live canvas crop. Switch to Poster for print ratios.':`${ratios[s.ratio].join(' × ')} · animated loop at 30 fps`));
  const grid=el('div','export-grid');
  for(const [label,kind] of [['PNG','png'],['Transparent PNG','transparent'],['SVG','svg'],['MP4 loop','mp4'],['PNG frames ZIP','zip']]){
   const n=btn(label,()=>exportNow(kind),kind==='png'?'primary':'');n.id='export-'+kind;grid.append(n);
  }
  controls.append(grid,el('div','notice'));controls.lastChild.id='codecNotice';
  const status=el('div','notice');status.id='exportStatus';status.setAttribute('role','status');
  const p=el('progress');p.id='exportProgress';p.setAttribute('aria-label','Export progress');
  const cancel=btn('Cancel export',()=>job?.abort());cancel.id='cancelExport';
  controls.append(status,p,cancel);checkCodec();
 }
 body.append(controls);body.scrollTop=studioScroll;updateExportUI();
 if(keepScroll&&activeId&&active!==document.activeElement)$(activeId)?.focus({preventScroll:true});
}
function wireWords(n){
 let composing=false;
 n.addEventListener('compositionstart',()=>composing=true);
 n.addEventListener('compositionend',()=>{composing=false;queueMicrotask(()=>{if(!composing)edit(n.value,n);});});
 n.addEventListener('input',e=>{if(!composing&&!e.isComposing)edit(n.value,n);});
}
input.addEventListener('compositionstart',()=>composed=true);
input.addEventListener('compositionend',()=>{composed=false;queueMicrotask(()=>{if(!composed&&mode==='type')edit(input.value,input);});});
input.addEventListener('beforeinput',e=>{
 if(composed||e.isComposing)return;
 if(e.inputType==='insertLineBreak'||e.inputType==='insertParagraph'){
  if(e.cancelable){e.preventDefault();edit('',input,true);}
 }else if(e.inputType==='historyUndo'||e.inputType==='historyRedo'){
  if(e.cancelable){e.preventDefault();history(e.inputType==='historyRedo');}
 }
});
input.addEventListener('input',e=>{
 if(composed||e.isComposing||mode!=='type')return;
 if(e.inputType==='insertLineBreak'||e.inputType==='insertParagraph')edit('',input,true);
 else edit(input.value,input);
});
const handleHistory=e=>{
 const k=e.key.toLowerCase();if(!(e.ctrlKey||e.metaKey)||e.altKey||!['z','y'].includes(k))return false;
 e.preventDefault();history(k==='y'||e.shiftKey);return true;
};
window.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.isComposing||composed||e.keyCode===229)return;
 if(e.key==='Escape'&&isOpen){e.preventDefault();openStudio(false);return;}
 if(mode!=='type'||(editable(e.target)&&e.target!==input)||control(e.target))return;
 if(handleHistory(e))return;
 if(e.key==='Enter'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();edit('',input,true);return;}
 if(e.target===input||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='Backspace'){e.preventDefault();edit(split(model.text).slice(0,-1).join(''));}
 else if(e.key.length===1){e.preventDefault();edit(model.text+e.key);focusType();}
});
window.addEventListener('paste',e=>{
 if(mode!=='type'||composed||e.target===input||editable(e.target)||control(e.target))return;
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
function dismissSample(){sample=false;planted=false;syncChrome();invalidate();save();refocusDesktop();}
$('plantSample').onclick=()=>{
 const curated=!sampleEdited;edit(sampleWord);planted=curated;if(curated)s={...s,font:specimenSettings.font,size:specimenSettings.size,flower:'mix',colors:{...specimenSettings.colors},palette:'Custom colors',butterfly:true,wind:.23};
 clock=0;syncChrome();invalidate();save();if(isOpen)renderPanel();refocusDesktop();
};
$('hideSample').onclick=dismissSample;
$('showSample').onclick=()=>{sample=true;sampleEdited=s.palette!==defaults.palette||s.flower!==defaults.flower||s.font!==defaults.font;syncChrome();invalidate();save();};
$('typeMode').onclick=()=>chooseMode('type');$('posterMode').onclick=()=>chooseMode('poster');
$('studioToggle').onclick=()=>openStudio(!isOpen);$('studioClose').onclick=()=>openStudio(false);
$('undo').onclick=e=>{history();if(e.detail)refocusDesktop();};$('redo').onclick=e=>{history(true);if(e.detail)refocusDesktop();};
$('posterRegrow').onclick=regrow;$('posterExport').onclick=()=>openStudio(true,'Export');
$('posterMotion').onchange=e=>setMotion(e.target.value);$('posterPalette').onchange=e=>applyPalette(e.target.value);
$('quickPng').onclick=()=>exportNow('png');$('quickSvg').onclick=()=>exportNow('svg');
setOptions($('posterMotion'),entries(motions).map(([k,v])=>[k,v[0]]),s.motion);
for(const [name,paper,flowerColor] of palettes.slice(0,10)){
 const sw=btn('',e=>{applyPalette(name);if(e.detail)refocusDesktop();});sw.className='swatch';sw.title=name;sw.dataset.palette=name;sw.setAttribute('aria-label',name);
 sw.style.setProperty('--sw-bg',paper);sw.style.setProperty('--sw-flower',flowerColor);$('swatches').append(sw);
}
for(const k of tabs){const n=btn(k,()=>chooseTab(k));n.id=`tab-${k}`;n.setAttribute('role','tab');n.setAttribute('aria-controls','studioBody');$('studioTabs').append(n);}
$('studioTabs').addEventListener('keydown',e=>{
 const k=e.key;let index=tabs.indexOf(tab);if(k==='ArrowLeft')index--;else if(k==='ArrowRight')index++;else if(k==='Home')index=0;else if(k==='End')index=tabs.length-1;else return;
 e.preventDefault();chooseTab(tabs[(index+tabs.length)%tabs.length],true);
});
phone.addEventListener('change',()=>{if(isOpen)openStudio(true);});
reduce.addEventListener('change',()=>{if(reduce.matches){clock=0;removed=[];}dirty=true;});

function resize(){
 transition=null;
 const p=mode==='poster', paper=$('paper');let cssW=paper.clientWidth,cssH=paper.clientHeight;
 if(p){
  const [pw,ph]=ratios[s.ratio],cs=getComputedStyle(paper);
  const factor=Math.min(1,(cssW-2*parseFloat(cs.paddingLeft))/pw,(cssH-2*parseFloat(cs.paddingTop))/ph);
  w=pw;h=ph;cssW=Math.max(1,Math.floor(pw*factor));cssH=Math.max(1,Math.floor(ph*factor));
 }else{w=Math.max(1,cssW);h=Math.max(1,cssH);}
 const dpr=clamp(devicePixelRatio||1,1,2);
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
 const timeline=$('range-timeline');if(timeline&&document.activeElement!==timeline){timeline.value=clock;timeline.parentElement.querySelector('.range-value').textContent=`${clock.toFixed(2)} s`;}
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
 const info=$('codecNotice');if(!info)return;
 info.textContent=codec===null?'Checking MP4 encoder…':codec?'MP4 encoder available.':'MP4 encoding is unavailable in this browser. Use PNG frames ZIP for the same loop.';
 for(const kind of ['png','transparent','svg','mp4','zip'])$(`export-${kind}`).disabled=Boolean(job)||(kind==='mp4'&&codec!==true);
 const p=$('exportProgress');p.hidden=!job;if(progress){p.max=progress.total;p.value=progress.done;}else p.removeAttribute('value');
 $('cancelExport').hidden=!job;$('exportStatus').textContent=exportMessage;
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
icons();syncInputs();syncChrome();resize();requestAnimationFrame(frame);
if(!coarse.matches)focusType();
loadFonts().then(()=>{clearGlyphCache();invalidate();});
