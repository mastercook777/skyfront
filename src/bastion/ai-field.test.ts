import {it,expect,vi} from 'vitest';
import * as T from 'three';
import {Combat} from '../combat';
import {Army,deck} from '../army';
import {Rival} from '../rival';
import {Territory} from '../territory';
import {Match} from '../match';
import {BattleReport} from '../battle-report';
import {incomeFor} from '../operations';
import {warPhase} from '../war';

it('Bastion integrates with paid dispatch, capture, transformation and fighting in a live field simulation',()=>{
 let seed=123456;const rng=vi.spyOn(Math,'random').mockImplementation(()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;});
 try{
 const scene=new T.Scene(),report=new BattleReport(),c=new Combat(scene,report),r=new Rival(scene,report,'bastion'),t=new Territory(scene),m=new Match(),a=new Army(scene,new T.Group(),report);
 c.rival=r; a.cards=r.cards=deck;
 const dt=1/30;
 let maxCasts=0,grounded=false,flight=false,hadContact=false;
 for(let i=0;i<60/dt&&m.outcome==='playing';i++){
  const phase=warPhase(m.elapsed);a.unitCap=c.unitCap=phase.cap;a.dispatchInterval=phase.dispatch;a.productionBays=phase.bays;a.income=incomeFor(t.blue);
  const alive=c.hp>0,px=-12,pz=0;
  c.beginExchange();
  a.update(dt,px,pz,false,c,t,0,0,false,m);
  r.update(dt,t,c,m,a.units,px,pz,alive,false,0);
  c.update(dt,px,pz,alive,10,14,a.units,false,m,t);
  c.resolveExchange();a.pruneLosses(c);t.update(dt,a.units,c);
  const blue={x:px,z:pz,hp:c.hp,maxHp:c.maxHp,ground:alive},orange={x:r.root.position.x,z:r.root.position.z,hp:r.hp,maxHp:r.maxHp,ground:r.ground&&r.form>.95};
  t.repairs.update(dt,a.units,c.enemies,blue,orange);c.hp=blue.hp;r.hp=orange.hp;
  m.update(dt,t.blue,t.orange);if(m.tickRespawn(dt,c.hp>0))c.restoreFullHealth();
  if(r.hp>0){grounded||=r.ground&&r.form>.95;flight||=!r.ground&&r.form<.05;}
  maxCasts=Math.max(maxCasts,r.bastion!.casts);hadContact||=c.hp<c.maxHp||r.hp<r.maxHp;
 }
 console.log('BASTION_FIELD',JSON.stringify({seconds:m.elapsed,blueDispatch:a.autoDeployed,orangeDispatch:r.autoDeployed,casts:maxCasts,grounded,flight,contact:hadContact,bluePosts:t.blue,orangePosts:t.orange,blueHP:m.blue,orangeHP:m.orange,bastionAI:r.bastionAI}));
 expect(a.autoDeployed).toBeGreaterThan(0);expect(r.autoDeployed).toBeGreaterThan(0);expect(grounded).toBe(true);expect(flight).toBe(true);expect(maxCasts).toBeGreaterThan(0);expect(hadContact).toBe(true);expect(r.bastionAI.groundSeconds).toBeGreaterThan(r.bastionAI.flightSeconds);
 }finally{rng.mockRestore();}
},30000);
