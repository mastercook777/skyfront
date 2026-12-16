// Original Flight Deck Foley. No input files, synth presets or recordings.
// Render once off the phone's audio thread. Time arguments are seconds.
import {mkdirSync,writeFileSync} from 'node:fs';
const rate=32000,tau=Math.PI*2;
const frames=t=>Math.round(rate*t);
let seed=0x51c2;
function dust(){
 seed=(Math.imul(seed,1664525)+1013904223)|0;
 return seed/2147483648;
}
const ramp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>ramp(t)**2*(3-2*ramp(t));

// Damped modes driven by short contacts or by continuous surface friction.
// Normalize the impulse response to unit energy, independent of decay.
function mode(hz,decay){
 const r=Math.exp(-1/(rate*decay)),angle=tau*hz/rate;
 const k=2*r*Math.cos(angle),scale=2*Math.sin(angle)*Math.sqrt(1-r);
 let a=0,b=0;
 return x=>{const v=k*a-r*r*b+x*scale;b=a;a=v;return v;};
}
function low(hz){
 let y=0;const k=1-Math.exp(-tau*hz/rate);
 return x=>y+=k*(x-y);
}
function track(seconds){
 const left=new Float32Array(frames(seconds)),right=new Float32Array(left.length);
 // Calibrate by the loudest 24 ms, keeping the attack and natural tail.
 function layer(at,len,level,pan,sample){
  const data=new Float32Array(frames(len)),n=frames(.024);
  let rms=0,sum=0;
  for(let i=0;i<data.length;i++){
   const t=i/rate;
   data[i]=sample(t,t/len)*ramp((len-t)/.008);
   sum+=data[i]**2-(i<n?0:data[i-n]**2);
   rms=Math.max(rms,sum/n);
  }
  const g=level/Math.sqrt(rms+1e-10),start=frames(at);
  for(let i=0;i<data.length&&i+start<left.length;i++){
   const p=typeof pan==='number'?pan:pan(i/data.length);
   const v=g*data[i];
   left[i+start]+=v*Math.sqrt(1-p);
   right[i+start]+=v*Math.sqrt(1+p);
  }
 }
 // Strike several connected plates. A second, weaker contact follows
 // the first by a few milliseconds as the edge comes to rest.
 function strike(at,pitch,level,pan=0,ring=1){
  const modes=[1,1.58,2.77,4.61,7.13,9.81,14.19,21.7].map((ratio,i)=>
   mode(Math.min(13000,pitch*ratio*(1+.017*dust())),ring*[.043,.071,.033,.114,.052,.032,.03,.015][i]));
  const soften=low(3400+4*pitch);
  layer(at,.47*ring,level,pan,t=>{
   const crack=dust()*(Math.exp(-t*820)+.52*Math.exp(-Math.abs(t-.006)*720));
   const hit=soften(crack);
   let body=0;
   for(let i=0;i<modes.length;i++)body+=modes[i](hit)*(i<3?1:.39);
   return body+.12*crack;
  });
 }
 // Loaded tracks. Rolling contacts accelerate under the casing, then
 // coast down. Each shoe meets the rail with a different force.
 function slide(at,len,level,pan,scale){
  const shell=mode(247*scale,.018),lip=mode(1516*scale,.008),axle=mode(96*scale,.032);
  const smear=low(2400*scale),base=low(290);
  let phase=0,weight=0,slip=0;
  layer(at,len,level,pan,(t,u)=>{
   const v=Math.sin(Math.PI*u)**.63;
   phase+=(19+62*v)*scale/rate;
   if(phase>=1){phase-=1;weight=.6+dust()*.36;slip=dust()*.03;}
   const grain=dust(),drag=grain*(.11+.06*Math.cos(phase*tau*5)+weight*Math.exp(-phase*15));
   const contact=smear(drag),scrape=contact-base(contact);
   return smooth(u/.11)*smooth((1-u)/.16)*(.4+.6*v)*
    (shell(contact)+.57*axle(contact)+.47*lip(scrape)+.37*scrape+slip*grain);
  });
 }
 // Expanding air jets and turbulent tunnel wash. Independent vortices
 // on either side, with a shared low-frequency pressure front.
 function air(at,len,level,pan,attack,fall,tone){
  const l=low(tone),h=low(tone*.135),eddy=low(33),cavity=mode(tone*.23,.003);
  layer(at,len,level,pan,(t,u)=>{
   const n=l(dust()),f=n-h(n);
   return (f+.57*cavity(f))*(1+eddy(dust())*6)*smooth(t/attack)*(1-u)**fall;
  });
 }
 function mass(at,level,hz=86){
  const rumble=mode(hz,.047),wall=mode(hz*2.36,.06),soften=low(440);
  layer(at,.62,level,0,t=>{
   const load=soften(dust())*Math.exp(-t*27);
   return rumble(load)+.75*wall(load);
  });
 }
 function print(name,release=0){
  // Asymmetric early returns from the two walls, followed by a short
  // diffuse tail. Avoid polarity tricks so the fold-down works on phones.
  const wav=Buffer.alloc(44+4*left.length);
  wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
  wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,22);
  wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*4,28);
  wav.writeUInt16LE(4,32);wav.writeUInt16LE(16,34);
  wav.write('data',36);wav.writeUInt32LE(wav.length-44,40);
  const mono=left.map((x,i)=>(x+right[i])*.5);
  let peak=0;
  for(const [ch,dry] of [left,right].entries()){
   const wall=low(3200),dc=low(33);
   const taps=Array.from({length:24},(_,j)=>[frames(.016+.003*ch+j*.012+dust()*.004),
    (j<3?.145:.085*dust())*Math.exp(-j*.132)]);
   for(let i=0;i<dry.length;i++){
    let wet=0;
    for(const [delay,gain] of taps)if(i>=delay)wet+=mono[i-delay]*gain;
    const mix=dry[i]+wall(wet);
    const hold=i<frames(release)?smooth((release-.12-i/rate)/.076):1;
    const y=Math.tanh(1.24*(mix-dc(mix)))*.87*smooth((dry.length-1-i)/frames(.046))*hold;
    peak=Math.max(peak,Math.abs(y));
    wav.writeInt16LE(Math.round(y*32767),44+i*4+ch*2);
   }
  }
  if(!Number.isFinite(peak)||peak<.1)throw Error('Unexpected silence in '+name);
  writeFileSync('public/op/audio/deck-'+name+'-331.wav',wav);
  console.log('Deck',name,seconds,peak.toFixed(3));
 }
 return {strike,slide,air,mass,print};
}

mkdirSync('public/op/audio',{recursive:true});
{
 const f=track(3.12);
 f.strike(.025,548,.066,.17,.38);
 f.strike(.061,308,.047,.19,.4);
 f.air(.59,.61,.043,-.23,.022,1.9,4800);
 f.strike(.673,186,.067,-.29);
 f.mass(.72,.062);
 f.slide(1.08,1.95,.041,u=>.54-u,.72);
 f.air(1.17,1.94,.032,.12,1.03,.65,1270);
 f.print('carriage');
}
{
 const f=track(3.13),lock=2.38;
 f.slide(.014,2.37,.053,-.19,.57);
 f.air(.025,2.35,.046,.15,.62,.55,760);
 f.air(lock-.38,.68,.048,-.42,.19,1.6,2680);
 f.mass(lock,.145,74);
 f.strike(lock+.017,135,.094,.24,1.1);
 f.strike(lock+.072,284,.084,-.29,.74);
 f.air(lock+.058,.5,.058,.14,.024,1.94,5900);
 f.print('lift');
}
{
 const f=track(2);
 // Unlock, running rail, opposing hinge, two shoulders seating in order.
 f.strike(.135,375,.084,-.34,.6);
 f.strike(.182,249,.086,.38,.57);
 f.air(.169,.47,.062,-.24,.028,1.25,4920);
 f.slide(.194,.548,.083,u=>-.52+.72*u,1.26);
 f.strike(.573,174,.074,.23,.6);
 f.slide(.554,.738,.076,u=>.53-u,.82);
 f.air(.648,.785,.049,.26,.39,.86,2540);
 f.slide(.888,.463,.07,.04,1.84);
 f.strike(1.198,344,.067,.4,.57);
 f.strike(1.286,230,.116,-.31,.96);
 f.mass(1.358,.149,93);
 f.strike(1.369,144,.133,.12,1.17);
 f.strike(1.424,510,.084,.31,.64);
 f.air(1.436,.438,.041,-.27,.019,2.03,3350);
 f.print('fold');
}
{
 const f=track(3.95),go=1.42;
 f.slide(.025,1.186,.037,0,.42);
 f.air(.29,1,.063,0,.84,.45,1480);
 f.strike(go,485,.138,.15,.46);
 f.mass(go+.004,.199,78);
 f.strike(go+.024,128,.115,-.17,1.3);
 f.air(go+.002,.474,.092,.06,.012,1.51,6530);
 f.air(go+.017,2.31,.124,0,.124,2.64,440);
 for(const side of [-1,1]){
  f.air(go+.063,1.43,.049,side*.47,.08,1.66,2080);
  f.air(go+.263+.066*side,.41,.055,side*.54,.12,1.46,3150);
  f.air(go+1.254,.97,.038,side*.44,.28,1.86,2670);
 }
 f.print('release',go);
}
