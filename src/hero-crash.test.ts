import * as T from 'three';
import {describe,it,expect,vi} from 'vitest';
import {HeroCrash} from './hero-crash';
import {Combat} from './combat';
import {Match,RESPAWN_SECONDS} from './match';
import {Rival} from './rival';

function rig(){
 const scene=new T.Scene(),model=new T.Group(),fx={burst:vi.fn(),heroImpact:vi.fn(),heroSmoke:vi.fn()};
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
  expect(crash.phase).toBe(y?'fall':'collapse');
  const start=crash.root.position.clone();
  crash.update(0);expect(crash.root.position.equals(start)).toBe(true);
  for(let i=0;i<19;i++)crash.update(.05);
  if(!y)expect(crash.phase).toBe(heavy?'collapse':'debris');
  for(let i=0;i<75;i++)crash.update(.05);
  expect(fx.heroImpact).toHaveBeenCalledOnce();expect(fx.heroSmoke).toHaveBeenCalled();
  expect(crash.active).toBe(false);expect(scene.children).toEqual([model]);
  crash.dispose();expect(disposed).not.toHaveBeenCalled();
 });
 it('cancels an unfinished crash on reset',()=>{
  const {crash,scene,model,fx}=rig();crash.start([model],model.position,0,1,false,0);
  crash.update(.1);crash.clear();crash.update(2);
  expect(scene.children).toEqual([model]);expect(fx.heroImpact).not.toHaveBeenCalled();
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
