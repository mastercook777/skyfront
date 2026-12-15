import {wind} from './wind';

type C=CanvasRenderingContext2D;
// Two small pieces of the headband normally hidden by the bangs. Painted once
// onto the fixed layer, including the side bevel and the shadow behind it.
export function band(c:C){
 function fill(d:string,tint:string){c.fillStyle=tint;c.fill(new Path2D(d))}
 fill('M391 135L412 138L418 143L413 148L390 145Z','#dec8d1');
 fill('M392 135L412 137L411 139L392 137Z','#fff3ef');
 fill('M412 137L422 134L418 151L409 149Z','#8d8195');
 fill('M411 136L413 136L409 149L407 149Z','#eee1e6');
 fill('M422 133L436 136L442 145Q426 153 417 150Z','#402736');
 fill('M420 136L422 136L418 150L416 149Z','#2e1c29');
 fill('M432 139L438 136L432 148H431Z','#593a4b');
 fill('M380 167L401 165L407 174L403 183L378 178Z','#f2e6e9');
 fill('M404 165L416 164L412 183L400 181Z','#95859a');
 fill('M405 165L406 165L402 181L400 181Z','#dfd0db');
 fill('M416 166L433 161L431 179L411 181Z','#392436');
 fill('M415 166L417 167L413 181H411Z','#241727');
}
// The forelocks ride in front of the band. Turn progressively from the root,
// carrying the rim light, the lower ink line and the cast shadow together.
export function fringe(c:C,t:number,still:boolean){
 for(let i=0;i<2;i++){
  const q=still?0:wind(t-.1-i*.15),lift=q*(i?13:10);
  const x=i?382:391,y=i?172:138;
  c.save();c.translate(x,y);
  const u=lift*.25,v=lift*.68;
  const s=i?1.12:1;
  c.scale(s,1);
  function path(a:string,col:string|CanvasGradient){
   c.fillStyle=col;c.fill(new Path2D(a));
  }
  const fade=c.createLinearGradient(0,0,70,0);
  fade.addColorStop(0,'#28152668');fade.addColorStop(.8,'#2c142354');fade.addColorStop(1,'#2c142300');
  path(`M1 ${2-lift}Q27 ${19-v} 70 0Q33 ${21-v} 1 ${2-lift}`,fade);
  const coat=c.createLinearGradient(0,0,76,0);
  coat.addColorStop(0,'#ab7484');coat.addColorStop(.42,'#986273');coat.addColorStop(.74,'#895664');coat.addColorStop(1,'#88536400');
  path(`M0 ${-lift}Q25 ${5-v} 75 -16Q45 ${22-u} 0 ${-lift}`,coat);
  path(`M0 ${-lift}Q26 ${6-v} 66 -12Q29 ${11-v} 0 ${-lift}`,'#e7afbb');
  path(`M1 ${-lift}Q22 ${4-v} 44 ${-4-u}Q16 ${5-v} 1 ${-lift}`,'#ffdbd6');
  path(`M0 ${-lift}Q34 ${12-v} 65 -7Q32 ${16-v} 0 ${-lift}`,'#693c50');
  path(`M0 ${-lift}Q31 ${16-v} 64 -6Q32 ${19-v} 0 ${-lift}`,'#3c2131');
  c.restore();
 }
}
