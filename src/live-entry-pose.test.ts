import {EntryFrameClock,battleRenderRatio} from './live-entry-clock';
import {describe,it,expect} from 'vitest';import * as T from 'three';import {start,defaults} from './sim';import {BATTLE_END,BATTLE_GO} from './battle-sortie-timeline';import {LIVE_REVEAL,LIVE_END,valleyEntry,liveEntryPose,gameplayView,entryCloudOpacity,entrySkyOpacity,entryFlightPose,SCENERY_X,SCENERY_Z} from './live-entry-pose';import {FIELD_X,FIELD_Z,cityFlightHeight} from './map';import {boundaryDistance,boundaryOpacity} from './battle-boundary';import {LIMIT_X,LIMIT_Z} from './map';import {peripheralHeight} from './render-style';import {terrainColor,peripheralColor,peripheralStamps,peripheralTexture} from './terrain-art';
describe('L2 live sortie',()=>{
 it('retains native endpoint and gives actual ground descent more screen time',()=>{expect(LIVE_END-BATTLE_END).toBeCloseTo(1.55);for(const aspect of [1.33,16/9,844/390,2.8])for(const perspective of [true,false]){const s=start(),half=Math.min(25,(FIELD_X-2)/aspect),alt=cityFlightHeight(s.x,s.z,defaults.altitude),p=liveEntryPose(LIVE_END,s,alt,half,aspect,perspective);expect(p.x).toBe(s.x);expect(p.z).toBe(s.z);expect(p.y).toBe(alt);expect(p.heading).toBe(s.heading);expect(p.pitch).toBe(0);expect(p.speed).toBe(0);expect(p.camera).toEqual({...gameplayView(s.x,s.z,half,aspect,perspective),ty:0});expect(p.fov).toBe(22);expect(p.half).toBe(half);expect(p.cloud).toBe(0);expect(p.hud).toBe(1);}});
 it('keeps camera footprint covered, hero framed, and visible travel after cloud',()=>{for(const aspect of [1.33,16/9,844/390,2.8])for(const perspective of [true,false]){const s=start(),half=Math.min(25,(FIELD_X-2)/aspect);let prev=Infinity;for(let i=0;i<=50;i++){const p=liveEntryPose(LIVE_REVEAL+(LIVE_END-LIVE_REVEAL)*i/50,s,5,half,aspect,perspective);expect(p.y).toBeLessThanOrEqual(prev+1e-8);prev=p.y;const c=perspective?new T.PerspectiveCamera(p.fov,aspect,.1,360):new T.OrthographicCamera(-p.half*aspect,p.half*aspect,p.half,-p.half,.1,360);c.position.set(p.camera.x,p.camera.y,p.camera.z);c.lookAt(p.camera.cx,p.camera.ty,p.camera.cz);c.updateMatrixWorld();for(const x of [-1,1])for(const y of [-1,1]){const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(x,y),c);const hit=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());expect(hit).not.toBeNull();expect(Math.abs(hit!.x)).toBeLessThan(SCENERY_X);expect(Math.abs(hit!.z)).toBeLessThan(SCENERY_Z);if(i===50){expect(Math.abs(hit!.x)).toBeLessThan(130);expect(Math.abs(hit!.z)).toBeLessThan(110);}}if(perspective&&i>13){const q=new T.Vector3(p.x,p.y,p.z).project(c);expect(Math.abs(q.x)).toBeLessThan(1);expect(Math.abs(q.y)).toBeLessThan(1);}}}expect(entryCloudOpacity(LIVE_REVEAL)).toBe(1);expect(entryCloudOpacity(LIVE_REVEAL-.54)).toBeCloseTo(0);expect(entryCloudOpacity(LIVE_REVEAL+1.05)).toBeCloseTo(0);const clear=liveEntryPose(LIVE_REVEAL+1.05,start(),5,25,16/9,true);expect(clear.y).toBeGreaterThan(20);expect(clear.x).toBeLessThan(start().x-30);});
 it('matches terrain color at boundary and covers HQ rear with deterministic groves',()=>{for(const side of [-1,1])for(const z of [-36,-20,0,19,36])expect(peripheralColor(side*FIELD_X,z)).toEqual(terrainColor(side*FIELD_X,z));const trees=peripheralStamps();expect(trees.length).toBeGreaterThan(80);expect(trees.filter(p=>p.x<-FIELD_X&&Math.abs(p.z)<45).length).toBeGreaterThan(10);expect(trees.every(p=>Math.abs(p.x)>FIELD_X||Math.abs(p.z)>FIELD_Z)).toBe(true);expect(peripheralTexture(32,24).image.data.byteLength).toBe(32*24*4);});
});

describe('L3 polish',()=>{
 it('banks and follows a lateral arc, then settles exactly at spawn',()=>{const s=start(),d=LIVE_END-LIVE_REVEAL,q=(p:number)=>entryFlightPose(LIVE_REVEAL+p*d,s,5);expect(q(.15).z).toBeLessThan(0);expect(q(.50).z).toBeGreaterThan(0);expect(Math.abs(q(.30).bank)).toBeLessThanOrEqual(.115);expect(Math.abs(q(.30).bank)).toBeGreaterThan(.001);expect(q(.85).pitch).toBeLessThan(q(.30).pitch);expect(q(1).heading).toBe(s.heading);expect(q(1).bank).toBe(0);});
 it('uses the movement limits, with subtle distance feedback',()=>{expect(boundaryDistance(-LIMIT_X,0)[0]).toBe(0);expect(boundaryDistance(LIMIT_X,0)[1]).toBe(0);expect(boundaryDistance(0,-LIMIT_Z)[2]).toBe(0);expect(boundaryDistance(0,LIMIT_Z)[3]).toBe(0);expect(boundaryOpacity(0)).toBeGreaterThan(boundaryOpacity(5));expect(boundaryOpacity(11)).toBeCloseTo(.18);});
 it('keeps a flat shared normal apron around the texture join',()=>{for(const z of [-30,0,30]){expect(peripheralHeight(FIELD_X,z,FIELD_X,FIELD_Z)).toBe(0);expect(peripheralHeight(FIELD_X+4,z,FIELD_X,FIELD_Z)).toBe(0);expect(peripheralHeight(FIELD_X+25,z,FIELD_X,FIELD_Z)).toBeGreaterThan(0);}});
});

describe('L4 frame-safe handoff',()=>{
 it('preserves the audio-led opening, requires two opaque handoff frames and never jumps straight to landing after a stall',()=>{
  const c=new EntryFrameClock();expect(c.advance(2,.016)).toBe(2);expect(c.advance(LIVE_REVEAL-.2,.016)).toBeCloseTo(LIVE_REVEAL-.2);
  const sky=c.advance(LIVE_END,.8);expect(sky).toBeLessThan(LIVE_REVEAL);expect(entryCloudOpacity(sky)).toBeGreaterThan(.999);
  expect(c.advance(LIVE_END,.8)).toBe(LIVE_REVEAL);expect(c.advance(LIVE_END,.8)).toBeCloseTo(LIVE_REVEAL+.25);
  let t=0;for(let i=0;i<100;i++)t=c.advance(LIVE_END,.1);expect(t).toBe(LIVE_END);c.reset();expect(c.advance(0,.016)).toBe(0);
 });
 it('keeps stable mobile render resolution without a handoff allocation',()=>{expect(battleRenderRatio(3,true)).toBe(1.25);expect(battleRenderRatio(2,false)).toBe(1.5);expect(battleRenderRatio(1,true)).toBe(1);});
});

describe('L5 optical handoff',()=>{it('keeps sky visible at the first real world frame and fades monotonically without a solid color cut',()=>{expect(entrySkyOpacity(LIVE_REVEAL-.00001)).toBe(1);expect(entrySkyOpacity(LIVE_REVEAL)).toBe(1);expect(entrySkyOpacity(LIVE_REVEAL+.275)).toBeCloseTo(.5);expect(entrySkyOpacity(LIVE_REVEAL+.55)).toBeCloseTo(0);let previous=1;for(let i=0;i<=55;i++){const a=entrySkyOpacity(LIVE_REVEAL+i*.01);expect(a).toBeLessThanOrEqual(previous);previous=a;}});});

describe('L8 powered dive attitude',()=>{it('bounds nose-down angle and roll throughout the real entry, then levels without a yaw wrap',()=>{const s=start(),duration=LIVE_END-LIVE_REVEAL;let last=entryFlightPose(LIVE_REVEAL,s,5);for(let i=1;i<=200;i++){const q=entryFlightPose(LIVE_REVEAL+duration*i/200,s,5);expect(Number.isFinite(q.pitch+q.bank+q.heading)).toBe(true);expect(q.pitch).toBeLessThanOrEqual(.40);expect(q.pitch).toBeGreaterThanOrEqual(-.036);expect(Math.abs(q.bank)).toBeLessThanOrEqual(.115);expect(Math.abs(q.heading-last.heading)).toBeLessThan(.1);last=q;}expect(last.pitch).toBe(0);expect(last.bank).toBe(0);});});

describe('R12 catapult frame protection',()=>{
 it('keeps one real green confirmation/impact frame even when raw audio jumps over the 180ms window',()=>{const c=new EntryFrameClock(),anchor=BATTLE_GO+.075;expect(c.advance(BATTLE_GO-.1,.016,anchor)).toBe(BATTLE_GO-.1);expect(c.advance(BATTLE_GO+.5,.6,anchor)).toBe(anchor);expect(c.advance(BATTLE_GO+.6,.1,anchor)).toBe(BATTLE_GO+.6);});
 it('does not replay the anchor after catchup, protects even a jump to reveal, and resets on rematch',()=>{const c=new EntryFrameClock(),anchor=BATTLE_GO+.075;expect(c.advance(LIVE_REVEAL+.2,.8,anchor)).toBe(anchor);expect(c.advance(LIVE_REVEAL+.3,.1,anchor)).toBeLessThan(LIVE_REVEAL);expect(c.advance(LIVE_REVEAL+.4,.1,anchor)).toBe(LIVE_REVEAL);c.reset();expect(c.advance(anchor+.2,.2,anchor)).toBe(anchor);});
});

import {LiveEntryWake} from './entry-scenery';
it('registers both VF-02 wakes with the pitched nacelles and retires them at control',()=>{
 const scene=new T.Scene(),wake=new LiveEntryWake(scene),camera=new T.PerspectiveCamera();
 camera.position.set(30,40,-10);
 const sample=(t:number)=>entryFlightPose(t,start(),5),time=LIVE_REVEAL+.9;
 wake.update(time,camera,sample,LIVE_REVEAL,LIVE_END,true);
 const pose=sample(time);
 expect(scene.children).toHaveLength(2);
 scene.children.forEach((strip,i)=>{
  const attr=(strip as T.Mesh).geometry.getAttribute('position');
  const mid=new T.Vector3().fromBufferAttribute(attr,0).lerp(new T.Vector3().fromBufferAttribute(attr,1),.5);
  const offset=new T.Vector3(i===0?-1.103:1.103,.742,-3.044);
  offset.applyEuler(new T.Euler(pose.pitch,pose.heading,pose.bank,'YXZ')).add(new T.Vector3(pose.x,pose.y,pose.z));
  expect(mid.distanceTo(offset)).toBeLessThan(.0001);
 });
 wake.update(LIVE_END,camera,sample,LIVE_REVEAL,LIVE_END,true);
 expect(scene.children.every(m=>!m.visible)).toBe(true);
});

it('keeps Vanguard inside the Red Span shot all the way to the exact playable camera',()=>{
 for(const aspect of [4/3,16/9,844/390,2.8]){
  const spawn={...start(),x:(-437-346)/6,z:0},half=Math.min(27,64/aspect);
  const view={x:Math.max(spawn.x,-210+half*aspect),y:1.4,z:0};
  const camera=new T.PerspectiveCamera(22,aspect,40,360);
  for(let i=0;i<=90;i++){
   const f=valleyEntry(LIVE_REVEAL+(LIVE_END-LIVE_REVEAL)*i/90,spawn,6.4,half,view);
   const c=f.camera;
   camera.fov=f.fov;camera.updateProjectionMatrix();camera.position.set(c.x,c.y,c.z);
   camera.lookAt(c.cx,c.ty,c.cz);camera.updateMatrixWorld();
   const screen=new T.Vector3(f.x,f.y,f.z).project(camera);
   expect(Math.abs(screen.x)).toBeLessThan(.55);
   expect(Math.abs(screen.y)).toBeLessThan(.59);
   expect(Math.abs(screen.z)).toBeLessThan(1);
  }
  const last=valleyEntry(LIVE_END,spawn,6.4,half,view),c=last.camera;
  expect(last.fov).toBe(22);expect(last.x).toBe(spawn.x);
  expect(c.cx).toBe(view.x);expect(c.ty).toBe(view.y);expect(c.cz).toBe(view.z);
  expect(c.y).toBeCloseTo(view.y+half*Math.sin(50*Math.PI/180)/Math.tan(11*Math.PI/180),8);
  expect(c.z).toBeCloseTo(view.z+half*Math.cos(50*Math.PI/180)/Math.tan(11*Math.PI/180),8);
 }
});
