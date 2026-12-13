import {describe,it,expect} from 'vitest';
import {projectHolo,FIELD_WINDOW,EMITTER,PROJECTOR_MOUNT,projectorBands,FORCE_LABELS,drillSample,flightDemoPoint,FLIGHT_MODEL_RADIUS,DRILL_SAFE,opticalBeam,opticalPose,opticalTilt,opticalInterval,NEUTRAL_TILT} from './hangar-projection-layout';
import {FIELD_X,FIELD_Z} from './map';
describe('P19 concept-registered optical field',()=>{
 it('keeps the full battlefield on the central field and above the console',()=>{
  for(const x of [-(FIELD_X-4),FIELD_X-4])for(const z of [-(FIELD_Z-4),FIELD_Z-4])for(const h of [-3,0,8]){
   const p=projectHolo(x,z,h);expect(p[0]).toBeGreaterThan(FIELD_WINDOW.left);expect(p[0]).toBeLessThan(FIELD_WINDOW.right);expect(p[1]).toBeGreaterThan(FIELD_WINDOW.top);expect(p[1]).toBeLessThan(FIELD_WINDOW.bottom);
  }
  expect(EMITTER.y).toBeGreaterThan(FIELD_WINDOW.bottom);
 });
 it('aligns both beam footprints to the stationary lens and expands the near edge',()=>{
  for(const mode of ['operation','simulator'] as const){const b=opticalBeam(mode);expect(b.origin).toEqual([EMITTER.x,EMITTER.lensY]);expect(b.left[0]).toBeLessThan(b.center[0]);expect(b.right[0]).toBeGreaterThan(b.center[0]);expect(b.center[1]).toBeLessThan(b.origin[1]-70);expect(Math.abs(b.center[0]-b.origin[0])).toBeLessThan(30);const near=projectHolo(20,30,0,mode)[0]-projectHolo(-20,30,0,mode)[0],far=projectHolo(20,-30,0,mode)[0]-projectHolo(-20,-30,0,mode)[0];expect(near).toBeGreaterThan(far);}
  expect(opticalPose.operation.scale).toBeGreaterThan(opticalPose.simulator.scale);
 });
 it('matches the large player-facing reference and connects every optical corner to the emitter',()=>{
  const left=projectHolo(-62,41),right=projectHolo(62,41),far=projectHolo(0,-41);
  expect(right[0]-left[0]).toBeGreaterThan(800);
  expect(right[0]-left[0]).toBeLessThan(870);
  expect(Math.abs(right[1]-left[1])).toBeLessThan(1);
  expect(left[1]-far[1]).toBeGreaterThan(250);
  expect(projectHolo(0,0)[1]).toBe(399);
  expect(EMITTER.lensY-left[1]).toBeGreaterThan(165);
  expect(EMITTER.lensY-left[1]).toBeLessThan(180);
  expect(EMITTER.lensY-PROJECTOR_MOUNT.lensOffset+PROJECTOR_MOUNT.height).toBeLessThanOrEqual(PROJECTOR_MOUNT.seatY+2);
  expect(PROJECTOR_MOUNT.seatY).toBeGreaterThan(PROJECTOR_MOUNT.tableTop);
  expect(PROJECTOR_MOUNT.seatY).toBeLessThan(PROJECTOR_MOUNT.tableFront);
  expect(EMITTER.y).toBe(PROJECTOR_MOUNT.seatY);
  expect(left[1]).toBeGreaterThan(520);expect(left[1]).toBeLessThan(550);
  const b=opticalBeam('operation');
  expect(b.corners).toEqual([projectHolo(-62,-41,-3),projectHolo(62,-41,-3),projectHolo(62,41,-3),projectHolo(-62,41,-3)]);
  expect(b.left).toEqual(b.corners[3]);expect(b.right).toEqual(b.corners[2]);expect(b.footprint).toEqual(b.corners);
  const vr=opticalBeam('simulator');expect(vr.footprint).toHaveLength(48);expect(vr.footprint[0]).toEqual(projectHolo(39,0,-3,'simulator'));
  expect(vr.footprint[12]).toEqual(projectHolo(39*Math.cos(Math.PI/2),39,-3,'simulator'));
  expect(EMITTER.lensY).toBeGreaterThan(FIELD_WINDOW.bottom);
 });
 it('fits a shallow horizontal fixture to the painted tabletop and keeps the lens registered',()=>{
  const m=PROJECTOR_MOUNT,b=projectorBands();
  expect(m.height/m.width).toBeLessThan(.30);
  expect(m.footprintBack).toBeGreaterThan(m.tableTop);
  expect(m.seatY).toBeLessThan(m.tableFront);
  expect(m.seatY-m.footprintBack).toBeLessThan(m.tableFront-m.tableTop);
  expect(m.seatY-m.height+m.lensOffset).toBe(EMITTER.lensY);
  expect(b[0].from).toBe(0);expect(b[0].top).toBe(0);expect(b[b.length-1].to).toBe(86);expect(b[b.length-1].bottom).toBe(48);
  for(let i=1;i<b.length;i++){expect(b[i].from).toBe(b[i-1].to);expect(b[i].top).toBe(b[i-1].bottom);}
  expect((b[3].bottom-b[3].top)/(b[3].to-b[3].from)).toBeLessThan((b[0].bottom-b[0].top)/(b[0].to-b[0].from));
 });
 it('keeps the force legends lower and symmetrically inset without touching the map',()=>{
  expect(FORCE_LABELS.y).toBeGreaterThanOrEqual(250);
  expect(FORCE_LABELS.y).toBeLessThan(projectHolo(0,-41)[1]-20);
  expect(FORCE_LABELS.blueX-501).toBeGreaterThanOrEqual(40);
  expect(1191-FORCE_LABELS.rivalX).toBeGreaterThanOrEqual(40);
  expect((FORCE_LABELS.blueX+FORCE_LABELS.rivalX)/2).toBe(EMITTER.x);
 });
 it('fits the entire moving aircraft below the phase strip',()=>{
  for(let i=0;i<=100;i++){const [x,y]=flightDemoPoint(i/100),r=FLIGHT_MODEL_RADIUS;expect(x-r).toBeGreaterThan(DRILL_SAFE.left);expect(x+r).toBeLessThan(DRILL_SAFE.right);expect(y-r).toBeGreaterThan(DRILL_SAFE.top);expect(y+r).toBeLessThan(DRILL_SAFE.bottom);}
 });
 it('cycles the three genuine free-practice previews, without claiming game progression',()=>{
  expect(drillSample(1).kind).toBe('flight');expect(drillSample(7).kind).toBe('lock');expect(drillSample(13).kind).toBe('airlift');expect(drillSample(19)).toEqual(drillSample(1));
  expect(drillSample(6).fade).toBe(0);expect(drillSample(3).fade).toBe(1);
 });
});

describe('P29 independent optical observer pose',()=>{
 it('preserves the neutral composition and keeps every moving footprint attached to the fixed lens',()=>{
  expect(opticalTilt(0,0)).toEqual(NEUTRAL_TILT);
  for(const x of [-5,0,5])for(const y of [-3,0,3]){
   const tilt=opticalTilt(x,y);
   for(const mode of ['operation','simulator'] as const){
    const beam=opticalBeam(mode,tilt);
    expect(beam.origin).toEqual([EMITTER.x,EMITTER.lensY]);
    expect(beam.center).toEqual(projectHolo(0,0,-3,mode,tilt));
    for(const [a,b] of beam.footprint){expect(a).toBeGreaterThan(FIELD_WINDOW.left);expect(a).toBeLessThan(FIELD_WINDOW.right);expect(b).toBeGreaterThan(FIELD_WINDOW.top);expect(b).toBeLessThan(FIELD_WINDOW.bottom);}
   }
   for(const a of [-62,62])for(const b of [-41,41])for(const h of [-3,0,8]){
    const p=projectHolo(a,b,h,'operation',tilt);
    expect(p[0]).toBeGreaterThan(FIELD_WINDOW.left);expect(p[0]).toBeLessThan(FIELD_WINDOW.right);expect(p[1]).toBeGreaterThan(FIELD_WINDOW.top);expect(p[1]).toBeLessThan(FIELD_WINDOW.bottom);
   }
  }
 });
 it('changes actual viewing geometry, not just the image position',()=>{
  const t=opticalTilt(5,3),a=projectHolo(-62,41,0,'operation',t),b=projectHolo(62,41,0,'operation',t);
  expect(Math.abs(a[1]-b[1])).toBeGreaterThan(10);
  expect(projectHolo(0,0,0,'operation',t)).toEqual(projectHolo(0,0));
  expect(flightDemoPoint(.5,t)).not.toEqual(flightDemoPoint(.5));
  expect(opticalTilt(999,999)).toEqual(opticalTilt(5,3));
 });
});

describe('P30 smooth optical motion without larger excursions',()=>{
 it('resolves sub-degree steps and preserves the approved endpoints',()=>{
  const degrees=(v:number)=>v*180/Math.PI;
  expect(degrees(opticalTilt(5,3).yaw)).toBeCloseTo(4,8);
  expect(degrees(opticalTilt(5,3).pitch)).toBeCloseTo(-2.5,8);
  const poses=Array.from({length:81},(_,i)=>opticalTilt(i/16,0));
  expect(new Set(poses.map(p=>p.yaw)).size).toBeGreaterThan(70);
  for(let i=1;i<poses.length;i++)expect(degrees(poses[i].yaw-poses[i-1].yaw)).toBeLessThan(.051);
  expect(opticalInterval(poses[1],poses[0])).toBeCloseTo(1000/30);
  expect(opticalInterval(poses[1],poses[1])).toBeCloseTo(1000/15);
 });
});
