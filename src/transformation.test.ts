import {describe,it,expect} from 'vitest';
import * as T from 'three';
import {createAircraft,poseAircraft} from './vehicle';
import {createMech,poseMech} from './mech';
import {TransformationRig} from './transformation';
import {refine} from './astra/refine';
import {refitFlightR4} from './astra/flight';
import {refitFlightR5} from './astra/flight-r5';
import {refitFlightR6,refitFlightR7} from './astra/flight-r6';
describe('Vanguard mechanical transformation bridge',()=>{
 it('keeps exact endpoints and independent hardware paths, reversibly, for both teams',()=>{for(const enemy of [false,true]){
 const parent=new T.Group(),plane=createAircraft(enemy),mech=createMech(enemy);parent.add(plane,mech.root);
 const rig=new TransformationRig(plane,mech,parent),cargo=new T.Group();plane.add(cargo);
 function sample(f:number){poseAircraft(plane,f,0,0);poseMech(mech,0,0,f,null);rig.update(f);parent.updateMatrixWorld(true);}
 sample(0);expect(plane.visible).toBe(true);expect(mech.root.visible).toBe(false);expect(rig.root.visible).toBe(false);expect(plane.children.every(c=>c.visible)).toBe(true);
 for(const f of [.02,.15,.30,.45,.6,.75,.9,.98]){
 sample(f);expect(rig.root.visible).toBe(true);expect(mech.root.visible).toBe(false);expect(cargo.visible).toBe(true);
 expect(plane.visible).toBe(f<.58);expect(plane.children.filter(c=>c!==cargo).every(c=>!c.visible)).toBe(true);
 for(const name of ['magazine-0','magazine-1','engine-0','engine-1']){const p=rig.parts.find(p=>p.name===name)!;expect(p.left?.root.visible).toBe(true);expect(p.right).toBeUndefined();}
 for(const p of rig.parts)for(const shell of [p.left,p.right])if(shell?.root.visible){expect(shell.root.matrixWorld.elements.every(Number.isFinite)).toBe(true);expect(shell.root.scale.length()).toBeGreaterThan(0);}
 expect(rig.root.children.filter(c=>c.visible).length).toBeGreaterThan(5);
 }
 sample(1);expect(mech.root.visible).toBe(true);expect(plane.visible).toBe(false);expect(rig.root.visible).toBe(false);expect(mech.root.scale.toArray()).toEqual([1,1,1]);expect(plane.scale.toArray()).toEqual([1,1,1]);
 sample(.5);const before=rig.root.children.map(c=>c.matrixWorld.toArray());sample(.2);sample(.5);const after=rig.root.children.map(c=>c.matrixWorld.toArray());for(let i=0;i<before.length;i++)for(let k=0;k<16;k++)expect(after[i][k]).toBeCloseTo(before[i][k],4);
 rig.update(.5,false);expect(rig.root.visible).toBe(false);expect(plane.visible).toBe(false);expect(mech.root.visible).toBe(false);sample(0);expect(plane.visible).toBe(true);
 }});
 it('places the shared magazine at the actual source and destination anchors and shares mesh geometry',()=>{const parent=new T.Group(),plane=createAircraft(),mech=createMech();parent.add(plane,mech.root);const rig=new TransformationRig(plane,mech,parent);poseMech(mech,0,0,1,null);rig.update(.02);const p=rig.parts.find(p=>p.name==='magazine-0')!;expect(p.left!.root.position.distanceTo(p.a.getWorldPosition(new T.Vector3()))).toBeLessThan(.001);rig.update(.98);expect(p.left!.root.position.distanceTo(p.b.getWorldPosition(new T.Vector3()))).toBeLessThan(.001);const src=p.a.getObjectByName('hatch-identification') as T.Mesh,copy=p.left!.root.getObjectByName('hatch-identification') as T.Mesh;expect(copy.geometry).toBe(src.geometry);expect(copy.material).toBe(src.material);});
});

it('retains one recognizable original nose through the fold, then seats it nose-down with the canopy facing aft',()=>{for(const enemy of [false,true]){const parent=new T.Group(),plane=createAircraft(enemy),mech=createMech(enemy);parent.add(plane,mech.root);const rig=new TransformationRig(plane,mech,parent),p=rig.parts.find(p=>p.name==='nose-cockpit')!;expect(p.mode).toBe('shared');expect(p.right).toBeUndefined();expect(rig.stowedNose.parent).toBe(mech.body);const original=p.a.getObjectByName('smoked-canopy-glass') as T.Mesh,stowed=rig.stowedNose.getObjectByName('smoked-canopy-glass') as T.Mesh,bridge=p.left!.root.getObjectByName('smoked-canopy-glass') as T.Mesh;expect(stowed.geometry).toBe(original.geometry);expect(bridge.geometry).toBe(original.geometry);expect(stowed.material).toBe(original.material);expect(rig.parts.find(p=>p.name==='torso')!.right!.root.getObjectByName('stowed-nose-cockpit')).toBeUndefined();const down=new T.Vector3(0,0,1).applyQuaternion(rig.stowedNose.quaternion),aft=new T.Vector3(0,1,0).applyQuaternion(rig.stowedNose.quaternion);expect(down.y).toBeLessThan(-.999);expect(aft.z).toBeLessThan(-.999);const localBounds=new T.Box3().setFromObject(rig.stowedNose);expect(localBounds.isEmpty()).toBe(false);for(const f of [.02,.12,.3,.46,.65,.90,.98]){poseAircraft(plane,f,0,0);poseMech(mech,0,0,f,null);rig.update(f);expect(p.left!.root.visible).toBe(true);expect(p.left!.root.scale.x).toBeGreaterThanOrEqual(.459);expect(mech.root.visible).toBe(false);if(f===.46){const dir=new T.Vector3(0,0,1).applyQuaternion(p.left!.root.quaternion);expect(dir.z).toBeLessThan(-.3);}}parent.updateMatrixWorld(true);expect(p.left!.root.position.distanceTo(rig.stowedNose.getWorldPosition(new T.Vector3()))).toBeLessThan(.001);expect(p.left!.root.quaternion.angleTo(rig.stowedNose.getWorldQuaternion(new T.Quaternion()))).toBeLessThan(.001);rig.update(1);expect(mech.root.visible&&rig.stowedNose.visible).toBe(true);expect(rig.root.visible).toBe(false);rig.update(0);expect(plane.visible).toBe(true);expect(mech.root.visible).toBe(false);}});

it.each(['astra-r2','astra-r3','astra-r4','astra-r5','astra-r6','astra-r7'] as const)('%s aircraft transforms reversibly with the accepted Astra humanoid and unchanged equipment anchors',style=>{
 const parent=new T.Group(),plane=style==='astra-r7'?refitFlightR7(createAircraft()):style==='astra-r6'?refitFlightR6(createAircraft()):style==='astra-r5'?refitFlightR5(createAircraft()):style==='astra-r4'?refitFlightR4(createAircraft(false,'astra')):createAircraft(false,style),mech=refine(createMech(),false);
 parent.add(plane,mech.root);const rig=new TransformationRig(plane,mech,parent);
 for(const form of [0,.15,.38,.62,.9,1,.8,.45,.12,0,1]){
  poseAircraft(plane,form,0,0);poseMech(mech,0,0,form,null);rig.update(form);parent.updateMatrixWorld(true);
  expect(mech.root.visible).toBe(form===1);
  expect(rig.root.visible).toBe(form>0&&form<1);
  expect(rig.parts.every(p=>[p.left,p.right].every(s=>!s||s.root.matrixWorld.elements.every(Number.isFinite)))).toBe(true);
 }
 expect(rig.stowedNose.visible).toBe(true);
});
