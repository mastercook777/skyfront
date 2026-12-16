import {clamp,ease} from '../sortie-timeline';
import {glow} from './cast';

// One binocular glance before the second pair settles. A short corrective
// motion lets the pilot hold the final direction through the press.
export function gaze(t:number){
 return 1.09*ease((t-27.924)/.109)-.09*ease((t-28.033)/.104);
}

// Axis-aligned after confirmation, like the in-game corner brackets.
// All times are absolute so a paused seek can land in the middle of a turn.
export function reflectionPose(age:number){
 const turn=ease(age/.15);
 const phase=clamp((age-.065)/.164);
 const pulse=phase===1?0:Math.sin(Math.PI*phase)**2;
 return {angle:Math.PI/4*(1-turn),radius:14.2-3.6*turn+1.6*pulse,pulse,turn};
}

type C=CanvasRenderingContext2D;
export function reflection(c:C,age:number){
 const {angle,radius:r,pulse,turn}=reflectionPose(age);
 c.rotate(angle);
 const ink=turn>.55?'#ffad42':'#4cdfff';
 glow(c,0,0,36+8*pulse,32+6*pulse,ink,.29+.16*turn+.29*pulse);
 c.strokeStyle=turn>.55?(pulse>.38?'#fffce1':'#ffe19d'):'#8cf4ff';
 c.lineWidth=2.6+.45*turn+.68*pulse;c.lineCap='square';
 c.beginPath();
 for(const x of [-1,1])for(const y of [-1,1]){
  c.moveTo(x*r,y*r*.39);c.lineTo(x*r,y*r);c.lineTo(x*r*.39,y*r);
 }
 c.save();
 c.globalCompositeOperation='source-over';
 c.strokeStyle='#0d24486b';c.lineWidth+=1.8;c.stroke();c.restore();
 c.stroke();
 c.fillStyle=turn>.55?'#fff1bd':'#b7faff';
 const center=1.6+turn+1.3*pulse;
 c.fillRect(-center,-center,center*2,center*2);
 if(pulse>.01)glow(c,0,0,38,4,'#ffdf86',pulse*.84);
}

// Both irises and their painted catchlights are sampled from the original
// cel. Keep the lids in front. The distant eye follows its steeper lid.
export function glance(c:C,pilot:HTMLImageElement,q:number){
 if(!q)return;
 c.save();
 c.clip(new Path2D('M858 415 Q883 411.6 915 418 L923 424 Q913 439 890 439 L877 438 L869 435 L858 426 Z'));
 c.drawImage(pilot,842,410,91,36,842+7.4*q,410-1.15*q,91,36);
 c.restore();
 c.save();
 c.clip(new Path2D('M1080 394 Q1100 374 1127 361 L1125 371 Q1111 398 1095 398 L1082 396 Z'));
 c.drawImage(pilot,1067,356,70,50,1067+5.15*q,356-3.75*q,70,50);
 c.restore();
}
