import {director,finalCut} from './director';
import {rand} from './stage';
import {smooth} from './edit';
import {stampInsignia} from '../faction-insignia';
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
function cel(c:C,get:Get,id:Sheet,t:number,x:number,y:number,z:number,i=frame(id,t)){
 const sy=i<3?0:512;
 const h=id==='turn'?502:510;
 c.save();c.translate(x,y);c.scale(z,z);
 c.drawImage(get(id),(i%3)*512+1,sy,509,h,0,0,509,h);
 // Each turn exposure already contains the locks, tips and headset
 // occlusion. Extra screen-space strokes detach on the reverse angle.
 c.restore();
}
function flare(c:C,x:number,y:number,r:number,a:number){
 c.save();c.globalCompositeOperation='screen';c.globalAlpha=a;
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#ffe3a7');g.addColorStop(1,'#ffb17a00');
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
}
// A suspended naval colour. A fixed crossbar takes the load while the
// lower hem responds to a low, oblique draught from the hangar doors.
let colours:HTMLCanvasElement|undefined;
function pennant(c:C,t:number){
 if(!colours){
  const cloth=colours=document.createElement('canvas');cloth.width=720;cloth.height=1290;
  const ink=cloth.getContext('2d')!;
  ink.fillStyle='#213f68';ink.fillRect(0,0,720,1290);
  for(const x of [18,696]){ink.fillStyle='#d5b679';ink.fillRect(x,0,5,1270)}
  for(const x of [9,32,686,708])for(let y=0;y<1288;y+=10){
   ink.fillStyle='#cfe0fb62';ink.fillRect(x,y,2,6);
  }
  stampInsignia(ink,360,567,484,'#e3edf6');
  ink.textAlign='center';ink.font='bold 104px Arial';ink.fillStyle='#e3edf6';
  ink.fillText('0 7 2',360,955);
  ink.fillStyle='#bea069';ink.fillRect(0,1216,720,13);ink.fillRect(0,1245,720,4);
  ink.fillStyle='#121d32';ink.fillRect(0,1270,720,20);
  for(let i=0;i<720;i+=3){ink.fillStyle=i%2?'#f9e7ce0b':'#08133419';ink.fillRect(i,0,1,1290)}
 }
 const time=t-140,slide=smooth(t,140,142.25);
 c.save();c.translate(105+36*slide,-65+16*slide);c.rotate(-.047);
 c.scale(1.18-.18*slide,1.18-.18*slide);
 for(let i=0;i<180;i++){
  const u=i/180,a=u*15.9-.47*Math.sin(time*2.34-u*3),b=u*37+time*.9;
  const fold=Math.sin(a)*.76+.22*Math.sin(b);
  const x=2*i,y=-27*u;
  const dx=10+22*Math.sin(2*time-.83)-14*u;
  const h=643-11*Math.cos(a)+3*Math.sin(b)+13*Math.sin(u*4-time*2.7);
  c.save();c.transform(1,0,dx/h,h/645,x,y);
  c.drawImage(colours,i*4,0,5,1290,0,0,2.55,645);
  const light=c.createLinearGradient(0,0,0,645);
  light.addColorStop(0,'#030f238a');light.addColorStop(.44,'#00000000');light.addColorStop(1,'#090f214d');
  c.fillStyle=light;c.fillRect(0,0,2.2,645);
  c.globalAlpha=.11+.38*Math.abs(fold);
  c.fillStyle=fold<0?'#030d22':'#86a3c67d';c.fillRect(0,0,2.3,645);
  c.restore();
 }
 c.restore();
}
function bay(c:C,get:Get,t:number){
 const shift=smooth(t,141.69,143.6);
 c.save();c.filter='blur(3px)';
 c.drawImage(get('bayClean'),-385+42*shift,-121+31*shift,2400,1350);
 c.restore();
 const shade=c.createLinearGradient(0,247,0,896);
 shade.addColorStop(0,'#12193248');shade.addColorStop(1,'#121932bd');
 c.fillStyle=shade;c.fillRect(0,0,1600,900);
}
// A wing passes the open hangar. Its soft-edged shadow reaches the
// foreground after the apron and leaves the two faces in sunlight.
function shadow(c:C,t:number,delay:number){
 const f=(t-125.12-delay)/2.3;
 if(f<=0||f>=1)return;
 const x=3430*f-1210;
 const grad=c.createLinearGradient(x,0,x+980,257);
 for(const [u,col] of [[0,'#15203e00'],[.25,'#15203e54'],[.63,'#15203e5c'],[1,'#15203e00']] as const)grad.addColorStop(u,col);
 c.fillStyle=grad;c.fillRect(0,0,1600,900);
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
function cutaway(c:C,get:Get,id:keyof typeof inserts,t:number,crop?:[string,number,number,number,number]){
 const [key,i,cx=.5,cy=.5,z=1]=crop??insert(id,t),image=get(key);
 const w=Math.floor(image.naturalWidth/2),h=Math.floor(image.naturalHeight/2);
 const width=(w-16)/z,height=width*9/16;
 const x=Math.max(8,Math.min(w-width-8,cx*w-width/2));
 const y=Math.max(3,Math.min(h-height-3,cy*h-height/2));
 c.drawImage(image,w*(i%2)+x,h*Math.floor(i/2)+y,width,height,0,0,1600,900);
}
// Pivot the forearms around their elbows. Place the leading knuckles
// on the same contact point, then let the nearer wrist spring back first.
export function salute(t:number,near:boolean){
 const start=near?131.93:131.74;
 const u=smooth(t,start,132.47);
 const release=smooth(t,near?132.62:132.67,133.12);
 const hit=Math.max(0,t-132.47);
 const kick=12*Math.sin(42*hit)*Math.exp(-14*hit);
 const follow=smooth(t,132.47,132.55)*(1-smooth(t,132.55,132.78));
 const gap=(near?417:293)*(1-u)+release*(near?397:263);
 const side=near?1:-1;
 return {x:800+side*gap+kick-18*follow,y:431+8*follow+((near?137:77)*(1-u)-Math.sin(u*Math.PI)*24)-51*release,
  tilt:side*(.19*(1-u)-.14*release+.002*kick+.033*follow)};
}
function friends(c:C,get:Get,t:number,cut:boolean){
 if(t<(cut?128.64:129.48)){
  // Keep one shared eyeline. The camera passes a stanchion, with the
  // flight line moving more slowly than the pilots at the rail.
  const u=smooth(t,director?125.44:124.34,cut?128.8:129.6);
  c.drawImage(get('bayClean'),-96-68*u,-135,2150,1210);
  c.fillStyle='#13233e35';c.fillRect(0,0,1600,900);
  shadow(c,t,0);
  // Approach the listener, then reverse to his friend on the intake
  // of breath. The rail stays in front of both forearms.
  const near=cut?smooth(t,126.33,128.96):0;
  if(finalCut)c.translate(-36*(1-near),0);
  c.drawImage(get('rail'),-29-181*u-185*near,-27-63*near,1866+241*near,1050+136*near);
  shadow(c,t,.36);
  // Keep the incoming shoulder clear of the unit name on the cut.
  const x=finalCut?177-976*smooth(t,125.68,127.75):136-815*u;
  c.fillStyle='#101b29ed';c.fillRect(x-250,0,250,900);
  line(c,x,0,x,900,'#384760',9);
  flare(c,356-396*u,97,632,.34+.13*Math.sin(u*Math.PI));
 }else if(t<(cut?130.12:130.46)){
  // Cut out on the laugh, before the held expression becomes a pose.
  // Arrive at the laugh, hold the drawing for the listener, release
  // into the reverse. The camera must not drift during the held cel.
  const a=finalCut&&cut?.51*smooth(t,128.61,129.16)+.49*smooth(t,129.86,130.29):
   smooth(t,cut?128.61:129.42,cut?130.18:130.53);
  // Cut in on the exhale, then settle. Keep the drawn smile intact.
  const lean=director?Math.sin(Math.PI*a)*.031:0;
  c.drawImage(get('CG13b'),-23-a*43-850*lean,-13-380*lean,1680*(1+lean),945*(1+lean));
  flare(c,402-a*112,107,534,.29-.13*a);
 }else if(t<(cut?131.76:131.91)){
  // Reverse on the same eyeline. His fist is offered first, then Ash answers.
  const u=smooth(t,cut?130.07:130.49,cut?131.82:131.92),z=1.032+(cut ? .157 : .098)*u;
  c.drawImage(get('offer'),(1-z)*1080,(1-z)*530-21*u,1600*z,900*z);
  flare(c,1009+82*u,107,447,.24-.14*u);
 }else{
  const arms=get('arms');
  if(finalCut){
   // A small camera impulse on first contact, both wrists and background
   // sharing a single pivot. The hands still meet at the authored instant.
   const age=Math.max(0,t-132.47);
   const tap=age>0?Math.exp(-9*age)*Math.sin(28*age):0;
   const push=1+.043*smooth(t,131.76,132.59)+.017*tap;
   c.translate(800,431+7*tap);c.scale(push,push);c.translate(-800,-431);
  }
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
function bridge(c:C,get:Get,t:number,cut:boolean){
 if(t<134.46){
  if(finalCut){
   // Follow the eye line to Rose's hand before cutting to the last keys.
   const ease=smooth(t,132.81,134.79);
   c.translate(803,551);c.scale(1+.069*ease,1+.069*ease);c.translate(-803,-551);
  }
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
  if(cut){
   // Her glance leads the head. Blink through the fast turn, let the
   // shoulder follow, then hold the reply without a second rotation.
   const i=t<136.38?0:t<136.75?1:t<136.834?2:t<136.92?3:t<137.66?4:5;
   const follow=smooth(t,136.78,137.48);
   if(director){
    const closer=1+.05*smooth(t,137.2,139.93);
    if(finalCut)c.translate(0,5*smooth(t,137.68,138.19)-4*smooth(t,138.19,139.62));
    c.translate(936,374);c.scale(closer,closer);c.translate(-936,-374);
   }
   const x=467-44*a-23*follow-12*b,y=-82+9*b+4*Math.sin(t*3);
   cel(c,get,'turn',t,x,y,2.24,i);
  }else cel(c,get,'turn',t,468-48*a-13*b,-82+7*b+3*Math.sin(t*3),2.24);
  // Out-of-focus edge of the terminal remains in front of her.
  c.fillStyle='#171b2c';c.beginPath();c.moveTo(0,361);c.lineTo(131,416);c.lineTo(335,900);c.lineTo(0,900);c.fill();
  line(c,133,418,330,900,'#7de3ff9c',6);
  flare(c,206,94,654,.26+.09*b);
  // A final acknowledgement from the display falls off as she looks up.
  const response=smooth(t,136.06,136.28)*(1-smooth(t,136.38,137.07));
  const screen=c.createRadialGradient(302,620,21,302,620,782);
  screen.addColorStop(0,'#79e9ff85');screen.addColorStop(1,'#77dcff00');
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=response;
  c.fillStyle=screen;c.fillRect(0,0,1600,900);c.restore();
 }
}
// Hold, glance, visor, seal, eyes. Cut across the change of location
// on the opaque glass. No interpolation between incompatible hand poses.
export function helmetBeat(t:number){
 return t<141.91?'hold':t<142.82?'resolve':t<143.84?'glass':t<144.52?'seal':'ready';
}
function suitUp(c:C,get:Get,t:number){
 const beat=helmetBeat(t);
 if(beat==='hold'||beat==='resolve'){
  bay(c,get,t);
  pennant(c,t);
  if(beat==='hold'){
   const u=smooth(t,139.88,142.18);
   cel(c,get,'lift',t,456-22*u,-19-26*u,1.818+.099*u,1);
  }else{
   const u=smooth(t,141.86,142.99);
   cel(c,get,'lift',t,19-54*u,-108-37*u,3.31+.14*u,!director&&t<142.035?2:3);
  }
  flare(c,183,26,760,.22);
  return;
 }
 if(beat==='glass'){
  // Only the glove, unit crest and dark visor are in this insert.
  const up=smooth(t,142.69,143.96);
  cutaway(c,get,'helmet',t,['between',0,.548+.032*up,.368+.065*up,1.67+.27*up]);
  const r=smooth(t,143.08,143.84);
  flare(c,361+843*r,436-144*r,290,Math.sin(Math.PI*r)*.21);
  return;
 }
 // Keep the clasp at the same point on the glass when the eyes open.
 const closed=beat==='seal',settle=smooth(t,143.84,144.16);
 const pull=smooth(t,144.42,145.68);
 const lock=Math.exp(-14*Math.max(0,t-143.84))*Math.sin(47*(t-143.84));
 cutaway(c,get,'helmet',t,[closed?'between':'don',3,.552-.013*pull+(closed?0:.012),
  .46+.021*settle+.013*lock+(closed?0:-.023),1.31-.286*pull]);
 flare(c,131,49,655,.23);
 const light=smooth(t,144.46,145.29);
 flare(c,815+354*light,326-47*light,138,.33*Math.sin(Math.PI*light));
}
export function perform(c:C,n:number,t:number,get:Get,cut=true){
 c.save();c.imageSmoothingQuality='high';
 if(n===22){
  // Hold on the broken concourse. The same tower in the visor resolves
  // the first-person line before the two-year jump.
  // Ease towards the eyes as the tower reflection clears. The warm
  // light on the left is picked up by the carrier's sunlit deck.
  const focus=smooth(t,117.79,119);
  c.translate(800,438);c.scale(1+.054*focus,1+.054*focus);c.translate(-800,-438);
  const eyeTime=director?t-.144:t;
  const blink=eyeTime<117.81?0:eyeTime<117.895?1:eyeTime<117.978?2:3;
  cutaway(c,get,'witness',t,cut?['witness',blink,.5,.5,1]:undefined);
  flare(c,145,345,931,.38*smooth(t,118.37,119));
  if(finalCut){
   // Pick up the sun from Voyager on the left of the visor, never
   // soften the expression itself with a full-frame dissolve.
   const dawn=smooth(t,118.55,119);
   flare(c,45,380,1361,.36*dawn);
  }
  flare(c,119,241,260,.13+.11*smooth(t,117.47,118.02));
  c.restore();return;
 }
 if(n===24)friends(c,get,t,cut);
 if(n===25)bridge(c,get,t,cut);
 if(n===26&&cut)suitUp(c,get,t);
 else if(n===26&&t>=143.61){
  cutaway(c,get,'helmet',t);
  flare(c,143,38,602,.23);
  const glint=smooth(t,144.53,145.41);
  flare(c,820+306*glint,318-44*glint,107,Math.sin(glint*Math.PI)*.36);
  // Establish the cockpit lamps in the visor before cutting out to the bay.
  if(t>=144.56){
   c.save();c.globalCompositeOperation='screen';
   for(let i=0;i<4;i++){
    const x=899+i*57,y=376-i*3;
    c.globalAlpha=.47*smooth(t,144.7+i*.19,144.96+i*.19);
    const lamp=c.createRadialGradient(x,y,1,x,y,37);
    lamp.addColorStop(0,'#a2efff');lamp.addColorStop(1,'#76dfff00');
    c.fillStyle=lamp;c.fillRect(x-37,y-37,74,74);
    line(c,x-10,y,x+10,y-1,'#eaffff',3);
   }
   c.restore();
  }
 }else if(n===26){
  bay(c,get,t);
  const weight=smooth(t,141.74,142.39),resolve=smooth(t,142.7,143.53);
  pennant(c,t);
  const take=smooth(t,140,141.93);
  cel(c,get,'lift',t,393+17*take-28*weight-15*resolve,-19+41*take-26*weight-27*resolve,2.17-.11*take);
  flare(c,183,26,760,.22);
  const glint=smooth(t,143.15,143.61);
  if(glint>0&&glint<1){
   const x=957+247*glint,y=501+17*glint;
   const a=Math.sin(Math.PI*glint);
   flare(c,x,y,125,.62*a);
   c.globalAlpha=.48*a;line(c,x-91,y+2,x+91,y-2,'#ffffeb',2);
   c.globalAlpha=1;
  }
 }
 if(n!==25){
  c.fillStyle='#fff4cc';
  for(let j=0;j<75;j++){
   const u=(rand(j)+t*.063)%1;
   c.globalAlpha=.4*Math.sin(Math.PI*u);
   c.fillRect(u*1600,rand(j+200)*900+Math.sin(j+t)*21,1+rand(j)*3,1+rand(j)*3);
  }
 }
 c.restore();
}
