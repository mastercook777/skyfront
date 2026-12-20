import {expect,it} from 'vitest';
import * as T from 'three';
import {Rescue,post,sites} from './mission';
import {departure} from './flight';
import {buildRoads,crossings} from './crossings';
import {Kit} from './kit';
import {freight,industry,highwatch} from './stations';
import {walkable} from '../map';

const scene=new T.Scene(),kit=new Kit(scene);
buildRoads(kit);crossings(kit);freight(kit);industry(kit);highwatch(kit,scene);
const idle={turn:0,lift:0,boost:false,forward:0};
function play(intervene:boolean){
 const ship=departure(),plane=new T.Group(),m=new Rescue(new T.Scene(),plane,ship);
 const squads=m.squads.flatMap(s=>s.men);
 let last='';
 try{
  expect(walkable(post.x,post.z)).toBe(true);
  expect(walkable(0,50)).toBe(false);
  const dt=1/30;
  for(let i=0;i<30*360&&!m.ended;i++){
   const state=m.stage+m.wave;
   if(state!==last){
    last=state;
    if(m.stage!=='defend'&&!m.pilot)m.navigate()
   }
   if(i%12===0&&!m.servicing){
    if(m.canService)m.action();
    else if(m.locks.length&&!m.cooldown&&(m.stage==='convoy'||m.stage==='wreck'||(intervene&&m.stage==='defend'))){m.action()}
   }
   for(let j=0;j<3;j++)m.steer(idle,dt/3);
   plane.position.set(ship.x,ship.y,ship.z);m.tick(dt)
  }
  expect(m.wave).toBe(4);
  expect(m.delivered).toBe(6);
  expect(m.army.units).toHaveLength(6);
  squads.forEach((u,i)=>expect(m.army.units[i]).toBe(u));
  expect(m.army.passengers).toHaveLength(0);
  expect(m.fires).toBeGreaterThan(0);
  expect(m.squads.every(s=>s.built===1)).toBe(true);
  expect(m.stage).toBe(intervene?'won':'lost');
  const prior=[m.elapsed,m.combat.kills,m.delivered];
  m.action();m.tick(10);
  expect([m.elapsed,m.combat.kills,m.delivered]).toEqual(prior);
  m.retryDefense();
  if(intervene){expect(m.stage).toBe('won');expect(m.combat.kills).toBe(32)}
  else{
   expect(m.stage).toBe('defend');expect(m.integrity).toBe(240);
   expect(m.army.units.every(u=>u.hp>0&&u.root.visible)).toBe(true);
   expect(m.enemies).toHaveLength(0);expect(m.priority).toBeNull()
  }
 }finally{m.dispose()}
 expect(walkable(post.x,post.z)).toBe(false)
}
it('returns both original crews and reopens the corridor with air support',()=>play(true),25000);
it('loses the terminal if the pilot abandons its defenders',()=>play(false),25000);
it('keeps passengers aboard over water and outside the freight yard',()=>{
 const ship=departure(),m=new Rescue(new T.Scene(),new T.Group(),ship);
 try{
  m.stage='radar';Object.assign(ship,sites[0],{y:215});m.action();
  for(let i=0;i<120;i++)m.tick(1/30);
  expect(m.lifted).toBe(3);
  for(const coords of [{x:0,z:57},sites[1],sites[0]]){
   Object.assign(ship,coords);m.action();m.tick(.1);
   expect(m.lifted).toBe(3);expect(m.delivered).toBe(0)
  }
 }finally{m.dispose()}
});
