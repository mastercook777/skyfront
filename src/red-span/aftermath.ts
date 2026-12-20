import * as T from 'three';
import {type Director} from '../lifeline-director';
import type {Enemy} from '../combat';
import {seed} from './land';
import {Kit,iron,white,dark,orange,slate} from './kit';

type Floor=(x:number,z:number)=>number;
const soot=0x393437,steel=0x554e46,canvas=0xb17a39;
// Environmental storytelling at the scale of the tactical camera. The marks
// are paint and debris only. They never change pathfinding or trigger zones.
export function dressing(k:Kit,pads:{x:number,z:number}[],h:Floor){
 const {box,cyl,beam}=k,r=seed(91073);
 for(const [i,p] of pads.entries()){
  const {x,z}=p;
  // Cross panels laid out by the stranded teams, packs and a field litter.
  const y=h(x,z);
  k.group([x-4.25,y,z+1.55],i?.24:-.32,()=>{
   box(iron,0,.1,0,2.32,.19,2.32);
   box(canvas,0,.21,0,2.18,.07,2.18);
   box(white,0,.26,0,.51,.06,1.78);
   box(white,0,.27,0,1.78,.06,.51);
   for(const s of [-1,1]){
    box(dark,0,.16,1.93+.39*s,2.86,.13,.12);
    box(white,.99*s,.19,1.9,.13,.18,.92);
    cyl(s<0?iron:orange,-1.85,.47,s*.42,.4,.88);
   }
   box(0x838467,0,.14,1.94,2.12,.14,.74);
  });
  for(const sign of [-1,1]){
   const a=x+sign*3.1,b=z+sign*2.58;
   box(white,a,h(a,b)+.13,b,.22,.095,1.31);
   box(white,a-sign*.55,h(a,b)+.15,b+.55*sign,1.28,.08,.21);
  }
 }
 // Torn cable drums, patched seams, skid marks and shrapnel at the two
 // approaches. Preserve the clean lane down the centre for the convoy.
 for(const anchor of [-107,-82,-59,-31,-13]){
  for(const sign of [-1,1]){
   const z=sign*.83;
   for(let i=0;i<5;i++){
    const x=anchor+i*1.07,b=z+.22*Math.sin(i*.8);
    box(i%2?soot:0x443d39,x,h(x,b)+.06,b,1,.055,.16,-.14*Math.cos(i*.8));
   }
  }
  for(let i=0;i<10;i++){
   const x=anchor+4*r(),z=(i%2?1:-1)*(1.25+.25*r());
   box(i%3?steel:slate,x,h(x,z)+.08,z,.13+r()*.53,.12,r()*.3+.08,r()*3);
  }
 }
 for(const [x,z] of [[-101,3.2],[-116,-3],[-16,3.6],[6.8,6.2]]){
  k.group([x,h(x,z),z],r()-.5,()=>{
   for(const s of [-1,1])cyl(steel,s*.52,.59,0,.59,.12,0,Math.PI/2);
   cyl(iron,0,.58,0,.42,1,0,Math.PI/2);
   beam(dark,[.1,.07,0],[1.44,.07,.9],.07);
   box(orange,1.53,.31,0,.42,.64,.46,.12);
  });
 }
}

// Record only observed armor kills. Keep a fixed-size ring of scorched
// treads and broken plates so large waves cannot grow the scene graph.
export function aftermath(scene:T.Scene,h:Floor){
 const capacity=12;
 const batch=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),capacity*10);
 batch.frustumCulled=false;batch.count=0;scene.add(batch);
 const matrix=new T.Object3D(),ink=new T.Color();
 const tracked=new Set<Enemy>();
 let cursor=0;
 function burn(e:Enemy){
  const {x,z}=e.root.position,y=h(x,z);
  const a=e.root.rotation.y,c=Math.cos(a),s=Math.sin(a);
  let n=cursor*10;
  function part(col:number,u:number,v:number,w:number,d:number,height:number,angle=0){
   matrix.position.set(x+c*u+s*v,y+.07+height/2,z-s*u+c*v);
   matrix.rotation.set(0,a+angle,.02);
   matrix.scale.set(w,height,d);matrix.updateMatrix();
   batch.setMatrixAt(n,matrix.matrix);batch.setColorAt(n++,ink.setHex(col));
  }
  part(0x483f36,0,0,1.9,2.92,.04,.16);
  part(0x2a2827,0,0,1.54,2.65,.12,-.13);
  for(const side of [-1,1]){
   part(soot,.83*side,.06, .31,1.97,.27,.09*side);
   part(steel,1.4*side,-.97*side,.52,.63,.16,.66);
   part(0x8c472f,-.27*side,.39*side,.72,.99,.29,-.41);
   part(iron,.4*side,1.8*side,.18,.68,.14,.8);
  }
  batch.count=Math.max(batch.count,n);batch.instanceMatrix.needsUpdate=true;
  batch.instanceColor!.needsUpdate=true;
  cursor=(cursor+1)%capacity;
 }
 return (d?:Director)=>{
  if(!d?.battle)return;
  for(const unit of tracked)if(unit.hp<=0){burn(unit);tracked.delete(unit);}
  for(const e of d.battle.live)if(['tank','aa','heavyTank','artillery'].includes(e.card.id))tracked.add(e);
 };
}
