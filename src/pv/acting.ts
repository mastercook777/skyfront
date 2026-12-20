import {rand} from './stage';
import {smooth} from './edit';
import {line,type C} from './atlas';

type Sheet='mate'|'laugh'|'turn'|'lift';
type Get=(id:string)=>HTMLImageElement;
type Timing=[number,number][];
// Seconds on the master clock. Exposures are held drawings, never blended.
// The joke, reaction and second breath are deliberately out of phase.
export const exposures:Record<Sheet|'keys',Timing>={
 mate:[[125,0],[126.71,1],[127.04,2],[127.36,1],[127.74,2],[127.96,3],[128.21,2],[128.48,5],[130.36,2],[130.64,4],[131.13,2],[131.4,4],[131.77,2],[132.02,5]],
 laugh:[[125,0],[128.96,1],[129.34,2],[129.5,3],[129.82,2],[129.98,4],[130.17,2],[130.37,3],[130.76,2],[130.92,4],[131.21,2],[131.53,3],[131.79,2],[132.06,1],[132.29,5]],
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
 const h=id==='turn'?502:id==='mate'?500:id==='laugh'?508:510;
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
function friends(c:C,get:Get,t:number){
 if(t<126.38)c.drawImage(get('CG13'),0,0,1600,900);
 else if(t<128.55){
  bay(c,get,-116);
  const lean=smooth(t,127.56,128.04)-smooth(t,128.09,128.53);
  cel(c,get,'mate',t,-36+14*lean,-135+19*lean,2.59);
  cel(c,get,'laugh',125,1095,-14,2.92);
 }else if(t<130.22){
  bay(c,get,-611);
  cel(c,get,'laugh',t,250,-118-18*Math.sin((t-129)*6),2.58);

 }else{
  bay(c,get,-322);
  const a=9*Math.sin(t*6.8),b=10*Math.sin(t*7.3);
  cel(c,get,'mate',t,-195,25+a,1.965);
  cel(c,get,'laugh',t,731,36+b,1.93);
 }
 flare(c,14,32,692,.39+.06*Math.sin(t*4));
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
 if(n===24)friends(c,get,t);
 if(n===25)bridge(c,get,t);
 if(n===26){
  bay(c,get,-360);
  const weight=smooth(t,141.74,142.39),resolve=smooth(t,142.7,143.53);
  cel(c,get,'lift',t,431-28*weight-15*resolve,-17-26*weight-27*resolve,2.11);
  flare(c,183,26,760,.43);
  const glint=smooth(t,143.25,144.46);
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
