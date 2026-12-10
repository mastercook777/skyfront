import {describe,it,expect} from 'vitest';
import {stancePose,armPose,recoilPose,slashPose,saberGuardPose,riflePose,rifleCarryPose,rifleBlend,blendAngle,createArmedMotion,updateArmedMotion} from './stance';
import {footTarget} from './gait';
describe('hero ready posture',()=>{
 it('opens both arms outward and spreads legs at rest without symmetric parade stance',()=>{const p=stancePose(0,0,0);const l=armPose(0,0,0,-1),r=armPose(0,0,0,1);expect(l.roll).toBeLessThan(-.15);expect(r.roll).toBeGreaterThan(.15);expect(p.legSpread).toBeGreaterThan(.1);expect(l.pitch).not.toBe(r.pitch);expect(p.chestPitch).toBeLessThan(0);});
 it('gives opposed weight transfer and counter-rotation',()=>{const a=stancePose(Math.PI/2,.7,.6),b=stancePose(Math.PI*1.5,.7,.6);expect(a.hipX*b.hipX).toBeLessThan(0);expect(a.hipRoll*a.chestRoll).toBeLessThan(0);expect(a.hipYaw*a.chestYaw).toBeLessThan(0);});
 it('blends continuously from idle and avoids excessive arm swing',()=>{for(const s of [0,.01,.1,.5,1])for(let i=0;i<40;i++){const a=armPose(i*.2,s,s,1);expect(Math.abs(a.pitch)).toBeLessThan(.65);expect(a.elbow).toBeLessThan(0);expect(Object.values(a).every(Number.isFinite)).toBe(true);}expect(armPose(1,0,0,1).pitch).toBeCloseTo(armPose(1,.001,0,1).pitch,3);});
});

describe('combat pose and contralateral gait',()=>{
 it('forward foot pairs with opposite forward hand, across walk and run',()=>{for(const stride of [.35,.65,1]){let n=0;for(let i=0;i<80;i++){const phase=i*Math.PI/40,l=footTarget(phase,stride,-1),r=footTarget(phase,stride,1);if(Math.abs(l.z-r.z)<.5)continue;const a=armPose(phase,stride,stride,-1),b=armPose(phase,stride,stride,1);const hand=(p:typeof a)=>-.83*Math.sin(p.pitch)-.81*Math.sin(p.pitch+p.elbow);expect((l.z-r.z)*(hand(a)-hand(b))).toBeLessThan(0);n++;}expect(n).toBeGreaterThan(10);}});
 it('recoil is strongest at fire and recovers before the next shot',()=>{expect(recoilPose(.24)).toBe(1);expect(recoilPose(.12)).toBeLessThan(.05);expect(recoilPose(0)).toBe(0);});
 it('slash crosses center by the actual damage instant and recovers',()=>{expect(slashPose(.17).yaw).toBeLessThan(-.8);expect(slashPose(.23/.72).yaw).toBeGreaterThan(.5);expect(slashPose(1).yaw).toBe(0);});
});

describe('single rifle silhouette',()=>{it('keeps offhand outward and separated from primary at idle and speed',()=>{for(const s of [0,.5,1]){const p=riflePose(s,1,1);expect(p.primary.pitch).toBeLessThan(-1);expect(p.offhand.pitch).toBeGreaterThan(-.5);expect(p.offhand.roll).toBeLessThan(-.12);expect(p.primary.roll).toBeGreaterThan(0);}});it('reserves distinct future offhand poses',()=>{expect(riflePose(0,0,0,'shield').offhand.elbow).toBeLessThan(-.8);expect(riflePose(0,0,0,'dual-gun').offhand.pitch).toBeLessThan(-1);});});

describe('rifle transition',()=>{it('raises on real shot, releases smoothly, cancels on melee or flight',()=>{const a=rifleBlend(0,true,true,true,1/60);expect(a).toBeGreaterThanOrEqual(.8);const b=rifleBlend(a,false,true,false,1/60);expect(b).toBeGreaterThan(0);expect(b).toBeLessThan(a);expect(rifleBlend(a,true,false,true,1/60)).toBe(0);let x=b;for(let i=0;i<60;i++)x=rifleBlend(x,false,true,false,1/60);expect(x).toBe(0);});it('takes short angular path',()=>{expect(blendAngle(Math.PI-.1,-Math.PI+.1,.5)).toBeCloseTo(Math.PI);});});

it('returns exactly to the lowered guard and points through the target at strike time',()=>{expect(slashPose(0)).toEqual(saberGuardPose());expect(slashPose(1)).toEqual(saberGuardPose());expect(slashPose(.23/.72).bladeYaw).toBeCloseTo(0);expect(saberGuardPose().bladeY).toBeLessThan(-.5);expect(saberGuardPose().roll).toBeGreaterThan(.12);expect(saberGuardPose().roll).toBeLessThan(.30);expect(saberGuardPose().bladeYaw).toBeLessThan(.65);});

describe('armed gait layering',()=>{
 const span=(v:number[])=>Math.max(...v)-Math.min(...v);
 const phases=Array.from({length:80},(_,i)=>i*Math.PI/40);
 it('restores phase-driven swings with controlled weapon hand and stronger free arm across speed tiers',()=>{
  for(const stride of [.30,.65,1]){
   const rifle=phases.map(p=>rifleCarryPose(p,stride)),saber=phases.map(p=>saberGuardPose(stride,p)),aim=phases.map(p=>riflePose(stride,0,p));
   expect(span(rifle.map(p=>p.pitch))).toBeGreaterThan(.08);
   expect(span(saber.map(p=>p.pitch))).toBeGreaterThan(.12);
   expect(span(saber.map(p=>p.offPitch))).toBeGreaterThan(span(saber.map(p=>p.pitch)));
   expect(span(aim.map(p=>p.offhand.pitch))).toBeGreaterThan(.10);
   expect(rifle.every(p=>p.elbow<0&&Math.abs(p.pitch)<.85)).toBe(true);
   expect(saber.every(p=>p.roll<.3&&p.bladeYaw>.3&&p.bladeYaw<.65&&p.bladeY<-.48)).toBe(true);
  }
  expect(span(phases.map(p=>rifleCarryPose(p,1).pitch))).toBeGreaterThan(span(phases.map(p=>rifleCarryPose(p,.3).pitch)));
  expect(span(phases.map(p=>saberGuardPose(0,p).pitch))).toBe(0);
 });
 it('returns to the moving guard without a pose discontinuity, preserves strike direction',()=>{
  for(const stride of [0,.35,1])for(const p of phases){expect(slashPose(0,stride,p)).toEqual(saberGuardPose(stride,p));expect(slashPose(1,stride,p)).toEqual(saberGuardPose(stride,p));expect(slashPose(.23/.72,stride,p).bladeYaw).toBeCloseTo(0);}
 });
 it('keeps acceleration/turn accents bounded, settles at rest and resets in flight',()=>{
  const m=createArmedMotion();updateArmedMotion(m,0,Math.PI-.01,.016,true);updateArmedMotion(m,1,-Math.PI+.01,.016,true);expect(m.accel).toBeGreaterThan(0);expect(m.turn).toBeGreaterThan(0);expect(m.turn).toBeLessThan(.2);
  updateArmedMotion(m,0,-Math.PI+.01,.1,true);expect(m.accel).toBeLessThan(0);for(let i=0;i<60;i++)updateArmedMotion(m,0,-Math.PI+.01,1/60,true);expect(Math.abs(m.accel)).toBeLessThan(.001);updateArmedMotion(m,1,0,.1,false);expect(m.accel).toBe(0);expect(m.turn).toBe(0);
 });
});

it('loads the blade until late windup, strikes at the existing damage instant and follows through',()=>{const a=slashPose(.235),b=slashPose(.23/.72),c=slashPose(.43);expect(a.bladeYaw).toBeLessThan(-1);expect(b.bladeYaw).toBe(0);expect(c.bladeYaw).toBeGreaterThan(1.4);expect(slashPose(.60).bladeYaw).toBeGreaterThan(.8);expect(slashPose(1)).toEqual(saberGuardPose());});
it('holds a taller quieter idle without changing full-stride counter-rotation',()=>{const p=stancePose(0,0,0);expect(p.hipYAdjustment).toBeGreaterThanOrEqual(0);expect(Math.abs(p.hipRoll)).toBeLessThan(.02);expect(p.chestPitch).toBeLessThan(-.06);expect(Math.abs(p.chestYaw)).toBeLessThan(.1);const run=stancePose(1,1,1);expect(run.idle).toBe(0);expect(run.chestPitch).toBeCloseTo(.26);expect(run.hipYAdjustment).toBeCloseTo(.025*Math.cos(1.8));});

it('widens the grounded idle stance and smoothly returns to the accepted moving spread',()=>{expect(stancePose(0,0,0).legSpread).toBeCloseTo(.255);expect(stancePose(0,.1,0).legSpread).toBeLessThan(.255);expect(stancePose(0,.5,0).legSpread).toBeCloseTo(.032);});
