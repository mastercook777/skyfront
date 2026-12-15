import {ease,clamp} from '../sortie-timeline';
import {head,hand} from './inserts';
import {start,exposure} from './exposures';

type C=CanvasRenderingContext2D;
let sheet:C|undefined,fist:C|undefined;
function surface(){
 const a=document.createElement('canvas');a.width=780;a.height=720;
 return a.getContext('2d')!;
}
// A single full-height exposure of the head and hand. Both planes get a
// sustained hold, with the eye leading the arm by half a beat. The live
// scene never cuts away, and the follow-through occupies the whole screen.
export function paintStrike(c:C,t:number,cel:HTMLImageElement){
 const {eye,grip}=exposure(t);if(!eye)return;
 const a=sheet??=surface(),age=t-start;
 a.clearRect(0,0,780,720);
 const push=ease(age/1.22);
 a.save();
 a.translate(198+20*push,234-21*push);a.scale(1.64,1.64);
 const blink=.014+clamp((age-.095)/.295)*.26+.18*push;
 a.translate(-195-37*ease(blink/.52),-145+10*ease(blink/.49));
 head(a,cel,blink);a.restore();
 // Carry the navy shadow of the shoulder down behind the moving fist.
 const shade=a.createLinearGradient(0,339,42,744);
 shade.addColorStop(0,'#06173500');shade.addColorStop(.15,'#07152d');
 shade.addColorStop(.51,'#142e57');shade.addColorStop(1,'#345983');
 a.fillStyle=shade;a.fillRect(0,266,780,460);
 a.save();a.globalCompositeOperation='source-atop';
 for(let i=0;i<32;i++){
  const u=(age*.51+i*.618)%1;
  const x=860-1160*u,y=425+((i*121)%288)+u*22;
  a.fillStyle=i%4?'#8acbff27':'#ffdaa797';
  a.beginPath();a.moveTo(x,y);a.lineTo(x+55+i%9*12,y-31);a.lineTo(x+2,y+1.3);a.fill();
 }
 a.restore();
 if(grip){
  const b=fist??=surface();
  b.clearRect(0,0,780,720);
  b.save();
  const pull=ease((age-.198)/.813),scale=1.11+.08*pull;
  b.translate(224-82*pull,641-79*pull+60*(1-grip));b.rotate(.115-.14*pull);
  b.scale(scale,scale);b.translate(-252,-203);
  hand(b,cel,t,gauntlet);b.restore();
  const top=641-79*pull+60*(1-grip)-scale*227;
  const shoulder=b.createLinearGradient(0,top,0,top+139);
  shoulder.addColorStop(0,'#0000');shoulder.addColorStop(.23,'#0000');shoulder.addColorStop(1,'#000');
  b.save();b.globalCompositeOperation='destination-in';b.fillStyle=shoulder;b.fillRect(0,0,780,720);b.restore();
  a.save();a.globalAlpha=grip;a.drawImage(b.canvas,0,0);a.restore();
 }
 a.save();a.globalCompositeOperation='destination-in';
 const air=a.createLinearGradient(502,0,694,0);
 air.addColorStop(0,'#000');air.addColorStop(.24,'#000000ec');
 air.addColorStop(.63,'#00000063');air.addColorStop(1,'#0000');
 a.fillStyle=air;a.fillRect(0,0,780,720);a.restore();
 c.save();c.globalAlpha*=eye;c.drawImage(a.canvas,0,0);c.restore();
}
const gauntlet=new Path2D('M656 723L674 671L704 660L793 647L802 650L798 621Q834 573 903 544L905 513L986 445H1709L1658 509L1587 539L1511 562L1432 628L1283 690L1237 724L1182 748L1157 747L1143 788L1123 806L1111 808L1087 843L1057 846L1046 838L1020 860L991 855L977 846L957 863L927 860L910 848L879 858L850 845L835 832L826 813L817 826L749 852L698 832L670 799Z');
