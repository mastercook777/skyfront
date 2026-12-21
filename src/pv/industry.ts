import {air,group,Stage,sides} from './stage';
import {smooth} from './edit';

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
   box(train,-0xfff0b7,2.07,1.14,0,.085,.27,1.3);
  }
 }
 const near=group(s.world);
 for(let i=0;i<3;i++)s.orb(near,0x534539,i*2.23,-4.81-i*.43,16,3.6,2.4,1.6);
 s.animate=p=>{
  const travel=2.8*p;
  s.look(travel,0,depth,travel,0,0);
  train.position.set(-21+45*p,deck-.085,0);
  near.position.x=-5-10*p;
  s.key.intensity=.25+2.22*smooth(p,.16,.5);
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
 };
 return s;
}

export function streetPass(){
 const s=new Stage(),plane=air(s);
 s.animate=p=>{
  const f=smooth(p,.24,.95);
  s.look(0,0,0,0,0,-1);
  plane.rotation.set(-.065,1.38,-.58,'YXZ');
  plane.position.set(-71+145*f,12+1.2*f,-81+25*f);
  plane.visible=p>.24&&p<.95;
 };
 return s;
}
