// Single moving contact study for the isolated departure preview.
// Synthesized from scratch. No game samples, extracted data or audio inputs.
import {mkdirSync,writeFileSync} from 'node:fs';
const rate=48000,seconds=1.64,tau=2*Math.PI;
const samples=new Float32Array(rate*seconds);
let seed=332;
function random(){
 seed=(Math.imul(1664525,seed)+1013904223)|0;
 return seed/2147483648;
}
function ease(x){
 x=Math.max(0,Math.min(x,1));
 return x*x*(3-2*x);
}
function resonator(hz,q){
 const r=Math.exp(-Math.PI*hz/(rate*q));
 const feedback=2*r*Math.cos(tau*hz/rate),drive=Math.sin(tau*hz/rate)*Math.sqrt(1-r*r);
 let a=0,b=0;
 return x=>{const next=drive*x+feedback*a-r*r*b;b=a;a=next;return next;};
}
// Individual mesh contacts pass over an uneven surface. Both the thin
// guide and the heavy shell respond to the same motion. A short free
// travel between strokes lets the guide ring through the change in load.
const rail=resonator(1720,7),edge=resonator(4680,5),pin=resonator(2940,44);
const caseLow=resonator(94,4),caseHigh=resonator(337,6),rim=resonator(861,12);
const widths=Array.from({length:97},()=>1+random()*.14);
let tooth=0,phase=0,thump=0,grain=0,slip=0,weight=0,rotor=0;
for(let i=0;i<samples.length;i++){
 const t=i/rate;
 const preload=ease((t-.028)/.026)*(1-ease((t-.34)/.11));
 const pull=ease((t-.401)/.14)*(1-ease((t-1.276)/.069));
 const travel=preload+pull;
 const speed=preload*(64+99*ease(t/.32))+pull*(129-49*ease((t-.49)/.65)-32*ease((t-1.13)/.22));
 rotor+=tau*speed/rate;
 phase+=speed/(widths[tooth%widths.length]*rate);
 if(phase>=1){
  phase--;tooth++;weight=.79+.21*random();slip=.18+random()*.08;
 }
 const contact=(Math.exp(-phase*43)-.43*Math.exp(-Math.abs(phase-slip)*42))*weight;
 const n=random();grain+=.045*(n-grain);
 const rub=(n-grain)*(.095+.23*Math.abs(contact))*(.82+.18*Math.sin(rotor*.29));
 // A single cam goes over centre and comes to rest against the housing.
 const seat=t-1.343;
 const latch=seat<0?0:Math.exp(-seat*76)+.65*Math.exp(-Math.abs(seat-.054)*240);
 const load=ease((t-.46)/.41);
 const impact=2.2*latch+1.07*Math.exp(-Math.abs(t-.043)*420)+.67*Math.exp(-Math.abs(t-.426)*250);
 const force=travel*(contact+rub)+impact*n;
 thump+=.026*(force-thump);
 const motor=Math.tanh(1.9*Math.sin(rotor+.38*Math.sin(rotor*.47)+.18*grain));
 const chassis=.282*caseLow(force)+.121*caseHigh(force)+.13*rim(force);
 const steel=.45*rail(force-thump)+.44*edge(force)+.14*pin(force);
 const note=pull*(.74+.24*Math.sin(rotor*.115))*(motor+.26*Math.sin(rotor*3)+.14*Math.sin(rotor*5));
 samples[i]=(1.11-.69*load)*steel+(.095+.52*load)*chassis+.092*note
  +.103*((1-load)*travel+impact*.5)*(n-grain)*(.27+.73*Math.abs(motor));
}
// Short asymmetric returns retain a stable centre on one phone speaker.
const wav=Buffer.alloc(44+4*samples.length);
wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,22);
wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*4,28);
wav.writeUInt16LE(4,32);wav.writeUInt16LE(16,34);
wav.write('data',36);wav.writeUInt32LE(wav.length-44,40);
let peak=0;
for(let ch=0;ch<2;ch++){
 let dc=0;
 for(let i=0;i<samples.length;i++){
  const x=samples[i]+.156*(samples[i-830-ch*287]??0)-.093*(samples[i-1871+ch*193]??0);
  dc+=.004*(x-dc);
  const y=.88*Math.tanh(1.89*(x-dc))*ease((samples.length-i-1)/2400);
  peak=Math.max(peak,Math.abs(y));
  wav.writeInt16LE(Math.round(32767*y),44+i*4+2*ch);
 }
}
if(!(peak>.4&&peak<.9))throw Error('Fold study amplitude');
mkdirSync('public/op/audio',{recursive:true});
writeFileSync('public/op/audio/fold-study-332.wav',wav);
