import * as T from 'three';
import {paint as p,flightPaint,type Yard} from './departure-yard';
import {trackStart} from './departure-gallery';
import {cleared,ease} from './departure-time';

const exitZ=77.7,half=Math.PI/2;
export function passageAt(run:number){
 const open=ease(run,.29,1.15);
 return {open,split:8.7*open,glare:ease(run,.48,1.2)*(1-ease(run,1.46,1.74))};
}

export function launchPassage(yard:Yard,runway:T.Group){
 const length=exitZ-trackStart,centre=trackStart+length/2;
 const b=yard.batch(runway);
 const lamps=new T.Group();lamps.name='bore-clearance';runway.add(lamps);
 const signal=yard.batch(lamps);
 b.box(0,-.36,centre,17,.67,length,p.iron);
 // Close the service trench below the fixed nose of the runway.
 b.box(0,-3.55,trackStart+.34,17,6.4,.69,p.void);
 for(const s of [-1,1]){
  b.box(s*5.5,-.48,trackStart,2.21,.85,.13,p.plate);
  b.light(s*5.5,-.41,trackStart-.085,1.82,.104,.071,p.amber);
 }
 const plate=yard.skin(1024,1024,c=>flightPaint(c,true));
 for(let j=0;j<6;j++)plate(runway,0,.001,trackStart+length*(j+.5)/6,16.6,length/6,0,-half);
 const roof=yard.batch(runway);
 roof.box(0,8.83,centre,17,.48,length,p.void);
 for(const s of [-1,1]){
  // Paired polished running faces with an inset guide strip.
  b.box(s*1.65,.026,centre,.4,.058,length,p.void);
  for(const x of [1.505,1.795])b.box(s*x,.066,centre,.094,.044,length,p.ivory);
  b.light(s*1.65,.059,centre,.06,.016,length,0x8fbccd);
  b.box(s*8.72,4.2,centre,.62,8.6,length,p.void);
  b.box(s*7.49,.41,centre,1.61,.85,length,p.iron);
  b.box(s*6.7,.68,centre,.096,.139,length,p.gold);
  for(const y of [1.2,1.69])b.tube(s*6.87,y,centre,.066,length,.066,p.gold,0,half);
  // Continuous overhead cable trays with local clamps at every bulkhead.
  roof.box(s*3.37,8.09,centre,1.6,1,length,p.iron);
  roof.box(s*1.23,8.27,centre,.39,.84,length,p.edge);
  for(let j=0;j<4;j++){
   b.tube(s*7.79,3.81+j*.28,centre,.217,length,.217,j===1?p.gold:p.edge,0,half);
   roof.tube(s*(2.72+j*.35),7.48,centre,.24,length,.24,p.plate,0,half);
  }
 }
 // Deep segmented portals. The inner light, shadow lip and outside web
 // share an axis so the octagon is readable all the way to the horizon.
 const spacing=length/12;
 for(let i=0;i<12;i++){
  const z=trackStart+(i+.5)*spacing;
  const heavy=i%3===0;
  roof.box(0,7.71,z,10,.58,.97,p.plate);
  roof.box(0,7.42,z,9.84,.089,.49,p.void);
  roof.light(0,7.34,z,2.85,.084,.39,p.ice);
  for(const s of [-1,1]){
   b.armour(s*8.15,2.29,z,.41,2.41,spacing-.17,p.plate);
   b.box(s*7.89,2.41,z,.17,1.41,3.5,p.iron);
   for(let k=0;k<4;k++)b.box(s*7.71,1.95+k*.26,z,.2,.13,2.95,p.plate);
   b.box(s*7.63,3.15,z,.52,5.51,1.22,p.iron);
   b.armour(s*7.19,3.17,z,heavy?.99:.71,4.02,1.05,heavy?p.edge:p.plate);
   b.box(s*7.2,1.26,z,1.64,2.43,1.23,p.edge,-s*.36);
   b.box(s*6.61,1.17,z,.33,1.33,1.26,p.iron,-s*.36);
   for(const k of [-1,0,1])b.box(s*6.59,1.21+.33*k,z,.35,.135,1.33,p.gold,-s*.36);
   b.box(s*6.85,3.32,z,.36,1.69,1.11,p.void);
   b.box(s*6.62,3.32,z,.15,1.14,.74,p.plate);
   signal.light(s*6.5,3.32,z,.09,.72,.37,0xff3625);
   b.box(s*6.87,1.24,z+1.91,.066,.95,.07,p.gold);
   // Each arch has two angled braces, a recessed fixture and a ceramic cap.
   for(const dz of [-.58,.58])roof.box(s*5.87,6.14,z+dz,.73,4.33,.19,p.edge,s*.79);
   roof.box(s*5.87,6.14,z,.56,4.26,1.15,p.plate,s*.79);
   roof.box(s*5.59,5.87,z,.21,2.24,.89,p.void,s*.79);
   roof.light(s*5.51,5.79,z,.11,1.71,.56,0xbdffeb,s*.79);
   roof.box(s*4.23,7.55,z,.89,.86,1.54,p.edge);
   b.box(s*5.67,.035,z,.87,.069,2.52,p.void);
   b.light(s*5.67,.082,z,.57,.035,2.11,0x85ffcb);
   b.light(s*2.27,.018,z,.23,.024,1.51,0x95edff);
  }
 }
 b.finish();roof.finish();signal.finish();
 const lenses=lamps.children[0] as T.InstancedMesh;
 const hold=new T.Color(0xff3625),go=new T.Color(0x60ff9a);
 let green=false;
 // A sliding pair at the daylight end of the bore. The ribs move with each
 // leaf and the opening really reveals the sky behind the exit frame.
 const doors=[-1,1].map(s=>{
  const leaf=new T.Group();leaf.name='exit-leaf';runway.add(leaf);
  const a=yard.batch(leaf);
  a.box(s*4.45,4.27,0,8.9,9,.41,p.iron);
  for(let i=0;i<4;i++){
   a.armour(s*4.55,1.02+i*2.14,-.26,7.9,2.05,.31,i===1?p.iron:p.plate);
   a.light(s*2.04,1.02+i*2.14,-.45,1.36,.12,.06,p.ice);
  }
  a.box(s*.39,4.22,-.29,.67,8.46,.53,p.void);
  a.light(s*.12,4.22,-.61,.085,7.73,.08,p.ice);
  for(let j=0;j<5;j++)a.box(s*4.19,5.36,-.5,4.87,.18,.15,p.edge);
  a.finish();leaf.position.z=exitZ-.34;
  return {leaf,s};
 });
 // Recessed luminaires and their long, soft reflections on the steel.
 const streak=new T.Group();runway.add(streak);
 const runners=yard.batch(streak);
 for(const s of [-1,1])for(let j=0;j<10;j++){
  runners.light(s*4.4,.018,trackStart+j*6,.23,.024,2.1,0xcaffdf);
 }
 runners.finish();
 return (run:number,t:number,lit:boolean)=>{
  const state=passageAt(run);
  if(green!==cleared(run)){
   green=cleared(run);
   for(let i=0;i<lenses.count;i++)lenses.setColorAt(i,green?go:hold);
   lenses.instanceColor!.needsUpdate=true;
  }
  for(const {leaf,s} of doors)leaf.position.x=s*state.split;
  streak.visible=lit;streak.position.z=(t*31)%6;
  return state;
 };
}
