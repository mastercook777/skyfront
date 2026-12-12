import type {HubMode} from './hangar-modes';
type RGB=readonly[number,number,number];
export const roomLighting={
 hangar:{brightness:1,saturation:1,lamp:[0,0,0] as RGB},
 operation:{brightness:.72,saturation:.84,lamp:[104,172,187] as RGB},
 simulator:{brightness:.86,saturation:.90,lamp:[174,207,230] as RGB}
} as const;
const unit=(x:number)=>Math.max(0,Math.min(1,x));
const ramp=(x:number,a:number,b:number)=>unit((x-a)/(b-a));
// Amber emitter cores and warm reflections only. The neutral blue-gray
// metal and transparent window cannot qualify. Near-white cores inherit
// eligibility from a nearby saturated warm pixel.
export function warmLampWeight(r:number,g:number,b:number,a:number,near=0){
 if(a<245)return 0;
 const amber=ramp(r-b,26,92)*ramp(g-b,8,48)*ramp(r,105,210);
 const core=ramp(Math.min(r,g,b),174,238)*near;
 return unit(Math.max(amber,core));
}
export function lampColor(r:number,g:number,b:number,mode:Exclude<HubMode,'hangar'>):RGB{
 const p=roomLighting[mode],l=(.30*r+.59*g+.11*b)/255;
 const level=.22+.78*l;
 return p.lamp.map(v=>Math.round(v*level)) as unknown as RGB;
}
export function buildLampLayers(img:HTMLImageElement,operation:HTMLCanvasElement,simulator:HTMLCanvasElement){
 const w=836,h=471,source=document.createElement('canvas');source.width=w;source.height=h;
 const c=source.getContext('2d',{willReadFrequently:true})!;c.drawImage(img,0,0,w,h);
 const pixels=c.getImageData(0,0,w,h),data=pixels.data,mask=new Float32Array(w*h);
 for(let i=0;i<mask.length;i++){const j=i*4;mask[i]=warmLampWeight(data[j],data[j+1],data[j+2],data[j+3]);}
 for(const [mode,out] of [['operation',operation],['simulator',simulator]] as const){
  out.width=w;out.height=h;const ctx=out.getContext('2d')!,image=ctx.createImageData(w,h);
  let count=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x,j=i*4;if(data[j+3]<245)continue;
   let near=mask[i];for(const dy of [-3,0,3])for(const dx of [-3,0,3]){
    const xx=x+dx,yy=y+dy;if(xx>=0&&xx<w&&yy>=0&&yy<h)near=Math.max(near,mask[yy*w+xx]*.85);
   }
   const a=warmLampWeight(data[j],data[j+1],data[j+2],data[j+3],near);
   if(a<.035)continue;const rgb=lampColor(data[j],data[j+1],data[j+2],mode);
   image.data[j]=rgb[0];image.data[j+1]=rgb[1];image.data[j+2]=rgb[2];image.data[j+3]=Math.round(a*255);count++;
  }
  ctx.putImageData(image,0,0);out.dataset.lampPixels=String(count);
 }
}


// P24: the painted cabin's opaque pixels define the actual window apertures.
// Two cheap distance fields are built ONCE after image decode, never per frame.
export function cabinDistance(w:number,h:number,seeds:Uint8Array){
 const d=new Float32Array(w*h);for(let i=0;i<d.length;i++)d[i]=seeds[i]?0:w+h;
 const diag=Math.SQRT2;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;let v=d[i];if(x)v=Math.min(v,d[i-1]+1);if(y){v=Math.min(v,d[i-w]+1);if(x)v=Math.min(v,d[i-w-1]+diag);if(x+1<w)v=Math.min(v,d[i-w+1]+diag);}d[i]=v;}
 for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;let v=d[i];if(x+1<w)v=Math.min(v,d[i+1]+1);if(y+1<h){v=Math.min(v,d[i+w]+1);if(x)v=Math.min(v,d[i+w-1]+diag);if(x+1<w)v=Math.min(v,d[i+w+1]+diag);}d[i]=v;}
 return d;
}
export function glassCoating(edge:number,lamp:number,alpha:number,reflected=lamp){
 // Thin cool coating, mild grazing-angle reflection, warm spill only
 // near a real cabin light. No broad white streak over the center.
 const aperture=1-unit(alpha/255);
 const rim=Math.exp(-edge/9),soft=Math.exp(-edge/43);
 const cool=.016+.145*rim+.075*soft;
 // Reflected lamp images offset into the pane, with a finite grazing-angle
 // falloff. Local edge highlights become visible without a center-wide veil.
 const warm=.22*Math.exp(-lamp/34)*Math.exp(-edge/42)+.18*Math.exp(-reflected/11)*Math.exp(-edge/46);
 const total=cool+warm,ratio=warm/total;
 return [Math.round(113+142*ratio),Math.round(180+11*ratio),Math.round(215-100*ratio),Math.round(255*Math.min(.32,total)*aperture)] as const;
}
export function buildObservationGlass(img:HTMLImageElement,out:HTMLCanvasElement){
 const w=out.width,h=out.height,source=document.createElement('canvas');source.width=w;source.height=h;
 const c=source.getContext('2d',{willReadFrequently:true})!;c.drawImage(img,0,0,w,h);
 const data=c.getImageData(0,0,w,h).data,opaque=new Uint8Array(w*h),lamps=new Uint8Array(w*h);
 for(let i=0;i<opaque.length;i++){const j=i*4;opaque[i]=data[j+3]>=245?1:0;lamps[i]=warmLampWeight(data[j],data[j+1],data[j+2],data[j+3])>.65?1:0;}
 const edge=cabinDistance(w,h,opaque),lamp=cabinDistance(w,h,lamps);
 const ctx=out.getContext('2d')!,image=ctx.createImageData(w,h);let count=0;
 for(let i=0;i<opaque.length;i++){if(opaque[i])continue;const j=i*4,y=Math.floor(i/w);const reflected=Math.min(y>=18?lamp[i-18*w]:w+h,y+18<h?lamp[i+18*w]:w+h);const p=glassCoating(edge[i],lamp[i],data[j+3],reflected);image.data.set(p,j);if(p[3]>10)count++;}
 ctx.setTransform(1,0,0,1,0,0);ctx.putImageData(image,0,0);
 out.dataset.glassFit='source-aperture-p25';out.dataset.reflectionPixels=String(count);
}
