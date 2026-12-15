import {clamp,ease} from '../sortie-timeline';
import {RAID_HIT} from '../sortie-raid';
import {salvoCue,SALVO_FIRE} from '../sortie-salvo';
import {fireControl,releaseControl} from '../sortie-salvo-cutin';
import {glow} from './cast';

type C=CanvasRenderingContext2D;
const beat=60/141.5;
const flash=(p:number)=>Math.sin(Math.PI*clamp(p));
export const ignition=RAID_HIT-beat;
export const ignite=(t:number)=>ease((t-ignition)/.121);
const lens=new Path2D('M360 264L424 229L413 248L394 266L364 270Z');

// The aperture wipes independently of its contents, so neither the face nor
// the moving hand skates with the panel edge.
function inset(c:C,right:boolean,u:number,w:number,h:number,paint:()=>void){
 if(u<=0)return;
 const d=Math.round(w*.14);
 c.save();
 c.translate(right?1280-w:0,right?720-h:0);
 const edge=new Path2D();
 const x=right?(w+d)*(1-u):(w+d)*u;
 if(right){edge.moveTo(x+d,0);edge.lineTo(w+6,0);edge.lineTo(w+6,h+6);edge.lineTo(x,h+6)}
 else{edge.moveTo(-6,-6);edge.lineTo(x,-6);edge.lineTo(x-d,h);edge.lineTo(-6,h)}
 edge.closePath();
 c.save();c.clip(edge);c.fillStyle='#06122a';c.fillRect(0,0,w,h);paint();c.restore();
 c.lineJoin='bevel';c.lineWidth=8;c.strokeStyle='#050e1a';c.stroke(edge);
 c.strokeStyle='#d7f3ff';c.lineWidth=2;c.stroke(edge);c.restore();
}
export function head(c:C,cel:HTMLImageElement,t:number){
 const pulse=flash((t-.086)/.185),power=ease((t-.069)/.091);
 const scale=.602+.19*ease(t/.525);
 c.translate(195+37*ease(t/.52),145-10*ease(t/.49));
 c.scale(scale,scale);c.translate(-391,-252);
 c.drawImage(cel,0,0);
 c.fillStyle='rgba(4,16,45,'+(.22-.195*power)+')';c.fillRect(0,0,1774,441);
 c.save();c.clip(lens);c.globalCompositeOperation='screen';
 const g=c.createLinearGradient(0,231,0,271);
 g.addColorStop(0,'#007bbb');g.addColorStop(.44,'#42fff2');g.addColorStop(.72,'#deffff');g.addColorStop(1,'#29d3d6');
 c.globalAlpha=power;c.fillStyle=g;c.fill(lens);
 c.fillStyle='#f2ffff';c.globalAlpha=pulse*.94;c.fill(lens);
 glow(c,412-(t-.075)*332,250,34,120,'#ffffff',1);
 c.restore();
 c.translate(391,252);c.rotate(-.303);
 glow(c,0,0,143,63,'#00fff5',.34*power+.6*pulse);
 glow(c,64,0,376,5,'#87faff',.95*pulse);
 glow(c,-8,0,58,17,'#aaffff',.38*power+.6*pulse);
}
export function hand(c:C,cel:HTMLImageElement,t:number,outline?:Path2D){
 const p=clamp((t-ignition+.13)/.415),lit=ignite(t);
 const surge=flash((t-ignition)/.166);
 // The socket is at (709,769) on the lower half of the 1774-wide atlas.
 c.translate(252+70*ease(p)+11*surge,203-12*ease(p));
 c.rotate(.032-.046*ease(p));c.scale(.771-.04*p,.771-.04*p);
 c.translate(-709,-769);
 if(outline){c.save();c.clip(outline)}
 c.drawImage(cel,0,0);
 if(outline)c.restore();
 const energy=ease((t-ignition+.081)/.094);
 glow(c,709,769,84,173,'#00cfff',energy);
 glow(c,709,769,25,82,'#ffffff',energy);
 if(!lit)return;
 c.translate(709,769);c.rotate(-.149);
 const length=821*lit;
 const beam=c.createLinearGradient(0,-66,0,66);
 for(const [v,color] of [[0,'#218aff00'],[.17,'#42cdff'],[.31,'#efffff'],[.5,'#fff'],[.74,'#f1ffff'],[.86,'#40cbff'],[1,'#267aff00']] as const)beam.addColorStop(v,color);
 c.fillStyle=beam;c.beginPath();c.moveTo(0,-61);c.lineTo(-length,-53);
 c.lineTo(-length-35,0);c.lineTo(-length,49);c.lineTo(0,61);c.bezierCurveTo(30,43,30,-43,0,-61);c.closePath();c.fill();
 glow(c,-33,0,256,208,'#79efff',.56+surge*.44);
 glow(c,-275,0,648,148,'#cceaff',.63);
 glow(c,22,0,505,310,'#2cadff',.6*surge+.23);
 glow(c,-5,0,174,6,'#ffffff',surge);
}
export function signal(c:C,t:number,cel:HTMLImageElement){
 const eye=t-(RAID_HIT-1.82*beat),grip=t-(ignition-.13);
 if(eye<0||grip>.416)return;
 inset(c,false,ease(eye/.077)*(1-ease((eye-.382)/.105)),639,249,()=>head(c,cel,eye));
 inset(c,true,ease(grip/.072)*(1-ease((grip-.324)/.092)),770,263,()=>hand(c,cel,t));
}

export function volley(c:C,t:number,consoleArt:HTMLImageElement,ready:HTMLImageElement,pressed:HTMLImageElement){
 const q=salvoCue(t);
 if(!q.active)return;
 // Hold the tactical read first. Make space for the rising wake once the
 // button bottoms out. Preserve the original glass, thumb and release frames.
 const peel=ease((t-SALVO_FIRE)/.395);
 inset(c,false,q.left,589-123*peel,302-59*peel,()=>{
  c.scale(1-peel*.205,1-peel*.205);
  c.translate(-39,-59);c.scale(1.83,1.83);
  fireControl(c,t,consoleArt);
 });
 inset(c,true,q.right,594,330,()=>{
  c.translate(-7,-31);c.scale(1.76,1.76);
  releaseControl(c,t,ready,pressed);
 });
}
