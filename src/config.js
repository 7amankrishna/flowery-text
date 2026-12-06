export const palettes = [
 ['Rose noir','#000000','#FF1400','#3257FF','#FFB4A8','#FFFFFF'],
 ['Paper','#F3EEE4','#FF3B1F','#1C2B8F','#FFD2C4','#111111'],
 ['Midnight','#0D1B4C','#FF5A4E','#9FB4FF','#FFD6CF','#FFFFFF'],
 ['Citrus','#0E1A12','#FF8A00','#1FA463','#FFE2B8','#FFF6E8'],
 ['Orchid','#140A1F','#E63CFF','#2FB8A6','#F9D1FF','#FFFFFF'],
 ['Moss','#133A2A','#FFB7C5','#7FD18B','#FFFFFF','#F6F1E7'],
 ['Tomato','#FF1400','#FFF1E0','#0B0B0B','#FF1400','#000000'],
 ['Butter','#FFE9A8','#E4002B','#0F5132','#FFC2C2','#1A1A1A'],
 ['Blush','#FAD4D8','#C8102E','#274690','#FFE3E6','#1A1A1A'],
 ['Mono','#000000','#F2F2F2','#6E6E6E','#000000','#FFFFFF'],
 ['Pressed-flower paper','#EEE3CE','#AE545F','#676748','#E0A575','#342924'],
 ['Twilight meadow','#171626','#AE669B','#859478','#F7C49D','#F6E8DD'],
 ['Spring watercolor','#FFF4E9','#F18D9F','#728C64','#F1BF59','#3F322D'],
];
export const paletteColors = ([,paper,petals,foliage,accents,text]) => ({paper,petals,foliage,accents,text});
export const species = {rose:'Rose',sunflower:'Sunflower',dahlia:'Dahlia',peony:'Peony',cherry:'Cherry blossom',passion:'Passionflower',orchid:'Orchid',foxglove:'Foxglove',poppy:'Poppy'};
export const motions = {
 breathe:['Breathe',3], grow:['Grow & wither',6], typed:['Typed',5], gust:['Gust',4],
 reach:['Reach',6], scatter:['Scatter',6], visitor:['Visitor',7],
};
export const ratios = {square:[1080,1080],portrait:[1080,1350],landscape:[1440,1080]};
export const defaults = {
 flower:'rose', mix:Object.fromEntries(Object.keys(species).map(k=>[k,k==='rose'?0:1])),
 density:1, bloom:1, stem:1, curve:1, leaves:1, asymmetry:0.55, placement:'letters', seed:7,
 font:'playfair', size:1, tracking:0, align:'center', lineHeight:1.42,
 palette:'Rose noir', colors:paletteColors(palettes[0]), wind:0.35, speed:1, duration:3, motion:'breathe', butterfly:false,
 ratio:'square', scale:2,
};
export const specimen = {...defaults, font:'cormorant', size:1.22, wind:.23, butterfly:true,
 colors:{paper:'#120f12',text:'#f7e8db',petals:'#d66576',foliage:'#7e8964',accents:'#edb8a8'}};
export const split = text => Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text),x=>x.segment);
export const clamp = (v,a=0,b=1) => Math.max(a,Math.min(b,v));
export const ease = v => {const t=clamp(v);return t*t*(3-2*t);};
export const TAU = 2*Math.PI;
export function hash(text){let h=2166136261;for(const ch of text){h=Math.imul(h^ch.codePointAt(0),16777619);}return h>>>0;}
export function rng(seed){let s=seed|0;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
