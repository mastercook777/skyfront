import {rand} from './stage';
import {smooth} from './edit';
import {line,type C} from './atlas';

type Sheet='turn'|'lift';
type Get=(id:string)=>HTMLImageElement;
type Timing=[number,number][];
// Seconds on the master clock. Exposures are held drawings, never blended.
export const exposures:Record<Sheet|'keys',Timing>={
 keys:[[133,0],[134.57,1],[134.69,3],[134.80,2],[134.92,0],[135.13,1],[135.23,3],[135.34,2],[135.48,0],[135.72,1],[135.87,3]],
 turn:[[133,0],[136.48,1],[136.76,2],[136.89,3],[137.03,4],[137.79,5]],
 lift:[[140,0],[141.95,1],[142.22,2],[142.4,3],[142.88,4],[143.21,5]]
};
export function frame(sheet:keyof typeof exposures,t:number){
 const track=exposures[sheet];
 for(let j=track.length-1;j>=0;j--)if(t>=track[j][0])return track[j][1];
 return 0;
}
function cel(c:C,get:Get,id:Sheet,t:number,x:number,y:number,z:number){
 const i=frame(id,t),sy=i<3?0:512;
 const h=id==='turn'?502:510;
 c.save();c.translate(x,y);c.scale(z,z);
 c.drawImage(get(id),(i%3)*512+1,sy,509,h,0,0,509,h);
 if(id==='turn'){
  // Temple flyaways start at the parting. The tips lag the rotation;
  // the headphone band, face and boom stay on the inked exposure.
  const dx=[0,-2,-2,2,5,4][i],dy=[0,0,0,-1,1,4][i];
  const since=Math.max(0,t-136.73),wake=16*Math.sin(7*since)*Math.exp(-1.55*since);
  c.translate(dx,dy);
  for(let k=0;k<3;k++){
   const sway=3*Math.sin(3.7*t+.8*k)+wake*(1-.23*k),x=137+6*k;
   c.beginPath();c.moveTo(x,51+k*4);
   c.bezierCurveTo(99,56+k*6,49+k*8,111,66+k*6+sway,164+k*14);
   c.bezierCurveTo(52+k*8+sway,119,89,67,x,51+k*4);
   c.fillStyle=k===0?'#67343ed9':'#ffcb927d';c.fill();
  }
 }
 c.restore();
}
function flare(c:C,x:number,y:number,r:number,a:number){
 c.save();c.globalCompositeOperation='screen';c.globalAlpha=a;
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#ffe3a7');g.addColorStop(1,'#ffb17a00');
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
}
function bay(c:C,get:Get,x:number){
 c.drawImage(get('bayClean'),x,-88,2400,1350);
 c.fillStyle='#171f3970';c.fillRect(0,0,1600,900);
 for(let i=0;i<3;i++){
  const y=566+i*49;c.fillStyle=['#252e3d','#485365','#233248'][i];c.fillRect(0,y,1600,49);
  line(c,0,y,1600,y,'#ffe7b959',3);
 }
 for(let j=0;j<7;j++){
  const x=j*372-37;c.fillStyle='#1a2233';c.fillRect(x,558,20,345);
  line(c,x,558,x,900,'#fff3c442',2);
 }
}
// Two-by-two drawings. Sample inside the gutters so no adjacent exposure
// bleeds into the frame when scaled down to a phone.
const inserts={
 witness:[[117.08,0],[117.54,1],[117.68,2],[117.79,3]],
 helmet:[[143.61,0],[143.77,1],[143.87,2],[143.99,3],
         [144.14,4],[144.26,5],[144.43,6],[144.56,7]]
};
export function insert(id:keyof typeof inserts,t:number){
 let i=0;
 for(const [at,n] of inserts[id])if(t>=at)i=n;
 if(id!=='helmet')return [id,i] as const;
 return [['don','between','don','between','don','between','between','don'][i],
         [0,0,1,1,2,2,3,3][i]] as const;
}
function cutaway(c:C,get:Get,id:keyof typeof inserts,t:number){
 const [key,i]=insert(id,t),image=get(key);
 const w=Math.floor(image.naturalWidth/2),h=Math.floor(image.naturalHeight/2);
 const width=w-16,height=width*9/16;
 c.drawImage(image,w*(i%2)+8,h*Math.floor(i/2)+(h-height)*.5,width,height,0,0,1600,900);
}
// Pivot the forearms around their elbows. Place the leading knuckles
// on the same contact point, then let the nearer wrist spring back first.
export function salute(t:number,near:boolean){
 const start=near?131.93:131.74;
 const u=smooth(t,start,132.47);
 const release=smooth(t,near?132.62:132.67,133.12);
 const hit=Math.max(0,t-132.47);
 const kick=12*Math.sin(42*hit)*Math.exp(-14*hit);
 const gap=(near?417:293)*(1-u)+release*286;
 const side=near?1:-1;
 return {x:800+side*gap+kick,y:431+((near?137:77)*(1-u)-Math.sin(u*Math.PI)*24)-51*release,
  tilt:side*(.19*(1-u)-.14*release+.002*kick)};
}
function friends(c:C,get:Get,t:number){
 if(t<128.96){
  // Keep one shared eyeline. The camera passes a stanchion, with the
  // flight line moving more slowly than the pilots at the rail.
  const u=smooth(t,124.34,129.06);
  c.drawImage(get('bayClean'),-96-68*u,-135,2150,1210);
  c.fillStyle='#13233e35';c.fillRect(0,0,1600,900);
  c.drawImage(get('rail'),-29-181*u,-27,1866,1050);
  const x=136-815*u;
  c.fillStyle='#101b29ed';c.fillRect(x-250,0,250,900);
  line(c,x,0,x,900,'#384760',9);
  flare(c,356-396*u,97,632,.34+.13*Math.sin(u*Math.PI));
 }else if(t<131.74){
  // One over-the-shoulder reaction. No face swaps or head bobbing.
  const a=smooth(t,128.88,131.78);
  c.drawImage(get('CG13b'),-23-a*43,-13,1680,945);
  flare(c,402-a*112,107,534,.29-.13*a);
 }else{
  const arms=get('arms');
  c.save();
  c.filter='blur(7px)';
  c.drawImage(get('bayClean'),-117,-73,1940,1092);
  c.restore();
  c.fillStyle='#182e493b';c.fillRect(0,0,1600,900);
  for(const near of [false,true]){
   const {x,y,tilt}=salute(t,near);
   c.save();c.translate(x,y);c.rotate(tilt);
   c.drawImage(arms,near?1086:0,0,1086,724,near?-26:-1059,near?-377:-383,1086,724);
   c.restore();
  }
  flare(c,73,34,668,.29);
 }
}
function bridge(c:C,get:Get,t:number){
 if(t<134.46){
  c.drawImage(get('RoseConsole'),0,0,1600,900);
  const f=(t*1.5)%1;
  line(c,267+95*f,422+227*f,329+97*f,443+215*f,'#7bfaff89',4);
  for(let i=0;i<4;i++)if((t*3+i)%4<1)flare(c,686+i*21,497,29,.35);
 }else if(t<136.06){
  const i=frame('keys',t);
  c.drawImage(get('keys'),149,384*i+4,665,374,0,0,1600,900);
  flare(c,0,612,512,.1+.42*smooth(t,135.76,135.98));
 }else{
  const a=smooth(t,136.6,137.23),b=smooth(t,137.57,138.7);
  c.drawImage(get('bridgeClean'),-361-22*a,-198,2454,1381);
  c.fillStyle='#22254456';c.fillRect(0,0,1600,900);
  cel(c,get,'turn',t,468-48*a-13*b,-82+7*b+3*Math.sin(t*3),2.24);
  // Out-of-focus edge of the terminal remains in front of her.
  c.fillStyle='#171b2c';c.beginPath();c.moveTo(0,361);c.lineTo(131,416);c.lineTo(335,900);c.lineTo(0,900);c.fill();
  line(c,133,418,330,900,'#7de3ff9c',6);
  flare(c,206,94,654,.26+.09*b);
 }
}
export function perform(c:C,n:number,t:number,get:Get){
 c.save();c.imageSmoothingQuality='high';
 if(n===22){
  // Hold on the broken concourse. The same tower in the visor resolves
  // the first-person line before the two-year jump.
  cutaway(c,get,'witness',t);
  flare(c,119,241,260,.13+.11*smooth(t,117.47,118.02));
  c.restore();return;
 }
 if(n===24)friends(c,get,t);
 if(n===25)bridge(c,get,t);
 if(n===26&&t>=143.61){
  cutaway(c,get,'helmet',t);
  flare(c,143,38,602,.23);
  const glint=smooth(t,144.53,145.41);
  flare(c,820+306*glint,318-44*glint,107,Math.sin(glint*Math.PI)*.36);
 }else if(n===26){
  bay(c,get,-360);
  const weight=smooth(t,141.74,142.39),resolve=smooth(t,142.7,143.53);
  cel(c,get,'lift',t,431-28*weight-15*resolve,-17-26*weight-27*resolve,2.11);
  flare(c,183,26,760,.43);
  const glint=smooth(t,143.15,143.61);
  if(glint>0&&glint<1){
   const x=957+247*glint,y=501+17*glint;
   const a=Math.sin(Math.PI*glint);
   flare(c,x,y,125,.62*a);
   c.globalAlpha=.48*a;line(c,x-91,y+2,x+91,y-2,'#ffffeb',2);
   c.globalAlpha=1;
  }
 }
 if(n!==25||t>136.06){
  c.fillStyle='#fff4cc';
  for(let j=0;j<75;j++){
   const u=(rand(j)+t*.063)%1;
   c.globalAlpha=.4*Math.sin(Math.PI*u);
   c.fillRect(u*1600,rand(j+200)*900+Math.sin(j+t)*21,1+rand(j)*3,1+rand(j)*3);
  }
 }
 c.restore();
}
