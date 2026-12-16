// Layout in the native pixels of the two 960-high ink plates.
// Each knot gives the central axis, full width, and angular response in degrees.
// Skin and hardware are never part of a chain.
export type Knot=readonly [number,number,number,number];
export interface Lock {
 name:string; delay:number; travel:number; edge:number;
 paint:'rose'|'mauve'|'wine';
 knots:readonly Knot[];
}
export const cycle=12;
const tau=Math.PI*2;
function pulse(t:number,at:number,rise:number,fall:number){
 const u=(t-at)/(t<at?rise:fall);
 if(Math.abs(u)>=1)return 0;
 return .5+.5*Math.cos(u*Math.PI);
}
// Wind runs from the right into the gap between the pilots. A longer swell
// carries a smaller second gust. No spring inversion on the way down.
export function wind(age:number){
 const t=((age%cycle)+cycle)%cycle;
 return .16+.063*Math.sin(t*tau/6-.8)+.04*Math.sin(t*tau/3+1.3)
   +.81*pulse(t,2.16,1.34,2.28)+.22*pulse(t,3.92,.68,1.3)
   +.48*pulse(t,6.68,1.18,1.42)+.64*pulse(t,8.13,1.38,2.36)
   +.19*pulse(t,10.14,.82,1.3);
}
export function bend(lock:Lock,age:number,still=false){
 const k=lock.knots;
 let x=k[0][0],y=k[0][1];
 const out=[{x,y,w:k[0][2]}];
 for(let i=1;i<k.length;i++){
  const [X,Y,w,gain]=k[i],dx=X-k[i-1][0],dy=Y-k[i-1][1];
  const u=(i-.5)/(k.length-1),t=age-lock.delay-u*lock.travel;
  const a=still?0:gain*Math.PI/180*(wind(t)+.078*u*Math.sin(t*tau/2.4-5*u));
  // Rotate rest vectors, never their lengths. Integrate from a stationary
  // root so that the tip travels on an arc and keeps moving after the gust.
  x+=dx*Math.cos(a)-dy*Math.sin(a);
  y+=dy*Math.cos(a)+dx*Math.sin(a);
  out.push({x,y,w});
 }
 return out;
}

// Breathing is independent of the wind and blink. A shallow quick intake
// and longer release, with different timing on the two actors. The complete
// cel moves as one registered object about a point below the collar.
export function idle(age:number,rose:boolean,seated=false){
 const phase=age*tau/(rose?3.78:4.39)+(rose?1.6:.28);
 const a=phase+.15*Math.sin(age*.86);
 const breath=(Math.sin(a)+.15*Math.sin(2*a-.65))*.91;
 // Seated C2: the belt stays fixed while the upper body breathes.
 if(seated)return {y:0,zoom:1+.00125*breath,roll:0};
 const balance=.72*Math.sin(a-.58)+.28*Math.sin(age*.93+.78);
 return {y:-.235*breath,zoom:1+.0028*breath,roll:(rose?-.145:.13)*balance};
}

export const back:Lock[]=[
 // Underside stays heavy while the two lighter folds lift above it.
 {name:'mantle',paint:'wine',delay:.19,travel:.96,edge:1,knots:[
  [405,124,68,0],[359,188,76,1],[333,254,77,4],[311,320,73,11],
  [287,383,70,20],[252,444,59,23],[211,502,44,22],[155,551,27,21],[100,608,0,17]]},
 {name:'inside',paint:'mauve',delay:.21,travel:.91,edge:1,knots:[
  [401,106,45,0],[349,173,51,3],[330,233,53,9],[304,288,58,19],[279,346,49,28],
  [255,401,44,36],[210,454,37,37],[157,490,32,29],[110,527,18,24],[82,573,0,26]]},
 {name:'outer',paint:'rose',delay:.03,travel:.79,edge:1,knots:[
  [412,76,26,0],[372,135,25,6],[337,196,37,28],[305,252,40,51],[264,298,23,43],
  [241,340,8,19],[222,366,0,10]]},
 {name:'silk',paint:'mauve',delay:.08,travel:.74,edge:1,knots:[
  [416,76,18,0],[368,129,18,10],[338,172,17,36],[319,212,12,55],[302,237,6,60],
  [284,249,0,56]]},
 // The free temple tip can slide behind the cheek locks, not a loop
 // stretched between two fixed points.
 {name:'temple',paint:'rose',delay:0,travel:.39,edge:-1,knots:[
  [658,82,27,0],[692,122,23,1],[720,166,15,0],[740,209,14,-4],
  [747,247,11,-7],[740,282,7,-11],[716,309,0,-13]]},
 {name:'sweep',paint:'mauve',delay:.11,travel:.73,edge:1,knots:[
  [375,123,31,0],[343,186,43,9],[321,249,53,25],[294,305,58,48],
  [278,364,45,42],[244,419,30,34],[194,458,15,31],[155,501,0,22]]},
];
