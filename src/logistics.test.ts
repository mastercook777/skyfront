import {describe,it,expect} from 'vitest';import {dispatchPoint,dispatchSpawn,counterattackPost,supplies,selectPost} from './logistics';import {Army,deck,heavyTank,unitCatalog} from './army';import {Combat} from './combat';import {walkable} from './map';import {Territory,SUPPLY_LINK_SECONDS} from './territory';import * as T from 'three';
describe('shared supply dispatch',()=>{
 it('routes all seven ground roles through the matching connected post on either side',()=>{
  const t=new Territory(new T.Scene());
  const roles=[['infantry','rocket'],['tank','heavyTank','repair'],['artillery','aa']];
  for(const side of ['blue','orange'] as const)for(const [i,post] of t.posts.entries()){
   t.reset();post.owner=side;post.supplyTime=SUPPLY_LINK_SECONDS;
   for(const card of unitCatalog){
    const p=dispatchPoint(card,side,t,post.z)!;
    expect(Math.abs(p.x)<10,side+' '+post.name+' '+card.id).toBe(roles[i].includes(card.id));
    if(Math.abs(p.x)<10)expect(walkable(p.x,p.z)).toBe(true);
   }
  }
 });
 it('uses owned connected specialized supply only, both teams',()=>{const t=new Territory(new T.Scene());const p=t.posts[1];p.owner='orange';p.supplyTime=SUPPLY_LINK_SECONDS;expect(supplies('orange',t).filter(q=>q.post==='B').map(q=>q.card)).toEqual(['tank','repair']);expect(supplies('blue',t).some(q=>q.post==='B')).toBe(false);p.orangeThreatened=true;expect(supplies('orange',t).some(q=>q.post==='B')).toBe(false);});
 it('dispatches to legal ground and prioritizes uncaptured lanes for infantry',()=>{const t=new Territory(new T.Scene());t.posts[0].owner='blue';const p=selectPost(t.posts,'blue',[],deck[0]);expect(p.owner).toBe('neutral');const q=dispatchPoint(deck[0],'blue',t,p.z)!;expect(walkable(q.x,q.z)).toBe(true);});
 it('routes a paid reinforcement toward an understrength threatened lane',()=>{const t=new Territory(new T.Scene());const hostile={hp:100,fall:0,root:{position:{x:2,z:28}}};expect(selectPost(t.posts,'blue',[],deck[1],[hostile,hostile]).z).toBe(28);hostile.fall=5;expect(selectPost(t.posts,'blue',[],deck[1],[hostile]).z).toBe(-28);});
});

it('tries alternate supply exits when preferred spawn is congested on either side',()=>{const t=new Territory(new T.Scene());for(const side of ['blue','orange'] as const){let n=0;const first=dispatchPoint(deck[0],side,t,0)!;const second=dispatchSpawn(deck[0],side,t,0,p=>++n===1?null:p);expect(second).not.toBeNull();expect(second).not.toEqual(first);expect(dispatchSpawn(deck[0],side,t,0,()=>null)).toBeNull();}});

it('selects a weak enemy-held lane only when the opponent owns at least two posts',()=>{const t=new Territory(new T.Scene());const unit=(x:number,z:number)=>({card:deck[1],hp:100,fall:0,root:{position:{x,z}}});t.posts[0].owner='blue';expect(counterattackPost(t.posts,'orange',[],[])).toBeNull();t.posts[1].owner='blue';expect(counterattackPost(t.posts,'orange',[],[unit(0,t.posts[0].z),unit(2,t.posts[0].z)])?.z).toBe(t.posts[1].z);expect(counterattackPost(t.posts,'orange',[unit(0,t.posts[0].z)],[unit(45,t.posts[1].z)])?.z).toBe(t.posts[0].z);});

it('requires uninterrupted safe supply-link time and cuts off a threatened mature post on both sides',()=>{const scene=new T.Scene(),a=new Army(scene,new T.Group()),c=new Combat(scene),t=new Territory(scene),p=t.posts[1];p.owner='blue';p.progress=1;t.update(SUPPLY_LINK_SECONDS-1,a.units,c);expect(t.supplyReady(p.name)).toBe(false);t.update(1,a.units,c);expect(t.supplyReady(p.name)).toBe(true);c.spawnUnit(deck[1],3,0,0);t.update(.1,a.units,c);expect(t.supplyReady(p.name)).toBe(false);expect(p.supplyTime).toBe(0);c.clear();t.update(1,a.units,c);expect(t.supplyReady(p.name)).toBe(false);t.update(SUPPLY_LINK_SECONDS-1,a.units,c);expect(t.supplyReady(p.name)).toBe(true);p.owner='orange';p.progress=-1;p.supplyTime=SUPPLY_LINK_SECONDS;a.spawnFormationUnit(deck[1],-3,0,0);t.update(.1,a.units,c);expect(t.supplyReady(p.name,'orange')).toBe(false);expect(p.supplyTime).toBe(0);});


import {dispatchPriority} from './logistics';
it('focuses two of three paid dispatches and preserves an alternate route; AUTO uses normal selection',()=>{const t=new Territory(new T.Scene()),p=t.posts;const choose=(posts:typeof p)=>posts[0];expect(dispatchPriority(p,null,0,choose)).toEqual([p[0]]);expect([0,1,2,3,4,5].map(i=>dispatchPriority(p,p[2].z,i,choose)[0].z)).toEqual([p[2].z,p[2].z,p[0].z,p[2].z,p[2].z,p[0].z]);expect(dispatchPriority(p,p[2].z,2,choose)).toEqual([p[0],p[2]]);expect(dispatchPriority(p,999,0,choose)).toEqual([p[0]]);});

import {TacticalDispatch,FOOTHOLD_SECONDS} from './logistics';
it('uses actual landed living airlift units, ignores rear and tiny transfers, and expires signals',()=>{const t=new Territory(new T.Scene()),d=new TacticalDispatch();const unit=(x:number,z:number,fall=0,card=deck[0] as typeof deck[number])=>({root:{position:{x,z}},lane:z,card,hp:Number(card.hp),fall});const u=unit(-4,28,4),rear=unit(-42,0),short=unit(-4,0);d.noteDrop(rear,'blue');d.noteDrop(short,'blue',{x:-6,z:0});d.noteDrop(u,'blue');const own=[rear,short,u];d.update(.5,t.posts,'blue',own,[]);expect(d.plan).toBeNull();u.fall=0;d.update(.5,t.posts,'blue',own,[]);expect(d.plan?.reason).toBe('airlift');expect(d.plan?.lane).toBe(28);d.update(FOOTHOLD_SECONDS,t.posts,'blue',own,[]);expect(d.plan).toBeNull();d.noteDrop(u,'blue');u.hp=0;d.update(.5,t.posts,'blue',own,[]);expect(d.plan).toBeNull();});
it('autonomously concentrates a feasible actual local force and mirrors the rule for orange',()=>{const t=new Territory(new T.Scene());for(const side of ['blue','orange'] as const){const d=new TacticalDispatch(),dir=side==='blue'?1:-1;const tank=(x:number,z:number)=>({root:{position:{x,z}},lane:z,card:deck[1],hp:100,fall:0});const own=[tank(-4*dir,0),tank(-6*dir,0),tank(-40*dir,28),tank(-41*dir,28)];d.update(.5,t.posts,side,own,[tank(4*dir,0)]);expect(d.plan?.reason).toBe('breakthrough');expect(d.plan?.lane).toBe(0);d.update(.5,t.posts,side,[],[]);expect(d.plan).toBeNull();}});
it('does not follow a support-only or overwhelmed airdrop; counterattack remains available to either side',()=>{const t=new Territory(new T.Scene()),d=new TacticalDispatch();const unit=(card:typeof deck[number],x:number,z:number)=>({root:{position:{x,z}},lane:z,card,hp:Number(card.hp),fall:0});const rep=unit(deck[4],-4,28);d.noteDrop(rep,'blue');d.update(.5,t.posts,'blue',[rep],[]);expect(d.plan).toBeNull();const inf=unit(deck[0],-4,28);d.noteDrop(inf,'blue');d.update(.5,t.posts,'blue',[inf],Array.from({length:5},()=>unit(deck[1],4,28)));expect(d.plan).toBeNull();t.posts[0].owner=t.posts[1].owner='orange';d.update(.5,t.posts,'blue',[],[]);expect(d.plan?.reason).toBe('counterattack');});

it('heavy tank shares linked motor pool dispatch without changing existing pad list',()=>{const t=new Territory(new T.Scene());for(const side of ['blue','orange'] as const){t.reset();const p=t.posts[1];p.owner=side;p.supplyTime=SUPPLY_LINK_SECONDS;const at=dispatchPoint(heavyTank,side,t,0)!;expect(Math.abs(at.x)).toBeLessThan(10);}});
