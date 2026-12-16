import {describe,it,expect} from 'vitest';
import {weapons,selectWeapon,weaponPresentation,flightTime,pathLift} from './weapons';
import {soundDesign} from './audio';
import {deck,helicopter,type Card} from './army';
import {Equipment} from './equipment';
import {Combat} from './combat';
import {Match,HQ_HP} from './match';
import {HQ_X} from './map';
import {GATLING_PAIR_DAMAGE_SCALE,GATLING_HERO_DAMAGE_SCALE,GATLING_NORMAL_DAMAGE_SCALE} from './bastion/gatling';
import {FULL_SALVO_MISSILE_DAMAGE} from './bastion/full-salvo';
import * as T from 'three';
describe('weapon-owned presentation',()=>{
 it('fires actual paired VF-02 rounds without inheriting Vanguard cooldown or multiplying DPS',()=>{
  const c=new Combat(new T.Scene());c.heroGatling=true;c.rangedOnly=true
  const root=new T.Group();root.position.set(0,0,3);
  // Nearest and hit are isolated from the terrain/spawn path here.
  const target={root,hp:1000,shield:0,card:deck[0]} as ReturnType<Combat['nearest']> & {hp:number};
  c.nearest=()=>target;c.damageEnemy=(e,d)=>{e.hp-=d};
  let shots=0
  for(let i=0;i<100;i++){
   c.update(.01,0,0,true,9,12,[],true,undefined,undefined,false,true);
   expect(c.heroShots.length%2).toBe(0);expect(c.heroShots.every(s=>s.weapon==='bastionGatling')).toBe(true);shots+=c.heroShots.length
  }
  expect(shots).toBe(22);expect(1000-target.hp).toBeCloseTo(shots/2*9*GATLING_PAIR_DAMAGE_SCALE*.85)
  expect(weapons.bastionGatling.sound).toBe('gatling');expect(soundDesign.gatling[0].duration).toBeLessThan(.15)
 });
 it('all equipment and army loadouts resolve real weapon profiles',()=>{for(const c of deck){const p=weaponPresentation(c.weapon);expect(p.previewOnly).toBeUndefined();expect(p.visual).toBeTruthy();expect(soundDesign[p.sound].length).toBeGreaterThan(0);}expect(new Equipment().rangedWeapon).toBe('heavyAutocannon');});
 it('re-equipping the same weapon resolves the same sound independent of platform',()=>{const e=new Equipment('battleCannon');expect(weaponPresentation(e.rangedWeapon)).toBe(weaponPresentation(deck[1].weapon));e.rangedWeapon='serviceRifle';expect(weaponPresentation(e.rangedWeapon).sound).toBe('bullet');});
 it('AP is a specific ballistic variant, never coerces an energy profile into a gun',()=>{expect(selectWeapon('heavyAutocannon',true)).toBe('armorPiercingAutocannon');expect(selectWeapon('pulseLaser',true)).toBe('pulseLaser');expect(weapons.pulseLaser.family).toBe('energy');expect(weapons.pulseLaser.visual).toBe('laser');expect(weapons.pulseLaser.previewOnly).toBe(true);expect(soundDesign[weapons.pulseLaser.sound].every(l=>l.id==='pulse')).toBe(true);});
 it('actual fire dispatcher uses the weapon profile rather than shooter identity',()=>{const c=new Combat(new T.Scene());const calls:unknown[][]=[];c.fx.shot=(...args:Parameters<typeof c.fx.shot>)=>{calls.push(args);};const a=new T.Vector3(),b=new T.Vector3(3,0,0);c.fireWeapon(a,b,false,'battleCannon');c.fireWeapon(a,b,true,'battleCannon');expect(calls.map(x=>x.slice(3))).toEqual([['shell','shell','battleCannon'],['shell','shell','battleCannon']]);c.fireWeapon(a,b,false,'pulseLaser');expect(calls.length).toBe(2);});
 it('has differentiated direct, shallow, lob, beam and support paths',()=>{const rifle=weapons.serviceRifle.trajectory,heavy=weapons.heavyAutocannon.trajectory,shell=weapons.battleCannon.trajectory,lob=weapons.howitzer.trajectory,laser=weapons.pulseLaser.trajectory;expect(pathLift(rifle,16,.5)).toBe(0);expect(pathLift(lob,16,.5)).toBeGreaterThan(pathLift(shell,16,.5));expect(pathLift(lob,16,0)).toBe(0);expect(pathLift(lob,16,1)).toBe(0);expect(flightTime(heavy,16)).toBeGreaterThan(flightTime(rifle,16));expect(flightTime(laser,30)).toBe(flightTime(laser,3));expect(lob.trail).toBe('smoke');expect(laser.body).toBe('none');});
});

import {fireSignatures,recoilAmount} from './weapons';
it('defines light, heavy and artillery firing signatures independently of damage and cadence',()=>{const r=fireSignatures.serviceRifle,c=fireSignatures.battleCannon,h=fireSignatures.howitzer;expect(h.kick).toBeGreaterThan(c.kick);expect(c.kick).toBeGreaterThan(r.kick);expect(h.flash).toBeGreaterThan(c.flash);expect(h.recover).toBeGreaterThan(c.recover);for(const p of Object.values(fireSignatures)){expect(recoilAmount(p,0)).toBe(p.kick);expect(recoilAmount(p,p.recover)).toBe(0);expect(recoilAmount(p,p.recover/2)).toBeCloseTo(p.kick/4);}expect(fireSignatures.repairEmitter.kick).toBe(0);});

it('applies equal area damage independent of visual sweep; missiles share air and ground targets',()=>{
 const c=new Combat(new T.Scene()),p={x:0,z:0};
 const mk=(card:Card)=>({root:new T.Group(),hp:1000,shield:0,fall:0,card} as typeof c.enemies[number]);
 const a=mk(deck[0]),b=mk(deck[1]),air=mk(helicopter),outside=mk(deck[0]);
 a.root.position.set(-5,0,10);b.root.position.set(5,0,10);air.root.position.set(0,5,10);outside.root.position.set(0,0,-10);
 c.enemies=[a,b,air,outside];c.damageEnemy=(e,d)=>{e.hp-=d};
 c.bastionSweep(p,0,[-.5,0,.5]);expect(a.hp).toBe(1000);expect(c.heroShots.length).toBe(6);
 c.bastionAreaDamage(p,0,1,10);expect(a.hp).toBeCloseTo(b.hp);expect(a.hp).toBeLessThan(1000);expect(air.hp).toBe(1000);expect(outside.hp).toBe(1000);
 b.root.position.z=-10;c.bastionAreaDamage(p,0,1,10);expect(a.hp).toBeLessThan(b.hp);
 b.root.position.z=10;c.beginBastionSalvo();
 const shots:{target:Parameters<typeof c.fx.microSalvo>[4];air:boolean;damage:number}[]=[];
 c.fx.microSalvo=(_o,_h,_s,_l,target,damage,airOnly=false)=>{shots.push({target,air:airOnly,damage})};
 for(let i=0;i<12;i++)c.bastionWave(p,0,i,[new T.Vector3(),new T.Vector3()]);
 expect(shots).toHaveLength(24);expect(shots.filter(s=>s.air)).toHaveLength(8);expect(shots.every(s=>s.damage===3)).toBe(true);
 air.root.position.set(2,7,9);expect(shots.find(s=>s.air)!.target.position().y).toBeCloseTo(7.3);
 const hp=air.hp;shots.find(s=>s.air)!.target.hit(FULL_SALVO_MISSILE_DAMAGE);expect(air.hp).toBe(hp-FULL_SALVO_MISSILE_DAMAGE);
 expect(shots.filter(s=>!s.air&&s.target.position().x<0)).toHaveLength(8);
});

it('VF-02 attacks the HQ with real dual Gatlings and never fires the Vanguard rifle during Full Salvo',()=>{
 const c=new Combat(new T.Scene()),m=new Match();c.heroGatling=true;c.rangedOnly=true;
 let shots=0;
 for(let i=0;i<100;i++){
  c.update(.01,HQ_X-6,0,true,9,12,[],false,m,undefined,false,true);
  expect(c.heroShots.every(s=>s.weapon==='bastionGatling')).toBe(true);
  shots+=c.heroShots.length;
 }
 expect(shots).toBeGreaterThan(0);expect(m.orange).toBeCloseTo(HQ_HP-shots/2*9*GATLING_PAIR_DAMAGE_SCALE*.85*.65);
 expect(m.hqDamage.orange.hero).toBeCloseTo(HQ_HP-m.orange);
 const before=m.orange;c.bastionOverride=true;
 for(let i=0;i<100;i++){c.update(.01,HQ_X-6,0,true,9,12,[],false,m,undefined,false,true);expect(c.heroShots).toHaveLength(0);}
 expect(m.orange).toBe(before);
});

it('VF-02 full cast suppresses armor but cannot one-shot an isolated full-health rival',()=>{
 const c=new Combat(new T.Scene()),p={x:0,z:0};
 const root=new T.Group();root.position.set(0,0,10);
 const armor={root,hp:1000,shield:0,fall:0,card:deck[1]} as typeof c.enemies[number];
 c.enemies=[armor];c.damageEnemy=(e,d)=>{e.hp-=d};
 c.bastionAreaDamage(p,0,24,10);
 expect(1000-armor.hp).toBeCloseTo(89.6); // A 100 HP tank can survive the area fire alone.
 const rival={root:new T.Group(),hp:100,ground:true,form:1,hero:{}} as unknown as NonNullable<Combat['rival']>;
 rival.root.position.set(0,0,10);c.enemies=[];c.rival=rival;c.beginBastionSalvo();
 c.bastionAreaDamage(p,0,24,10);
 c.fx.microSalvo=(_o,_h,_s,_l,target,damage)=>{expect(damage).toBe(3);if(target.alive())target.hit(damage)};
 for(let i=0;i<12;i++)c.bastionWave(p,0,i,[new T.Vector3(),new T.Vector3()]);
 expect(100-rival.hp).toBeCloseTo(64.64);
 expect(rival.hp).toBeGreaterThan(30);
});

it('VF-02 ordinary paired fire is less lethal against rival heroes with the same V1 normal-fire reduction as army DPS',()=>{
 const c=new Combat(new T.Scene());c.heroGatling=true;c.rangedOnly=true;
 const target={root:new T.Group(),hp:1000,ground:true,form:1,hero:{}} as unknown as NonNullable<Combat['rival']>;
 target.root.position.set(0,0,3);c.nearest=()=>target;c.damageEnemy=(e,d)=>{e.hp-=d};
 let shots=0;
 for(let i=0;i<100;i++){c.update(.01,0,0,true,10,14,[],false,undefined,undefined,false,true);shots+=c.heroShots.length;}
 expect(shots).toBe(22);
 expect(1000-target.hp).toBeCloseTo(shots/2*10*GATLING_PAIR_DAMAGE_SCALE*.85*.75);
 expect(GATLING_HERO_DAMAGE_SCALE).toBe(.75);expect(GATLING_NORMAL_DAMAGE_SCALE).toBe(.85);
});
