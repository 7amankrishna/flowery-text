import {Muxer,ArrayBufferTarget} from 'mp4-muxer';
import {Zip,ZipPassThrough} from 'fflate';
import {paint} from './scene.js';
const fps=30;
const codecs=['avc1.420034','avc1.420033','avc1.4d0034','avc1.640034'];
export async function encoderConfig(width,height){
 if(!globalThis.VideoEncoder||!globalThis.VideoFrame)return null;
 for(const codec of codecs){
  try {
   const options={codec,width,height,framerate:fps,bitrate:Math.round(width*height*5),avc:{format:'avc'},latencyMode:'quality'};
   if((await VideoEncoder.isConfigSupported(options)).supported)return options;
  }catch{/* Try the next profile. */}
 }
 return null;
}
function canvasFor(w,h){const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;return canvas;}
function blobOf(c){return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('The browser could not create the PNG.')),'image/png'));}
const breathe=()=>new Promise(res=>setTimeout(res,0));
export function download(blob,name){const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),45000);}
export async function still(scene,kind,factor){
 if(kind==='svg')return new Blob([paint(null,scene).svg(scene.w,scene.h,'Type Garden botanical composition')],{type:'image/svg+xml'});
 const c=canvasFor(Math.round(scene.w*factor),Math.round(scene.h*factor)),g=c.getContext('2d');
 g.scale(c.width/scene.w,c.height/scene.h);paint(g,{...scene,transparent:kind==='transparent'});return blobOf(c);
}
export async function animate(scene,kind,signal,progress){
 const c=canvasFor(scene.w,scene.h),g=c.getContext('2d'),frames=Math.round(scene.settings.duration*fps);
 const check=()=>{if(signal.aborted)throw new DOMException('Export cancelled','AbortError');};
 const render=i=>paint(g,{...scene,time:(i/fps)*scene.settings.duration/(frames/fps),loop:true,caret:false});
 if(kind==='zip'){
  const chunks=[];let zipError;
  const zip=new Zip((err,chunk)=>{if(err)zipError=err;else chunks.push(chunk);});
  try {
   for(let i=0;i<frames;i++){
    check();render(i);
    const data=new Uint8Array(await (await blobOf(c)).arrayBuffer());check();
    const item=new ZipPassThrough(`garden-${String(i+1).padStart(4,'0')}.png`);item.mtime=new Date('2020-01-01T00:00:00Z');zip.add(item);item.push(data,true);
    if(zipError)throw zipError;progress(i+1,frames);
   }
   zip.end();if(zipError)throw zipError;return new Blob(chunks,{type:'application/zip'});
  }finally{zip.terminate();}
 }
 const config=await encoderConfig(scene.w,scene.h);check();
 if(!config)throw new Error('MP4 encoding is unavailable in this browser. Download PNG frames instead.');
 const muxer=new Muxer({target:new ArrayBufferTarget(),video:{codec:'avc',width:scene.w,height:scene.h,frameRate:fps},fastStart:'in-memory'});
 let failure;
 const enc=new VideoEncoder({output:(chunk,meta)=>{try{muxer.addVideoChunk(chunk,meta);}catch(e){failure=e;}},error:e=>{failure=e;}});
 try {
  enc.configure(config);
  for(let i=0;i<frames;i++){
   check();if(failure)throw failure;render(i);
   const ts=Math.round(i*1e6/fps), duration=Math.round((i+1)*1e6/fps)-ts;
   const frame=new VideoFrame(c,{timestamp:ts,duration});
   try{enc.encode(frame,{keyFrame:i%60===0});}finally{frame.close();}
   if(enc.encodeQueueSize>8)await enc.flush(); else if(i%4===0)await breathe();
   progress(i+1,frames);
  }
  await enc.flush();check();if(failure)throw failure;muxer.finalize();
  return new Blob([muxer.target.buffer],{type:'video/mp4'});
 }finally{if(enc.state!=='closed')enc.close();}
}
