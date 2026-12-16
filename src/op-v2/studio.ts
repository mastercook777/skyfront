import * as T from 'three';
import type {Rig} from '../astra/armor';
import {signal,volley,ignite,ignition} from './inserts';
import {miniatures} from './miniatures';
import {bay,deploy,swing} from './deployment';
import {Sweep} from './sweep';
import {valley} from './valley';
import {MeshCast} from './cast-mesh';
import {ease,clamp,RAID_ASCENT_START} from '../sortie-timeline';
import {RAID_HIT,raidPose,raidCamera} from '../sortie-raid';
const mix=T.MathUtils.lerp;
export class Studio{
 readonly visorFocus:boolean=false;
 readonly field?:{create:()=>Rig;pose:(rig:Rig,t:number,form:number)=>void};
 readonly castId:string='v2-stage';
 cast(a:HTMLCanvasElement,b:HTMLCanvasElement):Pick<MeshCast,'prepare'|'draw'|'dispose'>[]{return [new MeshCast(a,false),new MeshCast(b,true)]}
 action(age:number){return swing(RAID_HIT+age)}
 readonly deploy=deploy;
 readonly bay=bay;
 readonly miniatures=miniatures;
 private probe=new T.Vector3();
 plant(r:Rig,t:number){
  const weight=ease((t-23.79)/.12)*(1-ease((t-RAID_ASCENT_START)/.12));
  if(weight<=0)return;
  // The stance solver runs before the extra lunge. Re-seat the lower sole
  // after those joint rotations, leaving the trailing leg free to lift.
  let low=Infinity;
  for(const foot of r.feet){
   foot.updateWorldMatrix(true,false);
   for(const z of [-.334,.698]){
    low=Math.min(low,this.probe.set(0,-.22,z).applyMatrix4(foot.matrixWorld).y);
   }
  }
  r.pelvis.position.y+=weight*(.04-low)/r.root.getWorldScale(this.probe).y;
 }
 private q=new T.Quaternion();
 private inv=new T.Quaternion();
 wrist(r:Rig){
  // Preserve authored blade direction after adding the body weight transfer.
  const hand=r.hands[1];
  hand.getWorldQuaternion(this.q);
  return ()=>hand.quaternion.copy(hand.parent!.getWorldQuaternion(this.inv).invert().multiply(this.q));
 }
 track(id:Parameters<typeof raidCamera>[0],p:number,t:number){
  const a=raidCamera(id,p),h=raidPose(id,p);
  const u=ease((t-20.4)/2.45)*(1-ease((t-RAID_ASCENT_START)/1.16));
  const turn=ease((t-22.76)/1.33),lift=ease((t-RAID_ASCENT_START)/.86);
  const fall=ease((t-23.38)/.74)*(1-ease((t-24.78)/.74));
  const hit=t-RAID_HIT,run=ease((hit+.67)/1.05);
  const drop=ease((t-20.65)/1.57)*(1-turn);
  const radius=29.5-10*drop-5*turn-11.8*fall+5*lift;
  const orbit=.54+.52*turn+(.36+.43*run)*fall-.68*lift;
  const sweep=Math.sin(Math.PI*clamp((hit+.18)/.48));
  return {x:mix(a.x,h.x-radius*Math.cos(orbit),u),
   y:mix(a.y,h.y+16-10*drop-7*turn-5.1*fall+5*lift,u),
   z:mix(a.z,h.z-radius*Math.sin(orbit),u),tx:mix(a.tx,h.x+1.95-3.35*drop,u),
   ty:mix(a.ty,h.y-1.5-.67*drop+3*turn+1.09*fall,u),tz:mix(a.tz,h.z,u),
   fov:mix(a.fov,42-2*fall+4*sweep,u),fog:mix(a.fog,.019,u)};
 }
 private sweep?:Sweep;
 dress(ground:T.Scene,sky:HTMLImageElement,pose:(t:number)=>T.Object3D){
  valley(ground,sky,!!this.field);
  this.sweep=new Sweep(ground);this.sweep.bake(pose);
 }
 readonly signal=signal;
 readonly volley=volley;
 animate(t:number,rig:Rig){
  this.sweep?.animate(t);
  const len=t<23.79?1:ignite(t);
  rig.beam.scale.y=Math.max(.001,len);
  rig.beam.position.y=-.32*(1-len);
  if(t>=23.79&&t<ignition)rig.beam.visible=false;
 }
}
