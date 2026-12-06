export const palettes = [
  ['Rose noir','#000000','#FF1400','#3257FF','#FFB4A8','#FFFFFF'],
  ['Mulberry silk','#1D1218','#D97D9A','#7E9172','#EFC0A4','#F8EDE6'],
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
  ['Sage & blush','#F6F1E7','#C97D8C','#7C8C6E','#E7C3A3','#332E2A'],
  ['Peach dusk','#241820','#F0A08C','#6F8069','#F6D2AE','#FBEDE3'],
  ['English garden','#F4EEDD','#BE5A6A','#5C7250','#E7C27C','#2B2A24'],
  ['Lavender haze','#EAE5F2','#9C7CB6','#788879','#E5C9E7','#332C3E'],
  ['Night bloom','#11161A','#E6C7D7','#5B7A6A','#C6E3F2','#F2EDE6'],
  ['Terracotta','#F2E2D3','#C4634B','#7A8B62','#E9B48C','#3A2A24'],
  ['Porcelain blue','#F1F5F8','#6E8FBF','#5D7F72','#EADFCB','#22303F'],
  ['Golden meadow','#FBF4DE','#E3B23C','#7C8B4F','#F0D9A0','#3B3526'],
  ['Sea glass','#EAF2EF','#7EA6A0','#567A6D','#D9C2A3','#233430'],
  ['Dusty blue','#1A2230','#9FB6D4','#7F9489','#F0D9B5','#F4EFE7'],
];
export const paletteColors = ([,paper,petals,foliage,accents,text]) => ({paper,petals,foliage,accents,text});
export const species = {
  rose:'Rose', sunflower:'Sunflower', dahlia:'Dahlia', peony:'Peony',
  cherry:'Cherry blossom', passion:'Passionflower', orchid:'Orchid',
  foxglove:'Foxglove', poppy:'Poppy', tulip:'Tulip', anemone:'Anemone',
  cosmos:'Cosmos', lavender:'Lavender', hydrangea:'Hydrangea',
};
export const speciesKeys = Object.keys(species);
const mixOf = list => Object.fromEntries(speciesKeys.map(k => [k, list[k] || 0]));
export const bouquets = [
  {name:'Rose noir', palette:'Rose noir', flower:'mix', mix:mixOf({rose:3,dahlia:2,peony:2,cherry:1,orchid:1}), butterflies:3, butterflyType:'mixed', flight:'drift', motion:'breathe'},
  {name:'Cottage garden', palette:'Sage & blush', flower:'mix', mix:mixOf({rose:2,peony:3,anemone:2,cosmos:2,cherry:2,lavender:1}), butterflies:2, butterflyType:'white', flight:'flutter', motion:'breathe'},
  {name:'Wildflower field', palette:'Golden meadow', flower:'mix', mix:mixOf({cosmos:3,poppy:2,cherry:2,lavender:3,sunflower:1,tulip:1}), butterflies:3, butterflyType:'painted', flight:'drift', motion:'gust'},
  {name:'Moonlit bed', palette:'Night bloom', flower:'mix', mix:mixOf({orchid:3,peony:2,hydrangea:2,anemone:2,cosmos:1}), butterflies:2, butterflyType:'luna', flight:'float', motion:'breathe'},
  {name:'Blue hour', palette:'Dusty blue', flower:'mix', mix:mixOf({hydrangea:3,cosmos:2,orchid:2,peony:1,lavender:1}), butterflies:2, butterflyType:'morpho', flight:'drift', motion:'reach'},
  {name:'Blush bouquet', palette:'Blush', flower:'mix', mix:mixOf({peony:3,rose:2,tulip:2,cherry:2,anemone:1}), butterflies:2, butterflyType:'peacock', flight:'flutter', motion:'breathe'},
  {name:'Golden hour', palette:'Terracotta', flower:'mix', mix:mixOf({sunflower:3,poppy:2,tulip:2,cosmos:1,lavender:1}), butterflies:2, butterflyType:'monarch', flight:'drift', motion:'gust'},
  {name:'Glass garden', palette:'Sea glass', flower:'mix', mix:mixOf({anemone:2,cosmos:3,cherry:2,lavender:2,hydrangea:1}), butterflies:2, butterflyType:'glass', flight:'flutter', motion:'breathe'},
];
export const motions = {
  breathe:['Breathe',3,'A slow, even breath across every stem.'],
  grow:['Grow & wither',6,'Each bloom grows, opens and fades in a loop.'],
  typed:['Typed',5,'Letters arrive one by one, then the garden clears.'],
  gust:['Gust',4,'A stronger wind rolls through the planting.'],
  reach:['Reach',6,'Stems lean toward the light at different times.'],
  scatter:['Scatter',6,'Blooms appear in a loose, unpredictable scatter.'],
  visitor:['Visitor',7,'A long, unhurried drift for butterfly guests.'],
};
export const flights = {
  drift:['Drifting', 'Wide, lazy loops around the words'],
  flutter:['Fluttering', 'Quick, nervous zig-zags'],
  hover:['Hovering', 'Tight circles near the blooms'],
  float:['Floating', 'A soft rise and fall above the garden'],
  parade:['Parading', 'A slow crossing along the baseline'],
  swarm:['Swarming', 'A loose cluster dancing together'],
};
export const ratios = {square:[1080,1080],portrait:[1080,1350],landscape:[1440,1080]};
export const textCases = {none:'As typed',upper:'UPPERCASE',lower:'lowercase',title:'Title Case'};
export const butterlyTypes = {mixed:'Mixed flock'};
export const defaults = {
  flower:'rose', mix:mixOf({rose:2,sunflower:1,dahlia:1,peony:2,cherry:1,passion:1,orchid:1,foxglove:1,poppy:1,tulip:1,anemone:1,cosmos:2,lavender:1,hydrangea:1}),
  density:1.2, bloom:1.05, stem:1, curve:.95, leaves:1, asymmetry:.55, spread:1, height:1, placement:'letters', seed:7,
  font:'playfair', size:1, tracking:0, align:'center', lineHeight:1.42, wordSpacing:.02, textCase:'none', lift:0,
  palette:'Mulberry silk', colors:paletteColors(palettes.find(p=>p[0]==='Mulberry silk')), wind:.35, speed:1, duration:3, motion:'breathe',
  butterflies:3, butterflyType:'mixed', butterflySize:1, butterflySpeed:1, flight:'drift', butterflyTint:.38, butterflyBeat:1,
  grain:.2, vignette:.28, aura:.32, motes:12,
  ratio:'square', scale:2,
};
export const specimen = {...defaults, font:'cormorant', size:1.22, density:1, wind:.23,
  butterflies:4, butterflyType:'mixed', butterflySize:1.05, flight:'flutter', motion:'breathe',
  grain:.3, vignette:.46, aura:.45, spread:1.1,
  colors:{paper:'#120f12',text:'#f7e8db',petals:'#d9687a',foliage:'#7e8964',accents:'#edb8a8'}};
export const split = text => Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text),x=>x.segment);
export const clamp = (v,a=0,b=1) => Math.max(a,Math.min(b,v));
export const ease = v => {const t=clamp(v);return t*t*(3-2*t);};
export const TAU = 2*Math.PI;
export function hash(text){let h=2166136261;for(const ch of text){h=Math.imul(h^ch.codePointAt(0),16777619);}return h>>>0;}
export function rng(seed){let s=seed|0;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
export function transformText(text, mode){
  if(mode==='upper')return text.toUpperCase();
  if(mode==='lower')return text.toLowerCase();
  if(mode==='title')return text.replace(/(^|[\s\n])(\p{L})/gu,(m,a,b)=>a+b.toUpperCase());
  return text;
}
