import {describe,it,expect} from 'vitest';
import * as T from 'three';
import {createAircraft,poseAircraft,aircraftInspectionHalf,aircraftMissileOffset,type FlightRig} from './vehicle';
import {refitFlightR4} from './astra/flight';
import {refitFlightR5} from './astra/flight-r5';
import {refitFlightR6,refitFlightR7} from './astra/flight-r6';
describe('Vanguard interceptor airframe',()=>{
 it('keeps bilateral functional pivots, two enclosed shoulder magazines and finite economical geometry',()=>{for(const enemy of [false,true]){const g=createAircraft(enemy),r=g.userData.flightRig as FlightRig;poseAircraft(g,0,0,0);expect(r.nose.children).toContain(r.canopy);for(const pair of [r.wings,r.pods,r.fins,r.foldedArms,r.tailplanes,r.missileRacks]){expect(pair).toHaveLength(2);expect(pair[0].position.x).toBeCloseTo(-pair[1].position.x);}expect(r.missileMounts).toHaveLength(2);for(const rack of r.missileRacks){expect(r.missileMounts.filter(m=>m.parent===rack)).toHaveLength(1);expect(rack.getObjectByName('armored-magazine-hatch')).toBeDefined();expect(rack.getObjectByName('missile-store-0')).toBeUndefined();}let meshes=0,triangles=0;g.traverse(o=>{if(o instanceof T.Mesh){meshes++;if(Array.isArray(o.material))expect(o.geometry.groups.length).toBeLessThanOrEqual(2);const p=o.geometry.attributes.position;expect(p.array.every((v:number)=>Number.isFinite(v))).toBe(true);triangles+=(o.geometry.index?.count??p.count)/3;}});expect(meshes).toBeLessThan(105);expect(triangles).toBeLessThan(8500);const hull=new T.Box3();g.updateMatrixWorld(true);g.traverse(o=>{if(o instanceof T.Mesh&&!r.plumes.includes(o)){o.geometry.computeBoundingBox();hull.union(o.geometry.boundingBox!.clone().applyMatrix4(o.matrixWorld));}});const size=hull.getSize(new T.Vector3());expect(size.z).toBeGreaterThan(size.x);expect(aircraftInspectionHalf(g,1)).toBeGreaterThan(Math.max(size.x,size.z)/2);expect(aircraftInspectionHalf(g,.6)).toBeGreaterThan(aircraftInspectionHalf(g,1));}});
 it('matches visual launch offset to the center magazine and rotates with heading',()=>{const g=createAircraft(),r=g.userData.flightRig as FlightRig;for(const side of [-1,1]){const mount=r.missileMounts[side===-1?0:1],o=aircraftMissileOffset(side,0);expect(o.distanceTo(mount.getWorldPosition(new T.Vector3()))).toBeLessThan(.001);expect(aircraftMissileOffset(side,Math.PI/2).distanceTo(o.clone().applyAxisAngle(new T.Vector3(0,1,0),Math.PI/2))).toBeLessThan(.001);}});
 it('folds independently and reverses without cumulative transform or plume leakage',()=>{const g=createAircraft(),r=g.userData.flightRig as FlightRig;poseAircraft(g,0,12,0);const base=r.wings[0].rotation.clone(),fin=r.fins[0].rotation.clone(),rack=r.missileRacks[0].rotation.clone();poseAircraft(g,.6,12,0);expect(r.wings[0].rotation.y).not.toBe(base.y);expect(r.nose.rotation.x).toBeLessThan(0);expect(r.foldedArms[0].rotation.x).toBeLessThan(0);expect(r.missileRacks[0].rotation.equals(rack)).toBe(false);expect(r.plumes.every(p=>!p.visible)).toBe(true);poseAircraft(g,0,12,0);expect(r.wings[0].rotation.equals(base)).toBe(true);expect(r.fins[0].rotation.equals(fin)).toBe(true);expect(r.missileRacks[0].rotation.equals(rack)).toBe(true);expect(r.plumes.every(p=>p.visible)).toBe(true);});
});

it('keeps the exhaust base at the nozzle while the plume scales with throttle and folding',()=>{for(const enemy of [false,true]){const g=createAircraft(enemy),r=g.userData.flightRig as FlightRig;for(const [form,speed,engine] of [[0,0,false],[0,18,false],[0,24,true],[.3,8,false]] as const){poseAircraft(g,form,speed,123,engine);for(const plume of r.plumes){expect(plume.position.z+.725*plume.scale.y).toBeCloseTo(-2.15,5);expect(plume.parent).toBe(r.pods[r.plumes.indexOf(plume)]);}}}});

it('keeps an independently mounted armored magazine with a distinct hatch and saddle',()=>{for(const enemy of [false,true]){const g=createAircraft(enemy),r=g.userData.flightRig as FlightRig;for(const rack of r.missileRacks){const saddle=rack.getObjectByName('pack-mounting-saddle'),hatch=rack.getObjectByName('armored-magazine-hatch');expect(saddle?.parent).toBe(rack);expect(hatch?.parent).toBe(rack);expect(hatch!.children.length).toBeGreaterThan(1);expect(hatch!.position.y).toBeGreaterThan(.3);}}});

it('adds batched surface markings and a real translucent canopy over an opaque cockpit',()=>{for(const enemy of [false,true]){const g=createAircraft(enemy),r=g.userData.flightRig as FlightRig;const glass=r.canopy.getObjectByName('smoked-canopy-glass') as T.Mesh;expect(glass.material).toBeInstanceOf(T.MeshPhysicalMaterial);const m=glass.material as T.MeshPhysicalMaterial;expect(m.transparent).toBe(true);expect(m.opacity).toBeGreaterThan(.5);expect(m.opacity).toBeLessThan(1);expect(m.depthWrite).toBe(false);expect(glass.castShadow).toBe(false);expect(r.canopy.getObjectByName('cockpit-interior')).toBeDefined();for(const name of ['dorsal-panel-lines-and-insignia','wing-panel-lines-and-stripes','hatch-identification','engine-access-panels','canopy-frame']){const detail=g.getObjectByName(name) as T.Mesh;expect(detail).toBeInstanceOf(T.Mesh);expect(detail.parent).toBeInstanceOf(T.Mesh);expect(detail.geometry.attributes.position.count).toBeGreaterThan(0);expect(detail.geometry.attributes.color.count).toBe(detail.geometry.attributes.position.count);expect(detail.castShadow).toBe(false);}}});

it('keeps canopy framing dark and leaves reflections to the physical glass material',()=>{for(const enemy of [false,true]){const g=createAircraft(enemy),frame=g.getObjectByName('canopy-frame') as T.Mesh;const c=frame.geometry.attributes.color,expected=new T.Color(0x243744);expect(c.count).toBeGreaterThan(0);for(let i=0;i<c.count;i++){expect(c.getX(i)).toBeCloseTo(expected.r,5);expect(c.getY(i)).toBeCloseTo(expected.g,5);expect(c.getZ(i)).toBeCloseTo(expected.b,5);}expect(g.getObjectByName('canopy-frame-and-reflection')).toBeUndefined();}});

// Astra is an isolated flight skin; pivots, equipment and folding remain identical.
it('changes the candidate airframe geometry without moving shared transformation and launch frames',()=>{
 const a=createAircraft(),b=createAircraft(false,'astra'),ra=a.userData.flightRig as FlightRig,rb=b.userData.flightRig as FlightRig;
 expect(a.userData.airframeStyle).toBe('legacy');expect(b.userData.airframeStyle).toBe('astra');
 expect(createAircraft(true,'astra').userData.airframeStyle).toBe('legacy');
 const shell=(g:T.Group)=>g.children.find(o=>o instanceof T.Mesh) as T.Mesh;
 expect(Array.from(shell(ra.nose).geometry.attributes.position.array)).not.toEqual(Array.from(shell(rb.nose).geometry.attributes.position.array));
 expect(Array.from(shell(ra.fuselage).geometry.attributes.position.array)).not.toEqual(Array.from(shell(rb.fuselage).geometry.attributes.position.array));
 for(const form of [0,.15,.5,.9,1,0]){
  poseAircraft(a,form,16,100);poseAircraft(b,form,16,100);
  for(const key of ['wings','pods','fins','tailplanes','foldedArms','missileMounts','missileRacks'] as const)for(let i=0;i<2;i++){
   expect(ra[key][i].position.distanceTo(rb[key][i].position)).toBeLessThan(1e-8);
   expect(ra[key][i].quaternion.angleTo(rb[key][i].quaternion)).toBeLessThan(1e-7);
  }
  expect(ra.nose.quaternion.angleTo(rb.nose.quaternion)).toBeLessThan(1e-7);
  expect(ra.plumes.map(p=>p.visible)).toEqual(rb.plumes.map(p=>p.visible));
 }
 let triangles=0,meshes=0;b.traverse(o=>{if(o instanceof T.Mesh){meshes++;const p=o.geometry.attributes.position;expect(p.array.every(Number.isFinite)).toBe(true);triangles+=(o.geometry.index?.count??p.count)/3;}});
 expect(meshes).toBeLessThan(105);expect(triangles).toBeLessThan(8500);
});

it('R2 rebuilds the flight silhouette while preserving the shared launch and nozzle axes',()=>{
 const a=createAircraft(),b=createAircraft(false,'astra-r2'),ra=a.userData.flightRig as FlightRig,rb=b.userData.flightRig as FlightRig;
 expect(b.userData.airframeStyle).toBe('astra-r2');
 expect(createAircraft(true,'astra-r2').userData.airframeStyle).toBe('legacy');
 expect(b.getObjectByName('r2-calf-dorsal-shell')).toBeDefined();
 for(const [i,pod] of rb.pods.entries()){
  expect(pod.children.filter(x=>x.name==='r2-calf-armor')).toHaveLength(2);
  expect(pod.getObjectByName('main-engine-nozzle')!.position.equals(ra.pods[i].getObjectByName('main-engine-nozzle')!.position)).toBe(true);
  expect(rb.missileMounts[i].getWorldPosition(new T.Vector3()).distanceTo(aircraftMissileOffset(i===0?-1:1,0))).toBeLessThan(.001);
  expect(rb.fins[i].position.equals(ra.fins[i].position)).toBe(true);
  expect(new T.Box3().setFromObject(rb.fins[i]).getSize(new T.Vector3()).y).toBeGreaterThan(new T.Box3().setFromObject(ra.fins[i]).getSize(new T.Vector3()).y*1.15);
 }
 for(const f of [0,.15,.5,.9,1,0]){
  poseAircraft(a,f,15,100);poseAircraft(b,f,15,100);
  for(const key of ['wings','pods','fins','tailplanes','foldedArms','missileMounts','missileRacks'] as const)for(let i=0;i<2;i++){
   expect(ra[key][i].position.distanceTo(rb[key][i].position)).toBeLessThan(1e-8);
   expect(ra[key][i].quaternion.angleTo(rb[key][i].quaternion)).toBeLessThan(1e-7);
  }
 }
 let triangles=0,meshes=0;b.traverse(o=>{if(o instanceof T.Mesh){meshes++;const p=o.geometry.attributes.position;expect(p.array.every(Number.isFinite)).toBe(true);triangles+=(o.geometry.index?.count??p.count)/3;}});
 expect(meshes).toBeLessThan(120);expect(triangles).toBeLessThan(10500);
});

it('R3 has a raised structural crown, distinct calf shells and recessed magazine faces, with original launch frames',()=>{
 const a=createAircraft(),b=createAircraft(false,'astra-r3'),ra=a.userData.flightRig as FlightRig,rb=b.userData.flightRig as FlightRig;
 expect(b.userData.airframeStyle).toBe('astra-r3');expect(createAircraft(true,'astra-r3').userData.airframeStyle).toBe('legacy');
 const crown=b.getObjectByName('r3-raised-dorsal-hull') as T.Mesh;
 const pos=crown.geometry.attributes.position;let top=0;for(let i=0;i<pos.count;i++)top=Math.max(top,pos.getY(i));expect(top).toBeGreaterThan(.7);
 expect(b.getObjectByName('r3-continuous-forebody')).toBeDefined();
 for(let i=0;i<2;i++){expect(rb.pods[i].getObjectByName('r3-sculpted-calf-nacelle')).toBeDefined();expect(rb.missileRacks[i].getObjectByName('r3-magazine-recess')).toBeDefined();expect(rb.missileMounts[i].getWorldPosition(new T.Vector3()).distanceTo(aircraftMissileOffset(i===0?-1:1,0))).toBeLessThan(.001);}
 for(const form of [0,.15,.5,.9,1,0]){poseAircraft(a,form,16,100);poseAircraft(b,form,16,100);for(const key of ['wings','pods','fins','tailplanes','foldedArms','missileMounts','missileRacks'] as const)for(let i=0;i<2;i++){expect(ra[key][i].position.distanceTo(rb[key][i].position)).toBeLessThan(1e-8);expect(ra[key][i].quaternion.angleTo(rb[key][i].quaternion)).toBeLessThan(1e-7);}}
 let tris=0,meshes=0;b.traverse(o=>{if(o instanceof T.Mesh){meshes++;const pos=o.geometry.attributes.position;expect(pos.array.every(Number.isFinite)).toBe(true);tris+=(o.geometry.index?.count??pos.count)/3;}});
 expect(meshes).toBeLessThan(120);expect(tris).toBeLessThan(11500);
});

it('R4 actually reuses Astra vertex-color batches, preserves R1 anchors and economical geometry',()=>{
 const a=createAircraft(false,'astra'),b=refitFlightR4(createAircraft(false,'astra')),ra=a.userData.flightRig as FlightRig,rb=b.userData.flightRig as FlightRig;
 expect(b.userData.airframeStyle).toBe('astra-r4');
 for(const n of ['r4-axial-airframe','r4-axial-forebody','r4-axial-calf','r4-axial-magazine'])expect(b.getObjectByName(n)).toBeDefined();
 for(const group of [rb.fuselage,rb.nose,...rb.pods,...rb.wings,...rb.missileRacks]){let batches=0;group.traverse(o=>{if(o instanceof T.Mesh&&o.name.startsWith('astra-')){batches++;expect(o.geometry.attributes.color.count).toBe(o.geometry.attributes.position.count);expect(o.geometry.attributes.normal.array.every(Number.isFinite)).toBe(true);}});expect(batches).toBeGreaterThan(0);}
 for(const form of [0,.15,.5,.9,1,0]){poseAircraft(a,form,12,100);poseAircraft(b,form,12,100);for(const key of ['wings','pods','fins','tailplanes','foldedArms','missileMounts','missileRacks'] as const)for(let i=0;i<2;i++){expect(ra[key][i].position.distanceTo(rb[key][i].position)).toBeLessThan(1e-8);expect(ra[key][i].quaternion.angleTo(rb[key][i].quaternion)).toBeLessThan(1e-7);}}
 b.updateMatrixWorld(true);
 for(let i=0;i<2;i++)expect(rb.missileMounts[i].getWorldPosition(new T.Vector3()).distanceTo(aircraftMissileOffset(i===0?-1:1,0))).toBeLessThan(.001);
 let tris=0,meshes=0;b.traverse(o=>{if(o instanceof T.Mesh){meshes++;const pos=o.geometry.attributes.position;expect(pos.array.every(Number.isFinite)).toBe(true);tris+=(o.geometry.index?.count??pos.count)/3;}});
 expect(meshes).toBeLessThan(100);expect(tris).toBeLessThan(15000);
 expect(rb.inspectionRadius).toBeGreaterThan(3);expect(rb.inspectionRadius).toBeLessThan(ra.inspectionRadius*1.12);
});

it('R4 wing recognition stripes face the dorsal camera on both mirrored wings',()=>{
 const plane=refitFlightR4(createAircraft(false,'astra')),r=plane.userData.flightRig as FlightRig;
 poseAircraft(plane,0,0,0);plane.updateMatrixWorld(true);
 for(let i=0;i<2;i++){
  const s=i===0?-1:1,point=r.wings[i].localToWorld(new T.Vector3(s*(1.23+.46*.43),4,-1.15-.29*.43));
  const ray=new T.Raycaster(point,new T.Vector3(0,-1,0));const hit=ray.intersectObject(r.wings[i],true)[0];
  expect(hit).toBeDefined();const mesh=hit.object as T.Mesh,colors=mesh.geometry.attributes.color;expect(colors).toBeDefined();
  const c=new T.Color().fromBufferAttribute(colors,hit.face!.a),red=new T.Color(0xc9323d);expect(c.r).toBeCloseTo(red.r,3);expect(c.g).toBeCloseTo(red.g,3);expect(c.b).toBeCloseTo(red.b,3);
 }
});

it('R5 preserves exact legacy nose, wings, tail and canopy geometry and all flight pivots',()=>{
 const a=createAircraft(),b=createAircraft(),r=b.userData.flightRig as FlightRig,old=a.userData.flightRig as FlightRig;
 const protectedParts=[r.nose,...r.wings,...r.fins,...r.tailplanes];
 const geometries=protectedParts.map(g=>{const out:T.BufferGeometry[]=[];g.traverse(o=>{if(o instanceof T.Mesh)out.push(o.geometry);});return out;});
 refitFlightR5(b);expect(b.userData.airframeStyle).toBe('astra-r5');
 for(let i=0;i<protectedParts.length;i++){const out:T.BufferGeometry[]=[];protectedParts[i].traverse(o=>{if(o instanceof T.Mesh)out.push(o.geometry);});expect(out).toEqual(geometries[i]);}
 for(const f of [0,.2,.5,.9,1,0]){poseAircraft(a,f,12,100);poseAircraft(b,f,12,100);for(const key of ['wings','pods','fins','tailplanes','foldedArms','missileMounts','missileRacks'] as const)for(let i=0;i<2;i++){expect(old[key][i].position.distanceTo(r[key][i].position)).toBeLessThan(1e-8);expect(old[key][i].quaternion.angleTo(r[key][i].quaternion)).toBeLessThan(1e-7);}}
 expect(r.inspectionRadius).toBeCloseTo(old.inspectionRadius,1);
 for(const pair of [r.pods,r.missileRacks])for(const g of pair){let batches=0;g.traverse(o=>{if(o instanceof T.Mesh&&o.name.startsWith('astra-')){batches++;expect(o.geometry.attributes.position.array.every(Number.isFinite)).toBe(true);}});expect(batches).toBeGreaterThan(0);}
 let triangles=0;b.traverse(o=>{if(o instanceof T.Mesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});expect(triangles).toBeLessThan(14000);
});

it.each(['hull','engine','magazine','combined'] as const)('R6 %s retains the accepted planform and launch axes',study=>{
 const a=createAircraft(),b=createAircraft(),r=b.userData.flightRig as FlightRig,old=a.userData.flightRig as FlightRig;
 const parts=[r.nose,...r.wings,...r.fins,...r.tailplanes];
 const geometry=parts.map(g=>{const out:T.BufferGeometry[]=[];g.traverse(o=>{if(o instanceof T.Mesh)out.push(o.geometry);});return out;});
 refitFlightR6(b,study);expect(b.userData.r6Study).toBe(study);
 for(let i=0;i<parts.length;i++){const out:T.BufferGeometry[]=[];parts[i].traverse(o=>{if(o instanceof T.Mesh)out.push(o.geometry);});expect(out).toEqual(geometry[i]);}
 for(const f of [0,.2,.5,.9,1,0]){poseAircraft(a,f,12,100);poseAircraft(b,f,12,100);for(const key of ['wings','pods','fins','tailplanes','foldedArms','missileMounts','missileRacks'] as const)for(let i=0;i<2;i++){expect(old[key][i].position.distanceTo(r[key][i].position)).toBeLessThan(1e-8);expect(old[key][i].quaternion.angleTo(r[key][i].quaternion)).toBeLessThan(1e-7);}}
 let tris=0;b.traverse(o=>{if(o instanceof T.Mesh){const pos=o.geometry.attributes.position;expect(pos.array.every(Number.isFinite)).toBe(true);tris+=(o.geometry.index?.count??pos.count)/3;}});expect(tris).toBeLessThan(14000);
 expect(r.inspectionRadius).toBeCloseTo(old.inspectionRadius,1);
});

it('R7 restores surface details on the R6 hull and engines without replacing their primary geometry',()=>{
 const a=refitFlightR6(createAircraft()),b=refitFlightR7(createAircraft()),r=b.userData.flightRig as FlightRig;
 expect(b.userData.airframeStyle).toBe('astra-r7');
 for(const name of ['r6-structural-hull','r6-calf-shell']){
  const aMesh=a.getObjectByName(name)!.children[0] as T.Mesh,bMesh=b.getObjectByName(name)!.children[0] as T.Mesh;
  expect(Array.from(bMesh.geometry.attributes.position.array)).toEqual(Array.from(aMesh.geometry.attributes.position.array));
 }
 for(const name of ['r7-dorsal-panel-lines-and-markings','r7-engine-access-panels-and-markings','r7-pack-service-panels-and-markings']){
  const detail=b.getObjectByName(name)!;expect(detail.children.length).toBeGreaterThan(0);
  detail.traverse(o=>{if(o instanceof T.Mesh){expect(o.geometry.attributes.position.count).toBeGreaterThan(0);expect(o.geometry.attributes.position.array.every(Number.isFinite)).toBe(true);}});
 }
 b.updateMatrixWorld(true);
 for(const rack of r.missileRacks){
  const grille=rack.getObjectByName('r7-cooling-grille')!;
  expect(grille.userData.clearWidth).toBeGreaterThan(.47*.76);expect(grille.userData.slats).toBe(3);
  const box=new T.Box3().setFromObject(grille);expect(box.getSize(new T.Vector3()).x).toBeGreaterThan(.34);
  for(const y of [.005,.079,.153]){
   const z=1.065-.73*(y-.075)-.044;
   const point=rack.localToWorld(new T.Vector3(0,y+.21,z+.29)),end=rack.localToWorld(new T.Vector3(0,y,z));
   const ray=new T.Raycaster(point,end.sub(point).normalize());
   const hit=ray.intersectObject(rack,true)[0];expect(hit).toBeDefined();
   expect(hit.object.parent).toBe(grille);
  }
 }
 const old=a.userData.flightRig as FlightRig;
 for(const f of [0,.2,.5,.9,1,0]){poseAircraft(a,f,12,100);poseAircraft(b,f,12,100);for(const key of ['wings','pods','fins','tailplanes','foldedArms','missileMounts','missileRacks'] as const)for(let i=0;i<2;i++){expect(old[key][i].position.distanceTo(r[key][i].position)).toBeLessThan(1e-8);expect(old[key][i].quaternion.angleTo(r[key][i].quaternion)).toBeLessThan(1e-7);}}
 let tris=0;b.traverse(o=>{if(o instanceof T.Mesh)tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});expect(tris).toBeLessThan(17000);
});
