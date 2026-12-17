import {BattleFX} from './fx';
import {createBastion} from './bastion/rig';
import {createVanguardDisplayMech} from './vanguard-production';
import * as T from 'three';
import {describe,it,expect,vi} from 'vitest';
import {HeroCrash} from './hero-crash';
import {Combat} from './combat';
import {Match,RESPAWN_SECONDS} from './match';
import {Rival} from './rival';

function rig(){
 const scene=new T.Scene(),model=new T.Group(),fx={burst:vi.fn(),lossPulse:vi.fn(),jointSparks:vi.fn(),heroSmoke:vi.fn()};
 const m=new T.MeshStandardMaterial(),geo=new T.BoxGeometry(.7,1,.6);
 for(const x of [-1,0,1]){
  const mesh=new T.Mesh(geo,m);mesh.position.set(x,x+1,0);model.add(mesh);
 }
 model.position.set(3,0,4);model.rotation.y=.8;scene.add(model);
 return {scene,model,fx,crash:new HeroCrash(scene,fx),m,geo};
}
describe('hero loss presentation',()=>{
 it('captures only visible hardware at its exact world transform, detached from the live rig',()=>{
  const {model,crash,m,geo}=rig();model.position.y=5;
  model.children[0].visible=false;
  model.children[1].userData.carriedUnit=true;
  const pos=model.children[2].getWorldPosition(new T.Vector3());
  crash.start([model],model.position,.8,.32,false,12);
  model.position.x=20;model.visible=false;
  const copy=crash.root.children[0].children[0] as T.Mesh;
  expect(crash.root.children).toHaveLength(1);
  expect(copy.getWorldPosition(new T.Vector3()).distanceTo(pos)).toBeLessThan(.0001);
  expect(copy.geometry).toBe(geo);expect(copy.material).toBe(m);
  expect(crash.phase).toBe('fall');crash.dispose();
 });
 it.each([[false,0],[true,0],[false,5],[true,5]] as const)('impacts once and cleans up before respawn, heavy=%s y=%s',(heavy,y)=>{
  const {scene,model,fx,crash,geo,m}=rig();model.position.y=y;
  const disposed=vi.fn();geo.addEventListener('dispose',disposed);m.addEventListener('dispose',disposed);
  crash.start([model],model.position,.8,y?0:1,heavy,12);
  expect(crash.phase).toBe(y?'fall':'disable');
  const start=crash.root.position.clone();
  crash.update(0);expect(crash.root.position.equals(start)).toBe(true);
  for(let i=0;i<19;i++)crash.update(.05);
  if(!y)expect(crash.phase).toBe('disable');
  for(let i=0;i<75;i++)crash.update(.05);
  expect(fx.burst.mock.calls.map(call=>call[1])).toEqual([false,true]);
  expect(fx.lossPulse.mock.calls.map(call=>call[1])).toEqual([false,true]);
  expect(fx.jointSparks).not.toHaveBeenCalled();
  if(y)expect(fx.heroSmoke).toHaveBeenCalled();else expect(fx.heroSmoke).not.toHaveBeenCalled();
  expect(crash.active).toBe(false);expect(scene.children).toEqual([model]);
  crash.dispose();expect(disposed).not.toHaveBeenCalled();
 });
 it.each([false,true])('keeps a knee grounded and preserves original panels, heavy=%s',heavy=>{
  const {scene,crash,fx}=rig(),model=heavy?createBastion(false):createVanguardDisplayMech();
  if('update' in model)model.update(1);
  scene.add(model.root);model.root.visible=true;model.root.position.set(5,0,2);
  const before=model.pelvis.position.clone(),materials=new Set(),paint=new Map<T.Material,string>();
  model.root.traverse(o=>{if(o instanceof T.Mesh){materials.add(o.material);if(o.material.color)paint.set(o.material,o.material.color.getHexString());}});
  crash.start([model.root],model.root.position,0,1,heavy,0,model);
  crash.update(.38);
  expect(fx.jointSparks).not.toHaveBeenCalled();
  const contact=heavy?1.53*.51:1.28*.51;
  crash.update(contact-.38+.005);
  expect(fx.jointSparks).toHaveBeenCalledOnce();
  const knee=crash.root.getObjectByName('loss-knee-0')!.getWorldPosition(new T.Vector3());
  expect(fx.jointSparks.mock.calls[0][0].distanceTo(knee)).toBeLessThan(.001);
  crash.update(1.08-contact-.005);
  const point=(name:string)=>crash.root.getObjectByName(name)!.getWorldPosition(new T.Vector3());
  const left=point('loss-knee-0'),right=point('loss-knee-1'),foot=point('loss-foot-1');
  expect(crash.phase).toBe('disable');expect(fx.burst).toHaveBeenCalledTimes(1);
  expect(left.y).toBeGreaterThan(.1);expect(left.y).toBeLessThan(.62);
  expect(right.y-left.y).toBeGreaterThan(.89);expect(foot.y).toBeLessThan(.42);
  expect(crash.root.position.distanceTo(model.root.position)).toBeLessThan(.001);
  expect(model.pelvis.position.equals(before)).toBe(true);
  crash.update(.55);expect(crash.phase).toBe('debris');
  expect(crash.root.children.length).toBeGreaterThan(4);
  const survivors=new Set();
  crash.root.traverse(o=>{if(o instanceof T.Mesh)survivors.add(o.material);});
  expect(survivors.size).toBeGreaterThan(3);
  expect([...survivors].some(m=>materials.has(m))).toBe(true);
  // There is no second detonation or attached flame after the panels settle.
  crash.update(.9);crash.update(.68);
  expect(fx.jointSparks).toHaveBeenCalledOnce();
  expect(fx.burst.mock.calls.map(call=>call[1])).toEqual([false,true]);
  expect(fx.lossPulse.mock.calls.map(call=>call[1])).toEqual([false,true]);
  expect(fx.heroSmoke).not.toHaveBeenCalled();
  for(const [mat,color] of paint)expect((mat as T.MeshStandardMaterial).color.getHexString()).toBe(color);
  crash.dispose();
 });
 it('separates the two brief accents without additional terrain or damage events',()=>{
  const scene=new T.Scene(),fx=new BattleFX(scene);
  const impact=vi.fn(),ground=vi.fn();
  fx.onStructureImpact=impact;fx.onGroundDisturbance=ground;
  const p=new T.Vector3(0,2,0),direction=new T.Vector3(1,0,0);
  const advance=(frames:number)=>{for(let i=0;i<frames;i++)fx.update(1/60);};
  fx.lossPulse(p,false,direction);
  const first=fx.counts.particles;expect(first).toBeGreaterThan(3);
  advance(25);expect(fx.counts.particles).toBe(0);
  advance(20);expect(fx.counts.clouds).toBe(0);
  fx.lossPulse(p,true,direction);expect(fx.counts.particles).toBeGreaterThan(first);
  advance(80);expect(scene.children).toHaveLength(0);
  expect(impact).not.toHaveBeenCalled();expect(ground).not.toHaveBeenCalled();
  for(let i=0;i<30;i++)fx.lossPulse(p,true,direction);
  expect(fx.counts.clouds).toBeLessThanOrEqual(72);
  expect(fx.counts.particles).toBeLessThanOrEqual(180);
  fx.clear();expect(scene.children).toHaveLength(0);
 });
 it('cancels an unfinished crash on reset',()=>{
  const {crash,scene,model,fx}=rig();crash.start([model],model.position,0,1,false,0);
  crash.update(.1);crash.clear();crash.update(2);
  expect(scene.children).toEqual([model]);expect(fx.burst).toHaveBeenCalledTimes(1);
 });
 it('issues one event per lethal hit in an exchange and keeps the seven second respawn',()=>{
  const scene=new T.Scene(),combat=new Combat(scene),rival=new Rival(scene),match=new Match();
  combat.rival=rival;const down=vi.fn();combat.onHeroDown=down;
  combat.beginExchange();
  for(let i=0;i<2;i++){combat.damagePlayer(999,true);combat.damageEnemy(rival,999);}
  expect(down).not.toHaveBeenCalled();combat.resolveExchange();
  expect(down.mock.calls).toEqual([['player'],['rival']]);
  expect(combat.rivalKills).toBe(1);expect(rival.kills).toBe(1);
  expect(match.tickRespawn(.01,false)).toBe(false);
  expect(match.respawn).toBe(7);expect(match.tickRespawn(RESPAWN_SECONDS,false)).toBe(true);
  expect(match.deaths).toBe(1);
 });
});
