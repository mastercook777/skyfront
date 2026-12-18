import {it,expect,describe} from 'vitest';
import * as T from 'three';
import {Army,deck,rocketInfantry} from './army';
import {Rival} from './rival';
import {Combat} from './combat';
import {Territory} from './territory';
import {Match} from './match';
import {walkable} from './map';
import {frontGoal,fronts} from './frontline';
import {SQUAD_SECONDS} from './squad';
import {squadOpacity,squadRings} from './squad-rings';

const dt=1/60;
function field(){
 const scene=new T.Scene(),army=new Army(scene,new T.Group()),combat=new Combat(scene),territory=new Territory(scene),match=new Match();
 army.auto.clear();army.dispatchClock=100;
 return {scene,army,combat,territory,match};
}
describe('rocket squads on a secured lane',()=>{
 for(const side of [1,-1] as const){
  it.each([-28,0,28])('moves away from home on side '+side+' and lane %i',lane=>{
   const {army,combat,territory,match}=field();
   const post=territory.posts.find(p=>p.z===lane)!;
   post.owner=side===1?'blue':'orange';post.progress=side;
   for(const site of territory.repairs.sites)site.owner=post.owner;
   if(side===1)army.spawnFormationUnit(rocketInfantry,-4.3,lane,lane);
   else combat.spawnUnit(rocketInfantry,4.3,lane,lane);
   const u=side===1?army.units[0]:combat.enemies[0];
   let worst=0;
   for(let i=0;i<420;i++){
    if(side===1)army.update(dt,-41,0,true,combat,territory,0,0,false,match);
    else combat.update(dt,-41,0,false,0,0,army.units,false,match,territory);
    worst=Math.min(worst,side*u.root.position.x);
   }
   expect(worst).toBeGreaterThan(-5);
   expect(side*u.root.position.x).toBeGreaterThan(18);
  });
 }
 it('does not use a second launcher as a rearward anchor',()=>{
  const {army,territory}=field();
  territory.posts[1].owner='blue';
  for(const x of [8,6])army.spawnFormationUnit(rocketInfantry,x,0,0);
  const line=fronts(army.units,[],territory.posts,1)[1];
  for(const u of army.units)expect(frontGoal(u,line,1).x).toBeGreaterThan(12);
 });
});

for(const frame of ['vanguard','bastion'] as const){
 describe(frame+' close ground motion',()=>{
  it.each([2.4,3.4,5])('keeps pace at %f m/s without stop-start frames',speed=>{
   const {scene,combat,territory,match}=field(),r=new Rival(scene,undefined,frame);
   r.reset({seed:2,style:'escort'});r.cards=[deck[1]];r.autoDeployed=1;r.dispatchClock=100;r.credits=0;
   r.ground=true;r.form=1;r.root.position.set(25,0,0);r.escortTime=50;r.escortLane=0;
   combat.rival=r;combat.spawnUnit(deck[1],31,0,0);
   const steps:number[]=[];
   const soles=[new T.Vector3(),new T.Vector3()],lifts=[0,0],contacts=[0,0];
   let slip=0;
   for(let i=0;i<180;i++){
    const x=r.root.position.x;
    combat.enemies[0].root.position.x=31-speed*(i+1)*dt;
    r.update(dt,territory,combat,match,[],-41,0,false);
    steps.push((x-r.root.position.x)/dt);
    // Measure actual sole motion in the steady portion, independently of gait phase.
    if(r.mech&&i>=60)r.mech.feet.forEach((foot,j)=>{
     const p=foot.localToWorld(new T.Vector3(0,-.22,0)),last=soles[j];
     lifts[j]=Math.max(lifts[j],p.y);
     if(i>60&&Math.abs(last.y)<1e-5&&Math.abs(p.y)<1e-5){
      contacts[j]++;
      slip=Math.max(slip,p.distanceTo(last));
     }
     last.copy(p);
    });
   }
   expect(Math.min(...steps)).toBeGreaterThan(0);
   expect(Math.max(...steps)).toBeLessThan(speed+.05);
   expect(steps[179]).toBeCloseTo(speed);
   if(frame==='vanguard'){
    expect(Math.min(...lifts)).toBeGreaterThan(.18);
    expect(Math.min(...contacts)).toBeGreaterThan(40);
    expect(slip).toBeLessThan(.001);
   }
   expect(r.ground).toBe(true);
  });
  it('settles a sub-cell move and holds range on a moving contact',()=>{
   const {scene}=field(),r=new Rival(scene,undefined,frame);
   const p=r.root.position;
   r.ground=true;r.form=1;p.set(25.25,0,0);
   for(let i=0;i<60;i++)r['move'](dt,25.43,0);
   expect(p.x).toBeCloseTo(25.43,2);
   const edge=p.x;
   r['move'](dt,edge,0);
   r['move'](dt,edge-10,0,10);
   expect(p.x).toBe(edge);
   for(let i=1;i<=90;i++){
    const prev=p.x;
    r['move'](dt,edge-10-2*i*dt,0,10);
    expect(p.x).toBeLessThan(prev);
   }
   expect(p.x).toBeCloseTo(edge-3+.18,1);
  });
  it('still respects collision at short range',()=>{
   const {scene}=field(),r=new Rival(scene,undefined,frame);
   r.ground=true;r.form=1;r.root.position.set(16,0,14);
   expect(walkable(12,14)).toBe(false);
   for(let i=0;i<35;i++){
    r['move'](dt,12,14);
    expect(walkable(r.root.position.x,r.root.position.z)).toBe(true);
   }
  });
 });
}

it('breathes in sync on match time and fades out without a final flash',()=>{
 const at=(age:number)=>squadOpacity(SQUAD_SECONDS-age);
 expect(at(0)).toBeLessThan(1);
 expect(at(0)).toBeGreaterThan(at(2.2));
 expect(at(1.1)).toBeGreaterThan(.25);
 expect(at(1.1)).toBeLessThan(at(2.2));
 expect(at(3.3)).toBeCloseTo(at(1.1));
 expect(at(4.4)).toBeCloseTo(at(2.2));
 for(let i=1;i<=80;i++)expect(squadOpacity(i/100)).toBeGreaterThan(squadOpacity((i-1)/100));
 expect(squadOpacity(0)).toBe(0);
});

it('tracks only active living squad members and releases the ring pool',()=>{
 const {scene,army}=field(),fx=squadRings(scene,false);
 army.cargo=[deck[1],deck[1],deck[4]];
 army.drop(-20,0,true,5);
 const markers=()=>scene.children.filter(o=>o.name==='blue-squad-ring'&&o.visible);
 fx.update(army.units,army.squad.seconds);
 expect(markers()).toHaveLength(0);
 for(const u of army.units)u.fall=0;
 army.squad.tick(dt);
 fx.update(army.units,army.squad.seconds);
 expect(markers()).toHaveLength(3);
 for(const u of army.units)u.root.visible=false;
 fx.update(army.units,army.squad.seconds);
 expect(markers()).toHaveLength(0);
 for(const u of army.units)u.root.visible=true;
 fx.update(army.units,army.squad.seconds);
 expect(markers()).toHaveLength(3);
 army.units[0].hp=0;army.units[1].carried=true;army.units[2].root.position.x=8;
 fx.update(army.units,army.squad.seconds);
 expect(markers().map(m=>m.position.x)).toEqual([8]);
 fx.update(army.units,0);expect(markers()).toHaveLength(0);
 fx.dispose();expect(scene.getObjectByName('blue-squad-ring')).toBeUndefined();
});
