import {describe,it,expect} from 'vitest';
import * as T from 'three';
import {Combat} from './combat';
import {Rival} from './rival';
import {Territory} from './territory';
import {Match} from './match';
import {landingPoint,canLand} from './map';
import {PILOT_TICK} from './sim';

function fixture(ground=false){
 const scene=new T.Scene(),c=new Combat(scene,undefined,'bastion'),r=new Rival(scene),t=new Territory(scene),m=new Match();
 c.rival=r;r.cards=[];r.dispatchClock=1000;r.hero.missileCooldown=60;
 const start=landingPoint(20,0)!,target=landingPoint(9,0)!;
 r.root.position.set(start.x,ground?0:5,start.z);r.ground=ground;r.form=ground?1:0;
 const step=(x=target.x,z=target.z,playerGround=true)=>{
  r.update(PILOT_TICK,t,c,m,[],x,z,playerGround,!playerGround,playerGround?0:5);
  c.fx.update(PILOT_TICK);
 };
 return {c,r,t,m,target,step};
}
describe('Vanguard committed blade approach',()=>{
 it('lands near Bastion then draws and strikes using the actual saber, no damage or speed override',()=>{
  const {c,r,target,step}=fixture();let landingDistance=Infinity,firstHit=0;
  for(let i=0;i<240;i++){
   step();
   if(r.vanguardAI.diveLandings&&landingDistance===Infinity){
    landingDistance=Math.hypot(r.root.position.x-target.x,r.root.position.z-target.z);
    expect(canLand(r.root.position.x,r.root.position.z)).toBe(true);
   }
   if(r.vanguardAI.heroMeleeHits&&!firstHit)firstHit=(i+1)*PILOT_TICK;
   if(r.vanguardAI.heroMeleeHits>=2)break;
  }
  console.log('VANGUARD_DIVE',JSON.stringify({landingDistance,firstHit,hp:c.hp,...r.vanguardAI}));
  expect(r.vanguardAI.airApproaches).toBe(1);expect(r.vanguardAI.diveLandings).toBe(1);
  expect(landingDistance).toBeLessThanOrEqual(3.1);expect(firstHit).toBeGreaterThan(1);
  expect(firstHit).toBeLessThan(2.5);expect(r.vanguardAI.heroMeleeHits).toBeGreaterThanOrEqual(2);
  expect(c.hp).toBe(175-112);
 });
 it('closes from rifle distance on foot instead of hovering at 10m',()=>{
  const {r,step}=fixture(true);for(let i=0;i<150;i++)step();
  expect(r.vanguardAI.heroMeleeHits).toBeGreaterThan(0);expect(r.vanguardAI.airApproaches).toBe(0);
 });
 it('does not commit a new rush into the air or at critical HP',()=>{
  const {r,step}=fixture();for(let i=0;i<10;i++)step(undefined,undefined,false);
  expect(r.vanguardAI.rushStarts).toBe(0);
  r.hp=20;for(let i=0;i<30;i++)step();
  expect(r.vanguardAI.rushStarts).toBe(0);expect(r.state).toBe('RECOVER');
 });
});
