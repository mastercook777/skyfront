import {air,group,Stage,sides,mist} from './stage';
import {smooth} from './edit';
import {finalCut} from './director';

const pi=Math.PI,iron=0x26303c,ochre=0xe9a140,rim=0xa6b1ba,oxide=0x964128;

// Lens normal to the viaduct, with wheel bottoms on the deck at 31.5% height.
export function orePass(){
 const s=new Stage(),{box,tube}=s,train=group(s.world);
 const depth=32,f=2*depth*Math.tan(21*pi/180),deck=.185*f;
 for(let i=0;i<12;i++){
  const x=-4.38*i;
  box(train,iron,x,.39,0,4.32,.23,1.24);
  for(const k of sides)for(const offset of [1.18,1.68]){
   tube(train,iron,x+k*offset,.185,.54,.185,.3,pi/2);
   tube(train,rim,x+k*offset,.185,.7,.079,.04,pi/2);
  }
  // Undercarriage, steps and hardware catch the light just above the rail.
  box(train,iron,x-2.19,.35,0,.35,.12,.39);
  for(const k of sides){
   box(train,0x3b4350,x+k*1.43,.305,.66,1.02,.156,.102);
   box(train,0xb7a793,x+k*1.43,.343,.721,.74,.03,.03);
   box(train,0xd5a269,x+k*1.91,.49,.66,.22,.078,.046);
  }
  if(i){
   box(train,oxide,x,.93,0,4.07,.88,1.26);
   box(train,0x48372f,x,1.4,0,3.84,.18,1.12);
   for(let m=-4;m<=4;m++){
    s.orb(train,0x52433e,x+m*.405,1.46,0,.29,.18+.11*Math.cos(i*m),.5);
    box(train,0x713024,x+m*.45,.94,.65,.056,.87,.06);
   }
   box(train,0xc47a4e,x,1.38,.66,4.1,.05,.05);
  }else{
   box(train,ochre,x,.98,0,4.12,.99,1.28);
   box(train,ochre,x+1.06,1.61,0,1.48,.68,1.35);
   box(train,iron,x+1.06,1.98,0,1.68,.11,1.43);
   box(train,iron,x,.73,.65,4.12,.15,.035);
   for(let j=0;j<2;j++)box(train,0x293641,.8+j*.54,1.65,.69,.45,.38,.05);
   for(let j=0;j<10;j++)box(train,iron,x-1.76+j*.17,1.15,.66,.1,.39,.04);
   box(train,0x6a4938,1.057,1.535,.708,1.3,.034,.025);
   for(const x of [.8,1.34])box(train,0x577994,x,1.72,.72,.39,.16,.03);
   for(const x of [.26,1.88]){
    box(train,rim,x,1.06,.714,.04,1.08,.055);
    for(let j=0;j<4;j++)box(train,0xaba597,x,.48+j*.158,.76,.225,.033,.16);
   }
   box(train,iron,2.112,.425,0,.18,.36,1.38);
   for(const k of sides)box(train,-0xfff0b7,2.079,1.21,k*.51,.09,.13,.16);
  }
 }

 s.animate=p=>{
  const travel=2.8*p;
  s.look(travel,0,depth,travel,0,0);
  train.position.set(-21+45*p,deck-.085,0);
  s.key.intensity=1.38+1.09*smooth(p,.16,.5);
 };
 return s;
}

// A fixed hoist carriage carries the engine by two steel lifting shoes.
// The lift columns telescope from the deck, never through the wing.
export function enginePass(){
 const s=new Stage(),{box,tube}=s,bay=group(s.world),lift=group(bay),motor=group(lift,0,.05,0);
 motor.rotation.y=-.54;
 for(const [z,r,h,col] of [[-1.94,1.14,1.08,iron],[-1.4,1.39,.44,rim],[-.67,1.48,1.13,iron],[.48,1.64,1.3,0xacb5c0],[1.2,1.65,.14,0xe5ddd0],[1.29,1.49,.08,0x1c2533]]){
  tube(motor,col,0,0,z,r,h,pi/2);
 }
 for(let i=0;i<31;i++){
  const a=i*2*pi/31;
  box(motor,0x495967,.87*Math.cos(a),.87*Math.sin(a),1.36,1.13,.115,.068,0,-.33,a+.24);
  if(i%3===0)box(motor,0x4a5560,1.52*Math.cos(a),1.52*Math.sin(a),-.66,.1,.17,1.12,0,0,a);
 }
 s.orb(motor,0x94a2ae,0,0,1.44,.36,.36,.48);
 // Machined inlet lip, fan track, cowling latches and the two service lines.
 s.hull(motor,0xc7d4d9,[[1.14,1.66,1.66,0],[1.44,1.64,1.64,0],[1.52,1.57,1.57,0],[1.49,1.49,1.49,0],[1.39,1.46,1.46,0]],56);
 for(let i=0;i<36;i++){
  const a=i*pi/18;
  box(motor,0x6a7880,1.656*Math.cos(a),1.656*Math.sin(a),.6,.027,.021,.94,0,0,a);
  if(i%6===0)s.plate(motor,0xd6a252,1.65*Math.cos(a),1.65*Math.sin(a),.92,.044,.13,.17,0,0,a);
 }
 for(const y of [-.25,.19]){
  s.beam(motor,rim,1.41,y,-1.74,1.56,y,-.14,.048);
  s.beam(motor,ochre,1.56,y,-.14,1.55,y+.46,.09,.052);
 }
 for(let i=0;i<5;i++)tube(motor,0x647683,0,0,-.88-i*.29,1.51-i*.046,.055,pi/2);
 for(const k of sides){
  box(lift,iron,k*1.18,1.38,0,.25,.87,.33);
  box(lift,rim,k*1.18,1.8,0,.41,.18,.65);
  box(bay,ochre,k*1.65,-6.44,0,.84,3.9,1.12);
  tube(lift,rim,k*1.65,-3.53,0,.24,3.81);
  box(lift,ochre,k*1.65,-1.37,0,.42,.98,1.5);
  box(lift,iron,k*1.67,-1.39,.81,.22,.32,.18);
 }
 if(finalCut){
  // Two pins dock with the open pylon before the first weld. The
  // hydraulic columns and both clamps travel with the engine cradle.
  for(const k of sides){
   box(lift,iron,k*.69,1.65,-.12,.31,.54,.57);
   box(lift,rim,k*.69,1.97,-.12,.19,.27,.42);
   box(lift,ochre,k*1.18,1.91,0,.29,.21,.49);
   for(const y of [-1.45,-1.12,1.3,1.62])tube(lift,rim,k*1.24,y,.23,.073,.14,pi/2);
   for(const y of [-4.54,-4.94,-5.34])tube(lift,iron,k*1.65,y,0,.265,.09);
  }
 }
 box(lift,ochre,0,-1.91,0,4.44,.48,1.54);
 for(let j=-4;j<=4;j++)box(lift,iron,j*.48,-1.9,.78,.2,.45,.03,0,0,-.43);
 s.animate=p=>{
  const x=1-smooth(p,.02,.48);
  const settle=Math.max(0,p-.685);
  const weight=.056*Math.sin(settle*62)*Math.exp(-22*settle);
  motor.rotation.z=.019*Math.sin(Math.PI*x)-weight*.4;
  s.look(0,0,16,0,0,0);
  bay.position.x=-2.7*x-.08;
  lift.position.y=-.3-2.1*(1-smooth(p,.19,.69))+weight;
  if(finalCut){
   const seat=smooth(p,.49,.683);
   lift.position.y+=.141*seat;
   s.key.intensity=2.05+.59*(1-seat);
  }
 };
 return s;
}

// One orbit in world space. The ship flies east throughout. Tilt from
// the children's sight line, clear the port wing, then pull up to the chart.
export function streetPass(overMap=false){
 const s=new Stage(),plane=air(s);
 plane.rotation.y=pi/2;
 const trails=group(plane);
 for(const k of sides)s.beam(trails,mist,k*3.61,-1.39,-4,k*3.61,-1.39,-245,.055);
 s.animate=p=>{
  const t=overMap?5*p:(p-1)*(43-37.875);
  const arc=smooth(t,-1.43,1.69),lift=smooth(t,.91,4.93);
  const angle=1.03-2.599*arc,r=74-37*smooth(t,-3.82,.46)+205*lift;
  const lead=t<0?.48+.095*t-.037*t*t:.48+.095*t-.007*t*t;
  const height=.305+.14*smooth(t,-2.45,.3)+.055*smooth(t,.3,2.1);
  s.look(0,-r*Math.sin(angle),r*Math.cos(angle));
  s.eye.setViewOffset(1600,900,0,900*(.5-height),1600,900);
  plane.position.x=(lead-.5)*2*r*Math.tan(pi*21/180)*16/9;
  trails.visible=t>.75;
  s.wakeOpacity(.28*smooth(t,.75,1.62));
 };
 return s;
}
