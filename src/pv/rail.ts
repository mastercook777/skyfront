import {renderLayeredLaunch} from '../sortie-launch';
import {audioContext} from '../runtime-audio';
import {decodeAssetImage,releaseAssetImage} from '../asset-network';

// Prepaint the real catapult at rest during the call. Only this canvas crosses
// the mount boundary. The field owns the green signal and forward movement.
export async function standby(){
 const images=['plane-layer','sky-hd','tunnel-painted'].map(id=>{
  const img=new Image();img.src=import.meta.env.BASE_URL+'op/sortie/'+id+'.webp';return img;
 });
 try{
  await Promise.all(images.map(decodeAssetImage));
  const c=document.createElement('canvas');c.width=1280;c.height=720;
  const ctx=c.getContext('2d');if(!ctx)return;
  renderLayeredLaunch(ctx,images[0],images[1],images[2],0,0,matchMedia('(pointer:coarse)').matches,true);
  return c;
 }finally{for(const img of images)releaseAssetImage(img)}
}
export function holdRail(frame:HTMLCanvasElement,air?:AudioBuffer){
 const cover=document.createElement('div');cover.id='runtime-departure';cover.dataset.source='pv';cover.append(frame);
 let release=()=>{};
 // Carry the existing cockpit ambience through cold shader compilation.
 // No second score, alarm, launch impulse or narration is started here.
 if(air&&air.duration>18)try{
  const ctx=audioContext(),src=ctx.createBufferSource(),gain=ctx.createGain(),now=ctx.currentTime;
  src.buffer=air;src.connect(gain);gain.connect(ctx.destination);
  gain.gain.value=0;gain.gain.linearRampToValueAtTime(.43,now+.19);
  src.onended=()=>{src.disconnect();gain.disconnect()};
  src.start(now,air.duration-11);
  let stopped=false;
  release=()=>{
   if(stopped)return;stopped=true;
   const t=ctx.currentTime;gain.gain.cancelScheduledValues(t);
   gain.gain.setTargetAtTime(0,t,.058);src.stop(t+.32);
  };
 }catch{/* Silent mode must not prevent field entry. */}
 return {cover,release};
}
