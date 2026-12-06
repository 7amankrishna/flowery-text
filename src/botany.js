import {TAU,clamp,ease} from './config.js';
import {blend} from './draw.js';
import {rose} from './original-rose.js';

// Petals are drawn from the point of attachment along a local, upward-facing axis.
const petalShapes={
 ray:'M0 0C-.09 -.19 -.24 -.63 -.13 -.88Q-.08 -1 0 -1Q.15 -1.02 .18 -.82C.22 -.56 .11 -.17 0 0Z',
 point:'M0 0C-.2 -.25 -.32 -.49 -.23 -.72Q-.17 -.88 .02 -1C.17 -.9 .31 -.64 .25 -.44Q.2 -.19 0 0Z',
 skirt:'M0 .03C-.23 -.13 -.6 -.43 -.5 -.69Q-.57 -.83 -.32 -.94Q-.27 -1.08 -.05 -1Q.12 -1.12 .27 -.96Q.53 -.93 .48 -.73C.61 -.41 .29 -.03 0 .03Z',
 fold:'M0 .03C-.25 -.03 -.44 -.31 -.42 -.53Q-.56 -.65 -.35 -.78Q-.32 -.94 -.15 -.88Q.03 -1.07 .15 -.85Q.35 -.95 .41 -.65C.63 -.44 .16 -.04 0 .03Z',
 notch:'M0 .05C-.19 -.13 -.55 -.59 -.4 -.85Q-.26 -1.08 -.08 -.98L.015 -.88Q.12 -1.06 .29 -.97C.65 -.83 .38 -.33 0 .05Z',
 cup:'M0 .02C-.19 -.12 -.33 -.44 -.27 -.72Q-.22 -.97 0 -1Q.22 -.97 .27 -.72C.33 -.44 .19 -.12 0 .02Z',
 round:'M0 0C-.3 -.05 -.54 -.34 -.5 -.63Q-.46 -.97 0 -1Q.46 -.97 .5 -.63C.54 -.34 .3 -.05 0 0Z',
 wing:'M0 .02C-.28 -.06 -.52 -.4 -.42 -.68Q-.36 -.88 -.1 -.93Q.16 -1.02 .34 -.82C.56 -.55 .28 -.06 0 .02Z',
 spear:'M0 0Q-.31 -.36 -.24 -.64Q-.18 -.84 0 -1Q.25 -.87 .24 -.64Q.31 -.43 0 0Z',
 orchid:'M0 .04C-.52 -.07 -.72 -.46 -.53 -.81C-.32 -1.14 .17 -1.04 .4 -.86C.7 -.58 .48 -.15 0 .04Z',
 crinkle:'M0 .12C-.34 .08 -.65 -.2 -.7 -.48Q-.67 -.59 -.72 -.66Q-.8 -.74 -.63 -.78Q-.68 -.9 -.48 -.89Q-.42 -1.06 -.27 -.94Q-.16 -1.1 0 -.99Q.16 -1.12 .27 -.92Q.49 -1 .54 -.86Q.74 -.84 .63 -.69Q.77 -.56 .61 -.47C.55 -.27 .26 .06 0 .12Z',
};
const petals=(b,c,shape,angle,r,w,t,shade,detail=true)=>{
 if(t<.01)return;
 b.group(0,0,r*w*t,r*t,angle);
 const fill=blend(c.petals,shade<.5?'#30152c':c.accents,Math.abs(shade-.5)*1.15);
 b.path(petalShapes[shape],fill,blend(fill,c.accents,.37),.013);
 if(detail){
  const vein=blend(fill,c.accents,.56);
  b.path('M0 -.08Q-.06 -.46 .005 -.88M-.02 -.35Q-.16 -.51 -.22 -.7M-.01 -.42Q.12 -.58 .16 -.72','none',vein,.011);
 }
 b.end();
};
function ring(b,c,shape,n,r,w,offset,open,start,spread,m,variation=0.12,wind=0){
 for(let i=0;i<n;i++){
  const wobble=Math.sin(i*4.23+m*8), t=ease((open-start-i/n*spread)/(.45-spread*.45));
  petals(b,c,shape,i/n*TAU+offset+wobble*variation*.45+wind*Math.sin(i*1.7+m),r*(1+wobble*variation),w,t,.47+.39*Math.sin(i*2.16+m),r>.4);
 }
}
const center=(b,c,open,r,n,col)=>{
 b.dot(0,0,r*ease(open),col);
 for(let i=0;i<n*ease(open);i++){
  const a=i*2.39996323,d=r*.93*Math.sqrt((i+.4)/n);
  b.dot(Math.cos(a)*d,Math.sin(a)*d,r*(.11+(i%3)*.019),blend(c.accents,col,(i%4)*.18));
 }
};
export function flower(b,kind,c,open,phase,m=.5,asym=.55,wind=.3,mini=false){
 if(open<=.002)return;
 const t=clamp(open), a=asym*.23;
 const dark=blend(c.petals,'#19121c',.82);
 if(kind==='rose'){
  // Call the preserved rose in its original pixel-sized coordinate space.
  b.group(0,0,.025);
  rose(b,0,0,34,0,{ph1:m*TAU,ph2:m*22,turns:1.7+m*.8},t*1170,null,{red:c.petals,line:c.accents});
  b.end();
 }else if(kind==='sunflower'){
  const gold={...c,petals:blend(c.petals,'#edaf3b',.64)};
  ring(b,gold,'ray',19,1.04,1.15,0,t,.02,.16,m,a);
  ring(b,gold,'ray',16,.87,1.08,.19,t,.14,.11,m+2,a*.6);
  center(b,gold,(t-.25)/.75,.44,mini?28:105,blend(gold.petals,'#2d191b',.92));
 }else if(kind==='dahlia'){
  for(let j=0;j<4;j++)ring(b,{...c,petals:blend(c.petals,c.accents,j*.13)},'point',14-j*2,1-j*.195,1.02+j*.12,j*.26,t,j*.113,.11,m+j,a*.58);
  center(b,c,(t-.5)*2,.12,13,dark);
 }else if(kind==='peony'){
  ring(b,c,'skirt',7,1.03,1.24,.15,t,0,.16,m,a);
  for(let j=0;j<3;j++)ring(b,{...c,petals:blend(c.petals,c.accents,.18+j*.15)},'fold',8-j,.77-j*.16,1.29,j*.49,t,.18+j*.11,.17,m+j,a*1.23);
  center(b,c,(t-.66)*3,.095,10,dark);
 }else if(kind==='cherry'){
  ring(b,{...c,petals:blend(c.petals,c.accents,.43)},'notch',5,.96,1.03,0,t,0,.14,m,a*.55);
  b.dot(0,0,.22*ease((t-.29)*2.2),blend(c.petals,dark,.38));
  for(let i=0;i<13;i++){
   const r=(.19+.14*Math.sin(i*2.1)**2)*ease((t-.37)*2), angle=i/13*TAU;
   b.group(0,0,1,1,angle);b.stroke([[0,0],[.028,-r*.6],[0,-r]],c.accents,.013);b.dot(0,-r,.025,c.accents);b.end();
  }
 }else if(kind==='passion'){
  ring(b,c,'spear',10,1,1.08,0,t,.01,.12,m,a);
  const f=ease((t-.25)*1.9);
  for(let i=0;i<(mini?24:46);i++){
   const r=f*(.63+.09*Math.sin(i*2)),z=(i%2-.5)*.12;
   b.group(0,0,1,1,i/(mini?24:46)*TAU);b.stroke([[0,-.14*f],[z,-r*.72],[z*.4,-r]],c.accents,.023);b.stroke([[0,-.18*f],[z*.7,-r*.55]],dark,.022);b.end();
  }
  b.group(0,-.04,ease((t-.67)*3.1)+.00001);
  b.path('M0 -.28L.095 -.112L.28 -.076L.15 .059L.18 .24L0 .15L-.18 .24L-.15 .059L-.28 -.076L-.095 -.112Z',blend(c.accents,'#9b9a4a',.43),dark,.026);
  [[0,-.17],[-.13,.08],[.13,.08]].forEach(([x,y])=>b.dot(x,y,.055,c.accents));b.dot(0,0,.07,dark);b.end();
 }else if(kind==='orchid'){
  [-2.32,0,2.32].forEach((ang,i)=>petals(b,c,'spear',ang,.94,.8,ease(t*2.3-i*.11),.56));
  [-1.16,1.16].forEach((ang,i)=>petals(b,c,'orchid',ang,1.02,1,ease((t-.13-i*.05)*2.3),.78));
  b.group(0,0,ease((t-.33)*1.75)+.00001);
  b.path('M-.16 -.13Q-.54 -.29 -.43 .13Q-.27 .07 -.25 .35Q-.31 .61 0 .69Q.3 .68 .26 .35Q.29 .03 .44 .12Q.54 -.28 .16 -.13Z',dark,c.accents,.023);
  b.path('M-.19 .31Q0 .15 .19 .31Q.17 .61 0 .63Q-.17 .61 -.19 .31Z',c.petals,c.accents,.025);b.dot(0,0,.09,c.accents);b.end();
 }else if(kind==='foxglove'){
  b.group(0,-.46,t*1.3,t*1.3);
  const shell=blend(c.petals,c.accents,.19);
  b.path('M0 -.25C-.28 -.22 -.24 .12 -.37 .44Q-.46 .63 -.2 .76Q0 .9 .2 .76Q.46 .63 .37 .44C.24 .12 .27 -.23 0 -.25Z',shell,c.accents,.022);
  b.path('M-.365 .53Q-.32 .37 -.15 .45Q0 .37 .16 .45Q.32 .37 .365 .53Q.43 .68 .19 .76Q0 .85 -.19 .76Q-.43 .68 -.365 .53Z',blend(shell,dark,.43),c.accents,.035);
  for(let i=0;i<16;i++){
   const x=Math.sin(i*34.12)*.285,y=.6+Math.cos(i*7.21)*.129*(1-Math.abs(x));
   b.dot(x,y,.027+.012*(i%3),c.accents);b.dot(x,y,.014+.008*(i%3),dark);
  }
  b.path('M-.07 -.12Q-.13 .23 -.24 .42M.07 -.12Q.13 .23 .24 .42','none',c.accents,.015);b.end();
 }else if(kind==='tulip'){
  const cup=blend(c.petals,c.accents,.1);
  petals(b,{...c,petals:blend(c.petals,dark,.25)},'cup',-.42,1.12,1.3,ease(t*1.6),.34);
  petals(b,{...c,petals:blend(c.petals,dark,.25)},'cup',.42,1.12,1.3,ease(t*1.6),.66);
  petals(b,{...c,petals:blend(c.petals,dark,.1)},'cup',0,1.02,1.2,ease((t-.06)*1.7),.52);
  petals(b,{...c,petals:cup},'cup',-.88,.92,1.08,ease((t-.12)*1.9),.8);
  petals(b,{...c,petals:cup},'cup',.88,.92,1.08,ease((t-.12)*1.9),.2);
  const g=ease((t-.42)*2.6);
  if(g>.01){b.group(0,.06,g,g);b.path('M-.2 .06Q0 -.14 .2 .06Q0 .24 -.2 .06Z',dark,c.accents,.02);b.end();}
 }else if(kind==='anemone'){
  ring(b,c,'round',9,.98,1.12,0,t,.01,.15,m,a*.8);
  ring(b,{...c,petals:blend(c.petals,c.accents,.22)},'round',8,.68,1.04,.28,t,.2,.15,m+1.5,a*.6);
  center(b,{...c,petals:blend(c.petals,dark,.5)},(t-.32)*2,.24,mini?22:38,blend(dark,'#241219',.35));
  const st=ease((t-.46)*2.4);
  if(st>.01)for(let i=0;i<16;i++){const th=i/16*TAU,r=.16+.23*(i%3)/3;b.group(0,0,st);b.stroke([[Math.cos(th)*r*.4,Math.sin(th)*r*.4],[Math.cos(th)*r,Math.sin(th)*r]],c.accents,.018);b.dot(Math.cos(th)*r,Math.sin(th)*r,.024,c.accents);b.end();}
 }else if(kind==='cosmos'){
  ring(b,{...c,petals:blend(c.petals,'#fff7ef',.28)},'notch',8,1.02,1.08,0,t,.02,.18,m,a*.7);
  ring(b,{...c,petals:blend(c.petals,c.accents,.2)},'notch',8,.82,1.02,.38,t,.22,.14,m+1,a*.5);
  const disc=blend(c.petals,'#e2b955',.72);
  center(b,{...c,petals:disc},(t-.24)*1.7,.2,mini?18:34,blend(disc,'#5c3a20',.65));
 }else if(kind==='lavender'){
  const spike=ease(t*1.5);
  if(spike>.01){
   b.group(0,mini?.34:.52,spike*(mini?1:1.2),spike*(mini?1:1.2));
   b.stroke([[0,.4],[0,-1.02]],blend(c.foliage,c.accents,.18),mini?.04:.026);
   b.stroke([[0,-.02],[.14,-.16]],blend(c.foliage,c.accents,.18),.016);
   b.stroke([[0,.16],[-.15,.02]],blend(c.foliage,c.accents,.18),.016);
   const count=mini?5:9;
   for(let i=0;i<count;i++){
    const u=i/count, y=mini?.26-u*.86:.34-u*1.3, side=i%2?1:-1, rr=(mini?.27:.155)-(mini?.02:.045)*u;
    const openF=ease((t-.04-u*.5)*3.2);
    if(openF<.01)continue;
    b.group(side*.07*(1-u*.5),y,openF,openF,(i%3-1)*.18);
    for(let k=0;k<4;k++)petals(b,{...c,petals:blend(c.petals,c.accents,.1+.22*(i%4)/3)},'round',k/4*TAU+.4,rr,1,.92,.46);
    b.dot(0,0,rr*.3,blend(c.petals,dark,.32));
    b.end();
   }
   b.end();
  }
 }else if(kind==='hydrangea'){
  const head=ease((t-.02)*1.6);
  if(head>.01){
   b.group(0,-.02,head,head);
   const ringPos=mini?[[0,-.02],[.31,-.02],[-.31,-.02],[.15,-.3],[-.15,-.3],[.16,.24],[-.16,.24]]:[[0,-.04],[.25,-.02],[-.25,-.02],[.12,-.26],[-.12,-.26],[.13,.2],[-.13,.2],[.38,-.2],[-.38,-.2]];
   for(let i=0;i<ringPos.length;i++){
    const [fx,fy]=ringPos[i];
    const openF=ease((t-.06-i*.03)*2.5);
    if(openF<.01)continue;
    b.group(fx,fy,openF,openF,i*.8);
    const tone=blend(c.petals,c.accents,.06+.38*(i%4)/3);
    for(let k=0;k<5;k++)petals(b,{...c,petals:tone},'round',k/5*TAU+.32,mini?.29:.26,1.02,1,.42);
    b.dot(0,0,.038,blend(c.accents,dark,.35));
    b.end();
   }
   b.end();
  }
 }else if(kind==='poppy'){
  for(let i=0;i<4;i++){
   const flutter=Math.sin(phase*3+i*2+m)*.06*wind;
   petals(b,c,'crinkle',i*TAU/4+.3+flutter,1+Math.sin(i*7+m)*a,1.12,ease((t-i*.044)*1.85),.25+i*.16);
  }
  center(b,c,(t-.27)*1.5,.27,31,dark);b.dot(0,0,.105*ease((t-.42)*2),blend(c.accents,dark,.38));
 }
}

export function leaf(b,x,y,a,l,t,c,m){
 if(t<.01)return;
 b.group(x,y,l*t,l*t,a);
 const green=blend(c.foliage,'#101913',.15+.28*m), lit=blend(c.foliage,c.accents,.23);
 b.path('M0 0Q.28 -.35 .55 -.28Q.79 -.23 1 -.1Q.66 .19 .35 .14Q.15 .12 0 0Z',green,lit,.009);
 b.path('M0 0Q.56 -.08 .96 -.1M.32 -.036Q.43 -.16 .51 -.22M.38 -.049Q.53 .035 .65 .056M.58 -.071Q.68 -.157 .74 -.168','none',lit,.013);
 b.end();
}
export function butterfly(b,x,y,r,p,c,angle=0){
 const flap=.46+.54*Math.abs(Math.cos(p*11));
 b.group(x,y,r,r,angle);
 for(const side of [-1,1]){
  b.group(0,0,side*flap,1);
  b.path('M0 .06C.11 -.3 .24 -.77 .77 -.9C1.23 -1 .96 -.18 .53 .08Q.97 .46 .53 .68Q.18 .82 0 .06Z',blend(c.petals,c.accents,.57),c.accents,.035);
  b.path('M.04 .08Q.37 -.18 .83 -.76M.1 .08Q.44 .21 .62 .55M.25 -.19Q.63 -.37 .82 -.37','none',blend(c.petals,'#291c2b',.65),.028);
  b.dot(.6,-.43,.082,c.accents);b.dot(.51,.42,.064,c.accents);b.end();
 }
 b.path('M0 .54L0 -.36M0 -.26Q-.07 -.55 -.26 -.61M0 -.26Q.07 -.55 .26 -.61','none',blend(c.accents,'#291c2b',.45),.058);b.end();
}
