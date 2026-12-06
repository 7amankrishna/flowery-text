import {split} from './config.js';
const LIMIT=280;
export const cleanText = text => text.replace(/\r\n?/g,'\n').replace(/[\x00-\x08\x0B-\x1F\x7F]/g,'').replace(/\t/g,' ');
export class GardenText {
 constructor(saved=[]){this.items=saved.slice(0,LIMIT).map(({id,ch})=>({id,ch,birth:-1e6}));this.past=[];this.future=[];}
 get text(){return this.items.map(g=>g.ch).join('');}
 replace(text,now){
  const next=split(cleanText(text)).slice(0,LIMIT),old=this.items;
  let start=0,tail=0;
  while(start<old.length&&start<next.length&&old[start].ch===next[start])start++;
  if(start===old.length&&start===next.length)return false;
  while(tail<old.length-start&&tail<next.length-start&&old[old.length-1-tail].ch===next[next.length-1-tail])tail++;
  this.past.push(old);if(this.past.length>100)this.past.shift();this.future=[];
  const prefix=old.slice(0,start),suffix=old.slice(old.length-tail),used=new Set([...prefix,...suffix].map(g=>g.id));
  const insert=next.slice(start,next.length-tail).map((ch,i)=>{
   let id=String(start+i);while(used.has(id))id+='+';used.add(id);return {id,ch,birth:now};
  });
  this.items=[...prefix,...insert,...suffix];return true;
 }
 restore(redo=false){
  const src=redo?this.future:this.past,dest=redo?this.past:this.future;
  if(!src.length)return false;dest.push(this.items);this.items=src.pop();return true;
 }
}
