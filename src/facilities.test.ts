import * as T from 'three';import {describe,it,expect} from 'vitest';import {createHQ,createOutpost,createSupplyPad,repairMark,createRepairStation,OUTPOST_BEACON_Y} from './facilities';import {HQ_X,LANES,walkable} from './map';import {hqRepairZone} from './operations';
describe('facility presentation',()=>{it('keeps mirrored HQs and outposts on authoritative map anchors',()=>{for(const enemy of [false,true]){const h=createHQ(enemy);expect(h.position.x).toBe(enemy?HQ_X:-HQ_X);expect(h.position.z).toBe(0);const b=new T.Box3().setFromObject(h);expect(b.max.y).toBeLessThan(5.4);expect(walkable(h.position.x,0)).toBe(false);const service=repairMark(enemy),bounds=new T.Box3().setFromObject(service);expect(service.position.x).toBe(enemy?HQ_X-5:-HQ_X+5);expect(bounds.min.x).toBeCloseTo(service.position.x-11,0);expect(bounds.max.x).toBeCloseTo(service.position.x+11,0);expect(bounds.min.z).toBeCloseTo(-12,0);expect(bounds.max.z).toBeCloseTo(12,0);expect(hqRepairZone(service.position.x,0,enemy?-1:1)).toBe(true);}for(const [i,z] of LANES.entries()){const p=createOutpost(i);expect(p.position.z).toBe(z);expect(walkable(0,z)).toBe(false);expect(new T.Box3().setFromObject(p).max.y).toBeLessThan(4.2);}});it('keeps independently mutable state plates and rings across roles',()=>{const a=createSupplyPad('tank'),b=createSupplyPad('repair');expect(a.plate.material).not.toBe(b.plate.material);expect(a.ring.material).not.toBe(b.ring.material);a.plate.material.color.setHex(0xff0000);expect(b.plate.material.color.getHex()).not.toBe(0xff0000);expect(new T.Box3().setFromObject(a.root).getSize(new T.Vector3()).x).toBeLessThan(5);});});
import {HQ_HULL,POST_HULLS,outlineContains,facilityBlocked} from './facility-layout';
import {homePads,frontPads} from './map';
import {world,terrainRibbon,roadSurface,advanceRiverFlow} from './world';
import {CHANNELS,FIELD_X,FIELD_Z} from './map';
describe('Warfield Art 2.0 geometry',()=>{
 it('batches each service boundary and keeps field fittings inside existing clearances',()=>{
  for(const enemy of [true,false]){
   const marks=repairMark(enemy),size=new T.Box3().setFromObject(marks).getSize(new T.Vector3());
   expect(marks.children).toHaveLength(1);
   expect(size.x).toBeCloseTo(22.12,2);expect(size.z).toBeCloseTo(24.12,2);
   expect(marks.children[0].castShadow).toBe(false);
   const live=createHQ(enemy,true);
   expect(live.children.length).toBeLessThan(14);
   expect(new T.Box3().setFromObject(live).max.y).toBeLessThan(5.4);
  }
  for(let i=0;i<3;i++){
   const post=createOutpost(i,true);
   expect(new T.Box3().setFromObject(post).max.y).toBeLessThan(OUTPOST_BEACON_Y[i]);
   expect(post.children.length).toBeLessThan(14);
  }
 });

 it('keeps the repair apron and beacon clearance and batches facility details',()=>{for(const dir of [-1,1] as const){const r=createRepairStation(dir);const b=new T.Box3().setFromObject(r);expect(b.max.y).toBeLessThan(2.42);expect(r.children.length).toBeLessThan(14);expect(b.min.x).toBeGreaterThanOrEqual(-3.21);expect(b.max.x).toBeLessThanOrEqual(3.21);}for(const enemy of [false,true])expect(createHQ(enemy).children.length).toBeLessThan(14);for(let i=0;i<3;i++)expect(createOutpost(i).children.length).toBeLessThan(14);});
 // This integration test also bakes the full 1024 x 704 field and peripheral
 // textures. Allow for CPU contention on shared CI workers.
 it('uses one connected terrain, one paving mesh, and recessed animated river surfaces',{timeout:15000},()=>{const scene=new T.Scene();const tick=world(scene,true);const water=scene.children.filter(o=>o.name==='river-surface') as T.Mesh<T.PlaneGeometry,T.MeshStandardMaterial>[],foam=scene.children.filter(o=>o.name==='river-foam') as T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>[],bridges=scene.children.filter(o=>o.name==='bridge-assembly');expect(water).toHaveLength(2);expect(foam).toHaveLength(2);expect(scene.children.filter(o=>o.name==='continuous-terrain')).toHaveLength(1);expect(scene.children.filter(o=>o.name==='unified-paving')).toHaveLength(1);expect(bridges.length).toBeLessThanOrEqual(6);for(const o of water){expect(o.geometry.attributes.color.count).toEqual(o.geometry.attributes.position.count);expect(new T.Box3().setFromObject(o).max.y).toBeLessThan(0);expect(CHANNELS).toContain(o.position.x);}const before=water[0].material.map!.offset.y,foamBefore=foam[0].material.map!.offset.y;tick(.1);expect(water[0].material.map!.offset.y).toBeGreaterThan(before);expect(foam[0].material.map!.offset.y).toBeGreaterThan(foamBefore);for(const z of LANES)for(const x of CHANNELS)expect(walkable(x,z)).toBe(true);});
 it('joins neighboring terrain quads exactly and produces one non-overlapping paving layer',()=>{const mat=new T.MeshBasicMaterial(),terrain=terrainRibbon(mat,mat),p=terrain.geometry.getAttribute('position');for(let i=4;i<p.count;i+=4){expect(p.getX(i)).toBe(p.getX(i-1));expect(p.getY(i)).toBe(p.getY(i-1));expect(p.getZ(i)).toBe(p.getZ(i-1));expect(p.getX(i+1)).toBe(p.getX(i-2));expect(p.getY(i+1)).toBe(p.getY(i-2));expect(p.getZ(i+1)).toBe(p.getZ(i-2));}const road=roadSurface([{x:0,z:0,w:6,d:2,material:0},{x:0,z:0,w:2,d:6,material:1}],[mat,mat]),v=road.geometry.getAttribute('position');let area=0;for(let i=0;i<v.count;i+=4){area+=(v.getX(i+2)-v.getX(i))*(v.getZ(i+2)-v.getZ(i));expect(v.getY(i)).toBeCloseTo(.086);}expect(area).toBeCloseTo(20);});
 it('uses role-specific beacon heights and distinct primary silhouettes',()=>{expect(OUTPOST_BEACON_Y[0]).toBeLessThan(OUTPOST_BEACON_Y[1]);expect(OUTPOST_BEACON_Y[1]).toBeLessThan(OUTPOST_BEACON_Y[2]);const bounds=[0,1,2].map(i=>new T.Box3().setFromObject(createOutpost(i)));expect(bounds[0].max.y).toBeLessThan(2.55);expect(bounds[1].max.y).toBeGreaterThan(3);expect(bounds[2].max.y).toBeGreaterThan(3.5);});
});

describe('Reference-driven actual footprint',()=>{
 it('has concave command and factory shapes, split barracks front and clustered arsenal',()=>{expect(outlineContains(HQ_HULL,0,4)).toBe(true);expect(outlineContains(HQ_HULL,3,4)).toBe(false);expect(outlineContains(POST_HULLS[0][0],0,2.15)).toBe(false);expect(outlineContains(POST_HULLS[1][0],0,1.7)).toBe(false);expect(POST_HULLS[2]).toHaveLength(4);expect(POST_HULLS[2].some(p=>outlineContains(p,1.7,-1.75))).toBe(false);});
 it('blocks extended solids and leaves intentional recesses and dispatch anchors clear',()=>{expect(walkable(2.3,-28)).toBe(false);expect(walkable(2.3,0)).toBe(false);expect(walkable(0,1.9)).toBe(true);expect(walkable(0,-28+2.05)).toBe(true);expect(walkable(1.6,28+.72)).toBe(false);for(const side of [-1,1]){expect(walkable(side*HQ_X,4.1)).toBe(false);expect(walkable(side*(HQ_X-4.0),3.2)).toBe(true);}for(const p of [...homePads,...frontPads])expect(walkable(p.x,p.z)).toBe(true);});
 it('keeps all substantial model vertices inside the collision hull plus margin',()=>{for(const battle of [false,true])for(const g of [createHQ(false,battle),createHQ(true,battle),...LANES.map((_,i)=>createOutpost(i,battle))]){g.updateMatrixWorld(true);let outside=0;g.traverse(o=>{if(!(o instanceof T.Mesh))return;const p=o.geometry.getAttribute('position');const v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(v.y>.26&&!facilityBlocked(v.x,v.z,HQ_X,LANES,.33))outside++;}});expect(outside,g.name).toBe(0);}});
});

import {peripheralGeometry,configureBattleLighting,militaryMaterial} from './render-style';
it('keeps exterior triangle interiors outside the whole playable rectangle',()=>{const g=peripheralGeometry(FIELD_X,FIELD_Z),p=g.getAttribute('position'),idx=g.index!;for(let i=0;i<idx.count;i+=3){const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2),x=(p.getX(a)+p.getX(b)+p.getX(c))/3,z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3;expect(Math.abs(x)>=FIELD_X||Math.abs(z)>=FIELD_Z).toBe(true);}g.dispose();const scene=new T.Scene();configureBattleLighting(scene);expect(scene.children.filter(o=>o instanceof T.DirectionalLight)).toHaveLength(1);expect(militaryMaterial(0x73848a,.1,.78).roughness).toBe(.78);});

import {defenseBarrierGeometry} from './warfield';
import {defenseWalls,defenseBlocked} from './warfield-layout';
describe('HQ approach depth stability',()=>{
 it('has a single non-overlapping exterior shell and painted top for every collision wall',()=>{
  for(const w of defenseWalls){
   const g=defenseBarrierGeometry([w]),p=g.getAttribute('position'),n=g.getAttribute('normal'),colors=g.getAttribute('color');
   g.computeBoundingBox();const b=g.boundingBox!;
   expect(b.min.x).toBeCloseTo(w.x-w.w/2,4);expect(b.max.x).toBeCloseTo(w.x+w.w/2,4);expect(b.min.z).toBeCloseTo(w.z-w.d/2,4);expect(b.max.z).toBeCloseTo(w.z+w.d/2,4);expect(b.max.y).toBeCloseTo(w.h,4);
   let topArea=0,sideArea=0;const v=new T.Vector3(),u=new T.Vector3(),a=new T.Vector3(),topColors=new Set<string>();
   for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i);v.fromBufferAttribute(p,i+1).sub(a);u.fromBufferAttribute(p,i+2).sub(a);const area=v.cross(u).length()/2;expect(area).toBeGreaterThan(1e-6);
    if(n.getY(i)>.99){expect(a.y).toBeCloseTo(w.h,4);topArea+=area;topColors.add([colors.getX(i),colors.getY(i),colors.getZ(i)].join(','));}
    else if(Math.abs(n.getY(i))<.01)sideArea+=area;
   }
   expect(topArea).toBeCloseTo(w.w*w.d,3);expect(sideArea).toBeCloseTo(2*(w.w+w.d)*(w.h-.012),3);expect(topColors.size).toBe(3);
   const mesh=new T.Mesh(g,new T.MeshBasicMaterial());mesh.updateMatrixWorld(true);
   for(const z of [-.41,-.22,.03,.27,.41]){const ray=new T.Raycaster(new T.Vector3(w.x+.071,w.h+4,w.z+w.d*z),new T.Vector3(0,-1,0));expect(ray.intersectObject(mesh).length).toBe(1);}
   for(const z of [-.29,.11,.32]){const ray=new T.Raycaster(new T.Vector3(w.x-4,.6,w.z+w.d*z),new T.Vector3(1,0,0));expect(ray.intersectObject(mesh).length).toBe(1);}
   expect(defenseBlocked(w.x,w.z,0)).toBe(true);g.dispose();mesh.material.dispose();
  }
 });
});
