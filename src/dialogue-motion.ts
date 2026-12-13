// D01 approximate speaking cel synthesis. Only the localized mouth patch is
// modified; closed is the exact source. Coordinates are normalized to asset.
export type Role='pilot'|'operator';
export type MouthPreset={x:number;y:number;width:number;opening:number;angle:number;tempo:number};
export const mouthDefaults:Record<Role,MouthPreset>={
 pilot:{x:.7798,y:.615,width:.077,opening:.23,angle:7,tempo:8.2},
 operator:{x:.674,y:.493,width:.061,opening:.24,angle:5,tempo:8.2}
};
export const limits:Record<keyof MouthPreset,[number,number]>={x:[.05,.95],y:[.05,.95],width:[.02,.16],opening:[.05,.50],angle:[-35,35],tempo:[3,14]};
export function validPreset(value:unknown):MouthPreset|null{
 if(!value||typeof value!=='object')return null;
 const v=value as Record<string,unknown>,out={} as MouthPreset;
 for(const key of Object.keys(limits) as (keyof MouthPreset)[]){const n=v[key],r=limits[key];if(typeof n!=='number'||!Number.isFinite(n)||n<r[0]||n>r[1])return null;out[key]=n;}
 return out;
}
export type MouthCel=0|1|2|3;
const phrase:MouthCel[]=[0,1,2,1,2,0,1,2,1,0,0,1,2,1,2,1,0,1,2,0,1,0,0];
export function speakingCel(seconds:number,tempo:number):MouthCel{return phrase[Math.floor(Math.max(0,seconds)*tempo)%phrase.length];}
const paintedPhrase:MouthCel[]=[0,1,2,1,3,1,0,1,2,3,1,0,0,1,3,2,1,0,1,2,0,0];
export function paintedSpeakingCel(seconds:number,tempo:number):MouthCel{return paintedPhrase[Math.floor(Math.max(0,seconds)*tempo)%paintedPhrase.length];}
export function aperture(cel:MouthCel){return cel===2?1:cel===1?.48:0;}
// Feathered local pixel displacement, preserving upper/lower lip pixels.
export function mouthPatch(source:ImageData,span:number,opening:number,cel:MouthCel):ImageData{
 const w=source.width,h=source.height,out=new ImageData(new Uint8ClampedArray(source.data),w,h),gap=span*opening*aperture(cel);
 if(!gap)return out;
 const cx=w/2,cy=h/2,rx=span*.5,reach=span*.37;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=(x+.5-cx)/rx,dy=y+.5-cy;if(Math.abs(u)>=1)continue;
  const taper=Math.pow(Math.max(0,1-u*u),.9);
  const mid=-span*.035*taper,top=mid-gap*.24*taper,bottom=mid+gap*.76*taper;
  const edge=Math.max(0,1-Math.abs(dy-mid)/reach),weight=Math.min(1,edge*2.4);
  if(!weight)continue;
  const k=(y*w+x)*4;
  if(dy>top&&dy<bottom){
   const depth=(dy-top)/Math.max(.001,bottom-top),shade=depth>.72?1.2:1;
   const col=[54*shade,32*shade,32*shade];
   const aa=Math.min(1,(dy-top)*1.4,(bottom-dy)*1.4)*Math.min(1,taper*5);
   for(let c=0;c<3;c++)out.data[k+c]=source.data[k+c]*(1-aa)+col[c]*aa;
  }else{
   const shift=dy<=top?gap*.24*taper:-gap*.76*taper;
   const yy=Math.max(0,Math.min(h-1,y+shift*weight)),lo=Math.floor(yy),hi=Math.min(h-1,lo+1),t=yy-lo;
   for(let c=0;c<3;c++){const v=source.data[(lo*w+x)*4+c]*(1-t)+source.data[(hi*w+x)*4+c]*t;out.data[k+c]=v;}
  }
 }
 return out;
}
