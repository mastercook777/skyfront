import * as T from 'three';
import type {Vec} from '../sim';
import {defaults} from '../sim';
import type {Hero} from '../hero';
import type {Combat} from '../combat';
import type {Match} from '../match';
import {hqFireFactor} from '../warfield-layout';
import {HQ_X,LIMIT_X,LIMIT_Z,landingPoint,canLand,type Point} from '../map';
import {strideRatio} from '../gait';
import {createBastion} from './rig';
import {BastionMotion} from './motion';
import {GatlingCycle,gatlingPairDamage} from './gatling';
import {Melee,bastionMelee} from '../melee';
import {FULL_SALVO_HALF_ANGLE,FULL_SALVO_RANGE,FullSalvoWeapon,
 SalvoAllocation,fullSalvoGroundDamage,fullSalvoMissileDamage,inSalvoSector,salvoPoint,salvoRecoil} from './full-salvo';

export const BASTION_GROUND_SPEED=8;
export const BASTION_AI_AIM_SECONDS=.70;
export const BASTION_AI_LOCK_SECONDS=.25;
export const BASTION_ESCAPE_RANGE=9, BASTION_ESCAPE_REACTION=.68, BASTION_ESCAPE_COOLDOWN=4.5;
export type EscapeThreat=Point&{range:number};
// A short relocation, not prolonged aerial kiting. Favor real landing cells
// near normal Gatling range, away from the blade and local anti-air fire.
// Search only at commitment/replan, never every frame.
export function chooseBastionEscape(p:Point,enemy:Point,threats:readonly EscapeThreat[]):Point|null{
 const away=Math.hypot(p.x-enemy.x,p.z-enemy.z)>.01?Math.atan2(p.x-enemy.x,p.z-enemy.z):Math.PI/2;
 let best:Point|null=null,score=-Infinity;
 for(const radius of [10,13,16])for(const offset of [0,Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2,3*Math.PI/4,-3*Math.PI/4,Math.PI]){
  const q=landingPoint(T.MathUtils.clamp(p.x+Math.sin(away+offset)*radius,-LIMIT_X+2,LIMIT_X-2),T.MathUtils.clamp(p.z+Math.cos(away+offset)*radius,-LIMIT_Z+2,LIMIT_Z-2));
  if(!q||!canLand(q.x,q.z))continue;
  const separation=Math.hypot(q.x-enemy.x,q.z-enemy.z),dx=q.x-p.x,dz=q.z-p.z,travel=Math.hypot(dx,dz);
  if(separation<BASTION_ESCAPE_RANGE||travel<4||travel>22)continue;
  let risk=0;
  for(const t of threats){
   const u=T.MathUtils.clamp(((t.x-p.x)*dx+(t.z-p.z)*dz)/(travel*travel),0,1);
   const route=Math.hypot(p.x+dx*u-t.x,p.z+dz*u-t.z),end=Math.hypot(q.x-t.x,q.z-t.z);
   risk+=Math.max(0,t.range+2-route)*.32+Math.max(0,t.range+3-end)*.65;
  }
  const value=-Math.abs(separation-13)*.7-travel*.13+(q.x-p.x)*.045-risk;
  if(value>score){best=q;score=value;}
 }
 return best;
}
const angleDelta=(a:number,b:number)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
export type SalvoContact=Vec&{hero:boolean;air:boolean};
export type BastionTarget={key:object;hero:boolean;position:()=>T.Vector3;alive:()=>boolean;air:()=>boolean;hit:(damage:number)=>void};

// Search candidate sectors, not the player's future movement. Prefer groups
// of ground units, but a close ground hero is a worthwhile isolated target.
export function chooseBastionSector(origin:Vec,heading:number,contacts:readonly SalvoContact[]){
 const near=contacts.filter(t=>Math.hypot(t.x-origin.x,t.z-origin.z)<=FULL_SALVO_RANGE);
 const angles=near.map(t=>Math.atan2(t.x-origin.x,t.z-origin.z));
 const candidates=[heading,...angles.flatMap(a=>[a,a-FULL_SALVO_HALF_ANGLE+.035,a+FULL_SALVO_HALF_ANGLE-.035])];
 let best:{heading:number;score:number;center:number}|null=null;
 for(const a of candidates){
  let score=0,center=0;
  for(const t of near)if(inSalvoSector(origin,a,t)){
   const d=Math.hypot(t.x-origin.x,t.z-origin.z);
   const weight=t.air?(t.hero?1.1:.65):t.hero?(d<=18?2.25:1.15):1;
   score+=weight;center+=weight*Math.cos(angleDelta(Math.atan2(t.x-origin.x,t.z-origin.z),a));
  }
  if(!best||score>best.score+1e-8||Math.abs(score-best.score)<1e-8&&(center>best.center+1e-8||Math.abs(center-best.center)<1e-8&&Math.abs(angleDelta(a,heading))<Math.abs(angleDelta(best.heading,heading))))best={heading:a,score,center};
 }
 return best&&best.score>=2?best:null;
}

// The same skill scheduler as the player's. A deliberate wind-up and final
// fixed heading give the player a readable dodge window; no auto-tracking
// once committed and no special in flight, on retreat or during transformation.
export class BastionAttackAI {
 readonly weapon:FullSalvoWeapon;
 casts=0;
 private canCast=false;
 private aimAge=0;
 private reconsider=0;
 constructor(readonly hero:Hero){
  this.weapon=new FullSalvoWeapon(()=>this.canCast&&hero.missileCooldown===0,kind=>{
   if(kind==='release'){hero.missileCooldown=hero.bastionSalvoInterval;this.casts++;}
  },()=>hero.bastionAimScale);
 }
 get phase(){return this.weapon.active?'fire':this.weapon.preparing?'aim':'idle';}
 reset(resetCasts=true){this.weapon.reset();this.canCast=false;this.aimAge=this.reconsider=0;if(resetCasts)this.casts=0;}
 plan(dt:number,p:Vec,heading:number,contacts:readonly SalvoContact[],allowed:boolean){
  this.canCast=allowed;
  if(this.weapon.active)return;
  this.reconsider=Math.max(0,this.reconsider-dt);
  if(!allowed||this.hero.missileCooldown>0){this.weapon.cancel();this.aimAge=0;return;}
  if(!this.weapon.preparing){
   if(this.reconsider>0)return;
   this.reconsider=.18;
   const choice=chooseBastionSector(p,heading,contacts);
   if(choice&&this.weapon.press()){this.weapon.aim(choice.heading);this.aimAge=0;}
   return;
  }
  this.aimAge+=dt;this.weapon.hold(dt);
  if(this.aimAge<BASTION_AI_AIM_SECONDS-BASTION_AI_LOCK_SECONDS&&this.reconsider===0){
   this.reconsider=.12;
   const choice=chooseBastionSector(p,this.weapon.heading,contacts);
   if(!choice){this.weapon.cancel();this.aimAge=0;this.reconsider=.4;return;}
   this.weapon.aim(choice.heading);
  }
  if(this.aimAge+1e-8>=BASTION_AI_AIM_SECONDS)this.weapon.release();
 }
}

// Low-detail authored rig and a world-space enemy warning, not another HUD.
export class BastionRivalCombat extends BastionAttackAI {
 readonly rig=createBastion(false);
 readonly cargo=new T.Group();
 readonly warning=new T.Group();
 readonly gatling=new GatlingCycle();
 readonly melee=new Melee(bastionMelee);
 private motion=new BastionMotion();
 private allocation=new SalvoAllocation<object>();
 private walk=0;private walkSpeed=0;private spin=0;private rotor=0;
 private targetMark: T.Vector3|null=null;
 constructor(hero:Hero,parent:T.Group){
  super(hero);
  this.rig.root.add(this.cargo);parent.add(this.rig.root,this.warning);
  const vertices:number[]=[],edges:number[]=[];
  const pt=(a:number)=>[Math.sin(a)*FULL_SALVO_RANGE,0,Math.cos(a)*FULL_SALVO_RANGE];
  for(let i=0;i<48;i++){
   const a=pt(-FULL_SALVO_HALF_ANGLE+2*FULL_SALVO_HALF_ANGLE*i/48),b=pt(-FULL_SALVO_HALF_ANGLE+2*FULL_SALVO_HALF_ANGLE*(i+1)/48);
   vertices.push(0,0,0,...a,...b);edges.push(...a,...b);
   if(i===0)edges.push(0,0,0,...a);if(i===47)edges.push(0,0,0,...b);
  }
  const geo=new T.BufferGeometry(),edge=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));edge.setAttribute('position',new T.Float32BufferAttribute(edges,3));
  this.warning.name='enemy-full-salvo-warning';
  this.warning.add(new T.Mesh(geo,new T.MeshBasicMaterial({color:0xff6940,opacity:.16,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false})),
   new T.LineSegments(edge,new T.LineBasicMaterial({color:0xff9260,opacity:.92,transparent:true,depthWrite:false,toneMapped:false})));
  this.warning.visible=false;
 }
 override reset(resetCasts=true){
  super.reset(resetCasts);this.gatling.reset();this.melee.reset();this.motion.reset();this.allocation.reset();this.walk=this.walkSpeed=this.spin=this.rotor=0;this.targetMark=null;this.warning.visible=false;
 }
 pose(form:number){
  const eased=form*form*(3-2*form);
  this.rig.root.position.y=-3.32*(1-eased);this.cargo.position.y=3.32*(1-eased);this.cargo.visible=form<.05;
  this.rig.update(form);
 }
 update(dt:number,p:T.Vector3,heading:number,form:number,ground:boolean,dx:number,dz:number,targets:readonly BastionTarget[],combat:Combat,match:Match,airFiring=false){
  const firing=this.weapon.active,aiming=this.weapon.preparing,held=firing||aiming;
  const exists=(t:BastionTarget)=>t.alive();
  const inSector=(t:BastionTarget,air:boolean)=>exists(t)&&(air||!t.air())&&inSalvoSector(p,this.weapon.heading,t.position());
  let target:BastionTarget|undefined,mark:T.Vector3|null=null,nearest=defaults.range;
  if(ground)for(const t of targets)if(exists(t)&&!t.air()){
   const q=t.position(),d=Math.hypot(q.x-p.x,q.z-p.z);if(d<nearest){nearest=d;target=t;mark=q;}
  }
  const hq=ground&&hqFireFactor(Math.hypot(p.x+HQ_X,p.z),defaults.range)>0&&match.blue>0;
  if(!target&&hq)mark=new T.Vector3(-HQ_X,2,0);
  const nearBash=target&&Math.hypot(mark!.x-p.x,mark!.z-p.z)<=bastionMelee.range?target:null;
  const meleeBusy=this.melee.update(dt,ground&&!held,p.x,p.z,nearBash?{
   key:nearBash.key,position:()=>nearBash.position(),alive:()=>nearBash.alive()&&!nearBash.air(),hit:d=>nearBash.hit(d)
  }:null,true,()=>{},undefined,point=>combat.fx.bastionMeleeHit(point.x,point.z));
  const pairs=this.gatling.update(dt,ground&&!held&&!!mark&&!nearBash&&!meleeBusy,this.hero.bastionSpinup);
  const events=this.weapon.advance(dt);
  if(events.waves[0]===0)this.allocation.reset();
  const speed=Math.hypot(dx,dz)/Math.max(.001,dt);
  this.walkSpeed=ground?this.walkSpeed+(speed-this.walkSpeed)*(1-Math.exp(-14*dt)):0;
  const stride=strideRatio(this.walkSpeed,BASTION_GROUND_SPEED);
  this.walk=ground?this.rig.advance(this.walk,Math.hypot(dx,dz),stride):0;
  const motion=this.motion.advance(dt,ground?this.gatling.raise:0,pairs,aiming?this.weapon.charge:0,firing?this.weapon.elapsed:null);
  const rotor=ground?(firing?1:aiming?this.weapon.charge:this.gatling.spin):airFiring?1:0;
  this.rotor+=(rotor-this.rotor)*(1-Math.exp(-18*dt));this.spin=(this.spin+dt*(firing?68:42)*this.rotor)%(Math.PI*2);
  const facing=held?this.weapon.heading:this.melee.active?this.melee.angle:mark?Math.atan2(mark.x-p.x,mark.z-p.z):heading;
  const aim=held?0:this.melee.active?T.MathUtils.clamp(angleDelta(this.melee.angle,heading),-1.15,1.15):mark?T.MathUtils.clamp(angleDelta(facing,heading),-1.15,1.15):null;
  const eased=form*form*(3-2*form);
  this.rig.root.position.y=-3.32*(1-eased);this.cargo.position.y=3.32*(1-eased);this.cargo.visible=form<.05;
  if(!ground||!motion.fire||meleeBusy)this.targetMark=null;else if(mark&&!held)this.targetMark=mark;
  const aimMove=speed>.08?{x:(dx*Math.cos(heading)-dz*Math.sin(heading))/Math.max(.001,Math.hypot(dx,dz)),z:(dx*Math.sin(heading)+dz*Math.cos(heading))/Math.max(.001,Math.hypot(dx,dz))}:undefined;
  this.rig.update(form,this.walk,stride,aim,{...motion,bash:this.melee.progress,aimMove,backstep:aimMove&&aimMove.z<-.1?1:0,
   spin:this.spin,recoil:firing?salvoRecoil(this.weapon.elapsed):this.gatling.recoil,
   target:held?null:this.targetMark,speed,now:motion.now,engine:this.hero.has('engine')});
  this.warning.visible=held;this.warning.position.y=.12-p.y;this.warning.rotation.y=angleDelta(this.weapon.heading,heading);
  for(let i=0;i<pairs;i++){
   if(!mark||target&&!exists(target)||!target&&match.blue<=0)break;
   for(const [j,m] of this.rig.muzzles.entries())combat.fireWeapon(m.getWorldPosition(new T.Vector3()),mark,true,'bastionGatling',j===0);
   if(target)target.hit(gatlingPairDamage(defaults.damage,target.hero,this.hero.bastionGatlingScale));
   else match.damage('blue',gatlingPairDamage(defaults.damage,false,this.hero.bastionGatlingScale)*.65,'hero');
  }
  // Exact live-player suppression formula and real, evenly allocated missile
  // impacts. No extra splash damage, free HQ damage or Vanguard lock salvo.
  for(let i=0;i<events.damageTicks;i++)for(const t of targets)if(inSector(t,false))t.hit(fullSalvoGroundDamage(defaults.damage,t.hero));
  for(const [i,a] of events.pairs.entries()){
   const range=FULL_SALVO_RANGE*(.51+.45*(.5+.5*Math.sin(a*13+i*1.73)));
   for(const [j,m] of this.rig.muzzles.entries()){
    const q=salvoPoint(p,this.weapon.heading,a+(j===0?-.025:.025),Math.min(FULL_SALVO_RANGE,range+j*1.5));
    combat.fireWeapon(m.getWorldPosition(new T.Vector3()),new T.Vector3(q.x,.32,q.z),true,'bastionSalvo',j===0);
   }
  }
  if(events.waves[0]===0)for(const foot of this.rig.feet)combat.fx.bastionBrace(foot.getWorldPosition(new T.Vector3()),heading);
  for(const wave of events.waves)for(const [j,ports] of this.rig.salvoPorts.entries()){
   const chosenKey=this.allocation.take(targets.filter(t=>inSector(t,true)).map(t=>t.key));
   const chosen=targets.find(t=>t.key===chosenKey),side=j===0?-1:1,lane=wave*2+j;
   const q=salvoPoint(p,this.weapon.heading,side*FULL_SALVO_HALF_ANGLE*(.14+.84*((wave%6)/5)),FULL_SALVO_RANGE*(.49+.46*((wave*5%12)/11)));
   const last=chosen?chosen.position():new T.Vector3(q.x,.4,q.z);
   combat.fx.microSalvo(ports[wave%ports.length].getWorldPosition(new T.Vector3()),this.weapon.heading,side,lane,{
    position:()=>{if(chosen&&exists(chosen))last.copy(chosen.position());return last;},
    alive:()=>!!chosen&&exists(chosen),hit:power=>{if(chosen&&exists(chosen))chosen.hit(fullSalvoMissileDamage(chosen.hero,power));}
   },fullSalvoMissileDamage(false),!!chosen&&chosen.air());
  }
 }
}
