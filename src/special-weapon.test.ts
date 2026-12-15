import {describe,it,expect,vi} from 'vitest';
import {LockOnWeapon,SpecialWeaponInput,LOCK_SECONDS} from './special-weapon';
import {FullSalvoWeapon,inSalvoSector,salvoPoint,FULL_SALVO_SECONDS,FULL_SALVO_HALF_ANGLE,sweepAngle,salvoRecoil,salvoDragHeading,salvoBackstepBlend,SalvoAllocation} from './bastion/full-salvo';
function setup(){let candidates=['a','b','c','d'],ready=true,capacity=3;const fire=vi.fn(),cue=vi.fn(),empty=vi.fn();const lock=new LockOnWeapon({ready:()=>ready,candidates:()=>candidates,capacity:()=>capacity,fire,cue,empty}),input=new SpecialWeaponInput(lock);return {lock,input,fire,cue,empty,set:(a:string[])=>candidates=a,ready:(v:boolean)=>ready=v,cap:(n:number)=>capacity=n};}
describe('special weapon ownership and lock-on',()=>{
 it('acquires sequentially, releases only completed locks and never fires on press',()=>{const {input,lock,fire,cue}=setup();expect(input.press('key')).toBe(true);expect(fire).not.toHaveBeenCalled();input.hold(.19);expect(lock.state.locked).toEqual([]);input.hold(.11);expect(lock.state.locked).toEqual(['a']);expect(lock.state.acquiring).toBe('b');input.release('key');expect(fire).toHaveBeenCalledExactlyOnceWith(['a']);expect(cue.mock.calls).toEqual([['scan'],['lock']]);});
 it('honors upgrade cap, cues full once and never fires an empty release',()=>{const {input,lock,fire,cue,empty,cap}=setup();input.press('key');input.release('key');expect(empty).toHaveBeenCalledTimes(1);expect(fire).not.toHaveBeenCalled();cap(4);input.press('key');input.hold(4*LOCK_SECONDS);expect(lock.state.locked).toEqual(['a','b','c','d']);input.hold(1);expect(cue.mock.calls.filter(x=>x[0]==='full')).toHaveLength(1);input.release('key');expect(fire).toHaveBeenCalledExactlyOnceWith(['a','b','c','d']);});
 it('drops invalid locks and revalidates at release',()=>{const {input,lock,fire,set}=setup();input.press('mouse');input.hold(.31);set(['b','c','d']);input.hold(.1);expect(lock.state.locked).toEqual(['b']);set(['c']);input.release('mouse');expect(fire).not.toHaveBeenCalled();expect(lock.state.active).toBe(false);});
 it('only owning source releases; cancellation and invalid readiness never fire',()=>{const {input,lock,fire,ready}=setup();ready(false);expect(input.press('key')).toBe(false);ready(true);input.press('pointer:2');expect(input.press('mouse')).toBe(false);input.hold(.6);input.release('mouse');expect(fire).not.toHaveBeenCalled();input.cancel('pointer:2');input.release('pointer:2');expect(fire).not.toHaveBeenCalled();input.press('key');input.hold(.3);ready(false);input.hold(.1);expect(lock.state.active).toBe(false);input.release('key');expect(fire).not.toHaveBeenCalled();});
 it('routes future continuous or charged weapons through the same lifecycle',()=>{const weapon={press:vi.fn(()=>true),hold:vi.fn(),release:vi.fn(),cancel:vi.fn()};const input=new SpecialWeaponInput(weapon);input.press('mouse');input.hold(.1);input.release('mouse');expect(weapon.hold).toHaveBeenCalledWith(.1);expect(weapon.release).toHaveBeenCalledTimes(1);input.press('key');input.cancel();expect(weapon.cancel).toHaveBeenCalledTimes(1);});
});

it('Full Salvo uses the same input ownership, releases without locks and emits a bounded wave train',()=>{
 for(const dt of [.01,.016,.08]){
  const w=new FullSalvoWeapon(()=>true,()=>{}),input=new SpecialWeaponInput(w)
  expect(input.press('RT')).toBe(true);input.hold(.3);expect(w.charge).toBe(1)
  expect(w.advance(.1).pairs).toHaveLength(0);input.release('other');expect(w.active).toBe(false)
  input.release('RT');expect(w.active).toBe(true)
  let pairs:number[]=[],waves:number[]=[]
  for(let t=0;t<FULL_SALVO_SECONDS+.01;t+=dt){const e=w.advance(dt);pairs.push(...e.pairs);waves.push(...e.waves)}
  expect(pairs).toHaveLength(48);expect(waves).toEqual(Array.from({length:12},(_,i)=>i));expect(w.active).toBe(false)
  expect(pairs.every(a=>Math.abs(a)<=FULL_SALVO_HALF_ANGLE)).toBe(true)
  input.press('RT');input.cancel();input.release('RT');expect(w.active).toBe(false)
 }
 const p={x:3,z:4};expect(inSalvoSector(p,.7,salvoPoint(p,.7,.4,15))).toBe(true);expect(inSalvoSector(p,.7,salvoPoint(p,.7,1,15))).toBe(false)
});

it('locks Full Salvo heading on release and exposes half speed / immobilized phases',()=>{
 const w=new FullSalvoWeapon(()=>true,()=>{});expect(w.speedScale()).toBe(1);
 w.press();w.aim(.7);expect(w.speedScale()).toBe(.5);w.release();w.aim(-1);expect(w.heading).toBe(.7);expect(w.speedScale()).toBe(0);
 const event=w.advance(FULL_SALVO_SECONDS);expect(event.waves).toHaveLength(12);expect(w.launched).toBe(24);expect(w.speedScale()).toBe(1);
});

it('traverses once across a wide arc without repeated left-right oscillation',()=>{
 const samples=Array.from({length:241},(_,i)=>sweepAngle(i/100));
 expect(samples[0]).toBe(0);
 let previous=0,reversals=0;
 for(let i=1;i<samples.length;i++){const d=samples[i]-samples[i-1];if(Math.abs(d)<1e-9)continue;const sign=Math.sign(d);if(previous&&previous!==sign)reversals++;previous=sign}
 expect(reversals).toBe(1);expect(Math.min(...samples)).toBeLessThan(-FULL_SALVO_HALF_ANGLE*.8);expect(samples.at(-1)).toBeGreaterThan(FULL_SALVO_HALF_ANGLE*.8);
 expect(salvoRecoil(0)).toBeCloseTo(1);expect(salvoRecoil(.025)).toBeLessThan(.7);expect(salvoRecoil(.05)).toBeCloseTo(1);
});

it('emits exactly 24 area damage ticks independent of frame rate and distributes rounds evenly',()=>{
 for(const dt of [.013,.04,.08]){
  const w=new FullSalvoWeapon(()=>true,()=>{});w.press();w.release();let ticks=0;
  while(w.active)ticks+=w.advance(dt).damageTicks;
  expect(ticks).toBe(24)
 }
 const a={},b={},c={},d={},alloc=new SalvoAllocation<object>();
 const picks=Array.from({length:24},()=>alloc.take([a,b,c,d]));
 for(const target of [a,b,c,d])expect(picks.filter(p=>p===target)).toHaveLength(6)
 alloc.reset();expect(alloc.take([a,b])).toBe(a);expect(alloc.take([b,c])).toBe(b);expect(alloc.take([b,c])).toBe(c);
});

it('aim drag keeps direction in the deadzone and independently selects reverse movement relative to aim',()=>{
 expect(salvoDragHeading(2,-1,.7)).toBe(.7);expect(salvoDragHeading(0,-30,0)).toBeCloseTo(Math.PI);expect(salvoDragHeading(30,0,0)).toBeCloseTo(Math.PI/2);
 expect(salvoBackstepBlend(0,{x:0,z:-4},0,.5)).toBe(1);
 expect(salvoBackstepBlend(0,{x:0,z:4},0,.5)).toBe(0);
 expect(salvoBackstepBlend(0,{x:-4,z:0},0,.5)).toBe(0);
 expect(salvoBackstepBlend(1,{x:0,z:4},0,.5)).toBe(0);
 expect(salvoBackstepBlend(0,{x:-4,z:0},Math.PI/2,.5)).toBe(1);
});
