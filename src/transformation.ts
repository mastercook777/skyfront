import * as T from 'three';
import type {FlightRig} from './vehicle';
import type {createMech} from './mech';
import {noseFold} from './transform-timing';
type Mech=ReturnType<typeof createMech>;
type Link={original:T.Object3D;copy:T.Object3D};
type Shell={root:T.Object3D;links:Link[];anchor:T.Vector3};
type Frame={p:T.Vector3;q:T.Quaternion;s:T.Vector3};
const frame=():Frame=>({p:new T.Vector3(),q:new T.Quaternion(),s:new T.Vector3()});
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const qx=(a:number)=>new T.Quaternion().setFromAxisAngle(v(1,0,0),a);
const foldAxisX=v(1,0,0),foldAxisZ=v(0,0,1);
// Nose travels over the shoulder line, then rolls its canopy outward as it
// settles nose-down. At the two endpoints this is exactly the authored pose.
const foldedNoseRotation=qx(-Math.PI*1.5).multiply(new T.Quaternion().setFromAxisAngle(foldAxisZ,Math.PI));
const smooth=(f:number,a:number,b:number)=>T.MathUtils.smoothstep(f,a,b);
// A rigid visual-only copy, sharing all geometry/materials. Do not clone dynamic
// blade trails, plumes, cargo, or other independently mapped assemblies.
function shell(node:T.Object3D,anchor:T.Vector3,exclude:Set<T.Object3D>):Shell{
 const links:Link[]=[];
 function copy(src:T.Object3D,root=false):T.Object3D{
  const dst=src.clone(false);
  if(!root)links.push({original:src,copy:dst});
  for(const child of src.children)if(!exclude.has(child))dst.add(copy(child));
  return dst;
 }
 return {root:copy(node,true),links,anchor};
}
function sync(s:Shell){for(const l of s.links){l.copy.position.copy(l.original.position);l.copy.quaternion.copy(l.original.quaternion);l.copy.scale.copy(l.original.scale);l.copy.visible=l.original.visible;}}
type Part={name:string;a:T.Object3D;b:T.Object3D;left?:Shell;right?:Shell;from:Frame;to:Frame;align:T.Quaternion;invAlign:T.Quaternion;start:number;end:number;swap:number;mode:'pair'|'shared'|'retract'|'emerge';aAnchor:T.Vector3;bAnchor:T.Vector3;sourceFit:T.Vector3;targetFit:T.Vector3};
export class TransformationRig{
 readonly root=new T.Group();
 readonly parts:Part[]=[];
 readonly stowedNose:T.Object3D;
 private readonly noseBase=new T.Quaternion();
 private readonly nosePitch=new T.Quaternion();
 private readonly noseRoll=new T.Quaternion();
 private readonly noseFoldInverse=foldedNoseRotation.clone().invert();
 private readonly flightChildren:T.Object3D[];
 private readonly inv=new T.Matrix4();
 private readonly matrix=new T.Matrix4();
 private readonly center=new T.Vector3();
 private readonly rotation=new T.Quaternion();
 private readonly scale=new T.Vector3();
 private readonly offset=new T.Vector3();
 constructor(private readonly plane:T.Group,private readonly mech:Mech,parent:T.Object3D){
  this.root.name='vanguard-transform-bridge';this.root.visible=false;parent.add(this.root);
  const r=plane.userData.flightRig as FlightRig;
  this.flightChildren=plane.children.slice();
  // Same original geometry and materials, not a decorative substitute. The
  // body-local packing is compact enough to fit between the auxiliary ports.
  this.stowedNose=r.nose.clone(true);this.stowedNose.name='stowed-nose-cockpit';
  this.stowedNose.position.set(0,1.17,-.85);this.stowedNose.quaternion.copy(foldedNoseRotation);this.stowedNose.scale.set(.46,.48,.46);mech.body.add(this.stowedNose);
  const omit=new Set<T.Object3D>([...r.plumes,...mech.runJets,...mech.legJets,...mech.missileRacks,...mech.mainEngines,this.stowedNose]);
  const add=(name:string,a:T.Object3D,b:T.Object3D,mode:Part['mode'],start:number,end:number,swap:number,align=new T.Quaternion(),aAnchor=v(),bAnchor=v(),sourceFit=v(1,1,1),targetFit=v(1,1,1),leftOmit=omit,rightOmit=omit)=>{
   const p:Part={name,a,b,mode,start,end,swap,align,invAlign:align.clone().invert(),aAnchor,bAnchor,sourceFit,targetFit,from:frame(),to:frame()};
   if(mode!=='emerge'){p.left=shell(a,aAnchor,leftOmit);p.left.root.name=name+'-flight';this.root.add(p.left.root);}
   if(mode==='pair'||mode==='emerge'){p.right=shell(b,bAnchor,rightOmit);p.right.root.name=name+'-mech';this.root.add(p.right.root);}
   this.parts.push(p);
  };
  // The central hull rotates into a torso. Pelvis and head deploy from its core,
  // not from a tiny complete humanoid. The nose stays visible on its own
  // shared path and becomes the central backpack; tail panels tuck away.
  const torsoOmit=new Set([...omit,mech.head,...mech.arms,...mech.wings]);
  const pelvisOmit=new Set([...omit,mech.body,...mech.legs]);
  add('torso',r.fuselage,mech.body,'pair',.06,.84,.47,qx(Math.PI/2),v(0,0,-.6),v(0,.8,0),v(.68,.9,.48),v(.95,.68,1.1),omit,torsoOmit);
  add('nose-cockpit',r.nose,this.stowedNose,'shared',noseFold.start,noseFold.end,noseFold.mid,new T.Quaternion(),v(0,0,-.40),v(0,0,-.40));
  add('pelvis',r.fuselage,mech.pelvis,'emerge',.22,.82,.38,new T.Quaternion(),v(0,-.1,-.55),v(),v(1,1,1),v(.75,.55,.75),omit,pelvisOmit);
  add('head',r.nose,mech.head,'emerge',.50,.91,.69,new T.Quaternion(),v(0,.25,-.22),v(0,.15,0),v(1,1,1),v(.55,.55,.55));
  for(let i=0;i<2;i++){
   const s=i===0?-1:1;
   const wingAlign=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(v(0,-s,0),v(0,0,-1),v(s,0,0)));
   add('wing-'+i,r.wings[i],mech.wings[i],'pair',.05,.90,.73,wingAlign,v(s*.48,0,-.50),v(s*.20,-.36,0),v(.72,.82,.57),v(.9,.83,.75));
   // Exact shared magazine/nozzle geometry: no crossfade or geometry swap.
   add('magazine-'+i,r.missileRacks[i],mech.missileRacks[i],'shared',.12,.90,.5);
   const flightNozzle=r.pods[i].getObjectByName('main-engine-nozzle')!;
   const podOmit=new Set([...omit,flightNozzle]);
   add('engine-'+i,flightNozzle,mech.mainEngines[i],'shared',.08,.86,.5,new T.Quaternion(),v(),v(),v(1,1,1),v(1,1,1),podOmit);
   add('leg-'+i,r.pods[i],mech.legs[i],'pair',.08,.86,.39,qx(-Math.PI/2),v(0,0,-.65),v(0,-1.30,0),v(.74,.8,.75),v(.76,.83,.8),podOmit,omit);
   add('arm-'+i,r.foldedArms[i],mech.arms[i],'pair',.22,.86,.55,qx(-Math.PI/2),v(0,0,-.5),v(0,-.65,0),v(.9,.85,.9),v(.68,.65,.68));
   add('tail-fin-'+i,r.fins[i],mech.knees[i],'retract',.12,.64,.59,qx(-Math.PI/2),v(),v(s*.15,-.55,-.18),v(.6,.6,.6));
   add('tailplane-'+i,r.tailplanes[i],mech.knees[i],'retract',.12,.62,.58,qx(-Math.PI/2),v(),v(s*.16,-.72,-.20),v(.55,.55,.55));
  }
  // Hardpoints fold into the waist; the already authored held weapons extend
  // from the same central area. No changes to real grips or combat events.
  const hardpoints=plane.children.filter(o=>o.name.endsWith('-hardpoint'));
  for(let i=0;i<hardpoints.length;i++)add('hardpoint-'+i,hardpoints[i],mech.pelvis,'retract',.25,.68,.63,new T.Quaternion(),v(),v(i===0?-.25:.25,0,.1));
  add('rifle',r.fuselage,mech.gun,'emerge',.46,.98,.68,new T.Quaternion(),v(.44,-.25,-.15),v(0,-.5,0),v(1,1,1),v(.6,.6,.6));
  add('saber',r.fuselage,mech.blade,'emerge',.53,.98,.73,new T.Quaternion(),v(-.44,-.25,-.15),v(),v(1,1,1),v(.5,.5,.5));
 }
 private read(node:T.Object3D,anchor:T.Vector3,f:Frame){this.matrix.multiplyMatrices(this.inv,node.matrixWorld);this.matrix.decompose(f.p,f.q,f.s);f.p.copy(anchor).applyMatrix4(this.matrix);}
 private place(s:Shell,center:T.Vector3,q:T.Quaternion,scale:T.Vector3,factor:number){s.root.quaternion.copy(q);s.root.scale.copy(scale).multiplyScalar(factor);this.offset.copy(s.anchor).multiply(s.root.scale).applyQuaternion(q);s.root.position.copy(center).sub(this.offset);}
 update(form:number,alive=true){
  const f=T.MathUtils.clamp(form,0,1),active=alive&&f>.015&&f<.985;
  this.root.visible=active;this.plane.visible=alive&&(f<=.015||active&&f<.58);this.mech.root.visible=alive&&f>=.985;
  // Keep cargo children under their existing aircraft parent. Only hide the
  // authored airframe while the bridge draws its pieces.
  for(const c of this.flightChildren)c.visible=!active;
  if(!active)return;
  this.plane.updateWorldMatrix(true,true);this.mech.root.updateWorldMatrix(true,true);this.root.updateWorldMatrix(true,false);this.inv.copy(this.root.matrixWorld).invert();
  for(const p of this.parts){
   this.read(p.a,p.aAnchor,p.from);this.read(p.b,p.bAnchor,p.to);
   const t=smooth(f,p.start,p.end);
   this.center.copy(p.from.p).lerp(p.to.p,t);
   // A small outward clearance arc keeps moving modules from converging on
   // the centerline during the main opening phase.
   const arc=Math.sin(Math.PI*t);
   if(/^(wing|magazine|arm|leg)-/.test(p.name)){this.offset.set(p.name.endsWith('-0')?-.13:.13,.10,0).applyQuaternion(p.from.q);this.center.addScaledVector(this.offset,arc);}
   if(p.left){
    const s=p.left;sync(s);
    if(p.mode==='shared'){
     s.root.visible=true;
     if(p.name==='nose-cockpit'){
      // Backward fold is deliberate rather than the shortest quaternion path.
      // Lift and travel rearward around the torso before seating on the pack.
      this.noseBase.copy(p.to.q).multiply(this.noseFoldInverse);
      this.rotation.copy(p.from.q).slerp(this.noseBase,t);
      this.offset.set(0,.48,-.62).applyQuaternion(this.noseBase);this.center.addScaledVector(this.offset,arc);
      this.nosePitch.setFromAxisAngle(foldAxisX,-Math.PI*1.5*t);
      this.noseRoll.setFromAxisAngle(foldAxisZ,Math.PI*smooth(t,.32,1));
      this.rotation.multiply(this.nosePitch).multiply(this.noseRoll);
     }else this.rotation.copy(p.from.q).slerp(p.to.q,t);
     this.scale.copy(p.from.s).lerp(p.to.s,t);this.place(s,this.center,this.rotation,this.scale,1);
    }else{
     const retire=p.mode==='retract'?smooth(f,p.swap-.16,p.end):smooth(f,p.swap-.10,p.swap+.025);
     s.root.visible=p.mode==='retract'?retire<.999:f<p.swap+.025;
     this.rotation.copy(p.to.q).multiply(p.align);this.rotation.slerp(p.from.q,1-t);
     this.scale.copy(p.to.s).multiply(p.sourceFit).lerp(p.from.s,1-t);
     this.place(s,this.center,this.rotation,this.scale,1-retire*(p.mode==='retract'?.999:.42));
    }
   }
   if(p.right){
    const s=p.right;sync(s);
    const deploy=p.mode==='emerge'?smooth(f,p.swap-.12,p.end):smooth(f,p.swap-.025,p.swap+.11);
    s.root.visible=p.mode==='emerge'?deploy>.001:f>=p.swap-.025;
    this.rotation.copy(p.from.q).multiply(p.invAlign).slerp(p.to.q,t);
    this.scale.copy(p.from.s).multiply(p.targetFit).lerp(p.to.s,t);
    this.place(s,this.center,this.rotation,this.scale,p.mode==='emerge'?Math.max(.001,deploy):.58+.42*deploy);
   }
  }
 }
}
