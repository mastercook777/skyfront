import {describe,it,expect} from 'vitest';
import {createMech,poseMech,aimRifle,rifleMuzzle} from './mech';
import {createAircraft,type FlightRig} from './vehicle';
describe('ground propulsion visibility',()=>{
 it('keeps backpack and calf exhaust off during all normal locomotion and combat poses for both teams',()=>{
  for(const enemy of [false,true]){
   const m=createMech(enemy);
   for(const speed of [0,2,5,8,16])for(const form of [0,.5,1])for(const [aim,melee] of [[null,-1],[.4,-1],[.4,.35]] as [number|null,number][]){
    // Verify pose clears stale visible exhaust too.
    for(const jet of [...m.runJets,...m.legJets])jet.visible=true;
    poseMech(m,1.2,speed,form,aim,melee,8,.24,false);
    expect([...m.runJets,...m.legJets].every(j=>!j.visible)).toBe(true);
   }
  }
 });
});

it('keeps actual rifle held by default and saber drawn after melee',()=>{const m=createMech();poseMech(m,0,0,1,null);expect(m.gun.visible).toBe(true);expect(m.beam.visible).toBe(false);poseMech(m,0,0,1,0,-1,8,.24);expect(m.aimBlend).toBeGreaterThanOrEqual(.8);poseMech(m,0,0,1,0,.2);expect(m.beam.visible).toBe(true);expect(m.aimBlend).toBe(0);poseMech(m,0,0,1,null);expect(m.beam.visible).toBe(true);});

it('places reserved rear and calf exhaust axes back and down relative to their mounting part',()=>{const m=createMech();for(const jet of [...m.runJets,...m.legJets]){expect(jet.parent!.rotation.x).toBeLessThan(0);expect(jet.parent!.rotation.x).toBeGreaterThan(-Math.PI/2);expect(jet.visible).toBe(false);}});

it('keeps free hand diagonal and held hand neutral, then rotates for melee',()=>{const m=createMech();poseMech(m,0,0,1,null);expect(m.hands[0].rotation.y).toBeCloseTo(-.40);expect(m.hands[1].rotation.y).toBe(0);poseMech(m,0,0,1,.2,-1,8,.24);expect(m.hands[0].rotation.y).toBeCloseTo(-.40);poseMech(m,0,0,1,.2,.35);expect(m.hands[1].quaternion.length()).toBeCloseTo(1);});
it('preserves leg reach and a bilateral shoulder structure wider than the helmet',()=>{const m=createMech();expect(Math.abs(m.knees[0].position.y)+Math.abs(m.feet[0].position.y)).toBeCloseTo(2.99);expect(m.arms[1].position.x).toBeCloseTo(-m.arms[0].position.x);expect(m.arms[1].position.x-m.arms[0].position.x).toBeGreaterThan(m.head.scale.x*1.5);});

it('uses separate lower and upper leg lengths for the new profile',()=>{const m=createMech();expect(Math.abs(m.feet[0].position.y)/Math.abs(m.knees[0].position.y)).toBeGreaterThan(1.60);});

it('moves actual weapon meshes between named mounts; saber hilt stored on forearm',()=>{const m=createMech();const e=m.equipment;poseMech(m,0,0,1,null,-1,8,0,false,1/60,e);expect(m.gun.getWorldPosition(m.gun.position.clone()).distanceTo(m.rifleHand.getWorldPosition(m.gun.position.clone()))).toBeLessThan(.001);e.update(0,true,'saber');e.update(.36,true,'saber');poseMech(m,0,0,1,null,-1,8,0,false,1/60,e);expect(m.gun.getWorldPosition(m.gun.position.clone()).distanceTo(m.rifleRack.getWorldPosition(m.gun.position.clone()))).toBeLessThan(.001);expect(m.beam.visible).toBe(true);expect(m.blade.getWorldPosition(m.blade.position.clone()).distanceTo(m.saberHand.getWorldPosition(m.blade.position.clone()))).toBeLessThan(.001);});

it('renders a downward-outward guard and a bounded swept blade trail, then clears it',()=>{const m=createMech();poseMech(m,0,0,1,0,0);poseMech(m,0,0,1,null);const axis=m.blade.getWorldQuaternion(m.blade.quaternion.clone());const direction=m.blade.position.clone().set(0,-1,0).applyQuaternion(axis);expect(direction.x).toBeGreaterThan(.25);expect(direction.x).toBeLessThan(.55);expect(direction.y).toBeLessThan(-.5);for(const t of [.15,.2,.26,.32,.4,.5])poseMech(m,0,0,1,0,t);expect(m.bladeTrail.ribbon.visible).toBe(true);expect(m.bladeTrail.ribbon.geometry.drawRange.count).toBeLessThanOrEqual(54);poseMech(m,0,0,0,null);expect(m.bladeTrail.ribbon.visible).toBe(false);});

it('keeps both hands dynamic in actual held-weapon poses, with blade clearance and attached weapons',()=>{
 for(const enemy of [false,true])for(const held of ['rifle','saber'] as const){
  const m=createMech(enemy),e=m.equipment;e.held=held;
  for(const speed of [2.4,5.2,8]){
   const arm=[[] as number[],[] as number[]];
   for(let i=0;i<48;i++){
    poseMech(m,i*Math.PI/24,speed,1,null,-1,8,0,false,1/60,e);
    for(let k=0;k<2;k++)arm[k].push(m.arms[k].rotation.x);
    const obj=held==='rifle'?m.gun:m.blade,grip=held==='rifle'?m.rifleHand:m.saberHand;
    expect(obj.getWorldPosition(obj.position.clone()).distanceTo(grip.getWorldPosition(obj.position.clone()))).toBeLessThan(.001);
    if(held==='saber'){const tip=m.blade.localToWorld(m.blade.position.clone().set(0,-2.68,0));expect(tip.y).toBeGreaterThan(.10);}
   }
   for(const a of arm)expect(Math.max(...a)-Math.min(...a)).toBeGreaterThan(.075);
  }
 }
});

it('uses actual shot events for hero recoil, decays to rest, clears on flight',()=>{const m=createMech();poseMech(m,0,0,1,0,-1,8,.24,false,1/60,m.equipment,null);expect(m.recoil).toBe(0);poseMech(m,0,0,1,0,-1,8,.24,false,1/60,m.equipment,'heavyAutocannon');expect(m.recoil).toBeGreaterThan(.08);const kick=m.recoil;poseMech(m,0,0,1,0,-1,8,.2,false,.04,m.equipment,null);expect(m.recoil).toBeLessThan(kick);poseMech(m,0,0,1,0,-1,8,0,false,.25,m.equipment,null);expect(m.recoil).toBe(0);poseMech(m,0,0,1,0,-1,8,.24,false,.016,m.equipment,'heavyAutocannon');poseMech(m,0,0,0,null,-1,8,0,false,.016,m.equipment,null);expect(m.recoil).toBe(0);});

it('fades real blade history per vertex and clears the ribbon during transformation',()=>{const m=createMech();for(const t of [.21,.24,.28,.32,.37,.43])poseMech(m,0,0,1,0,t);const g=m.bladeTrail.ribbon.geometry,c=g.getAttribute('color');expect(c.itemSize).toBe(4);expect(g.drawRange.count).toBeGreaterThan(0);const alpha=Array.from({length:g.drawRange.count},(_,i)=>c.getW(i));expect(Math.max(...alpha)).toBeGreaterThan(.5);expect(Math.min(...alpha)).toBeLessThan(.18);poseMech(m,0,0,0,null);expect(m.bladeTrail.ribbon.visible).toBe(false);});
import * as T from 'three';
it('keeps the new surface detail attached to articulated armor and preserves folded flight wings',()=>{for(const enemy of [false,true]){const m=createMech(enemy);for(const name of ['helmet-crest-marking','thigh-service-seams','shin-armor-seams','forearm-access-panel','shoulder-serial-and-seam','folded-wing-seam']){const d=m.root.getObjectByName(name) as T.Mesh;expect(d).toBeInstanceOf(T.Mesh);expect(d.parent).toBeInstanceOf(T.Mesh);expect(d.geometry.attributes.position.count).toBeGreaterThan(0);expect(d.geometry.attributes.color.count).toBe(d.geometry.attributes.position.count);expect(d.castShadow).toBe(false);}if(!enemy)expect(m.root.getObjectByName('shoulder-wing-insignia')).toBeDefined();for(const w of m.wings)expect(w.getObjectByName('folded-flight-wing')).toBeDefined();for(const form of [0,.5,1]){poseMech(m,0,5,form,null);m.root.updateMatrixWorld(true);for(const w of m.wings)expect(w.getObjectByName('folded-flight-wing')!.matrixWorld.elements.every(Number.isFinite)).toBe(true);}}});

it('stands more upright with a clear folded-wing rest and opens wings during transition',()=>{for(const enemy of [false,true]){const m=createMech(enemy);poseMech(m,0,0,1,null);expect(m.knees.every(k=>k.rotation.x<.34)).toBe(true);expect(m.body.rotation.x).toBeLessThan(-.05);expect(m.wings.every(w=>Math.abs(w.rotation.z)>.25&&Math.abs(w.rotation.z)<.40)).toBe(true);for(const w of m.wings)expect(w.getObjectByName('flight-wing-hinge')).toBeDefined();poseMech(m,0,0,.4,null);expect(m.wings.every(w=>Math.abs(w.rotation.z)>.45)).toBe(true);poseMech(m,0,0,1,null);expect(m.wings.every(w=>Math.abs(w.rotation.z)>.25&&Math.abs(w.rotation.z)<.40)).toBe(true);}});

it('uses a shoulder-width planted idle stance and inward lifted free forearm',()=>{for(const enemy of [false,true]){const m=createMech(enemy);poseMech(m,0,0,1,null);m.root.updateMatrixWorld(true);const a=m.feet[0].getWorldPosition(new T.Vector3()),b=m.feet[1].getWorldPosition(new T.Vector3()),l=m.arms[0].getWorldPosition(new T.Vector3()),r=m.arms[1].getWorldPosition(new T.Vector3());const footSpan=Math.abs(a.x-b.x),shoulderSpan=Math.abs(l.x-r.x);expect(footSpan/shoulderSpan).toBeGreaterThan(.96);expect(footSpan/shoulderSpan).toBeLessThan(1.25);const elbow=m.elbows[0].getWorldPosition(new T.Vector3()),hand=m.hands[0].getWorldPosition(new T.Vector3());expect(hand.x).toBeGreaterThan(elbow.x+.015);expect(m.arms[0].rotation.z).toBeLessThan(-.25);expect(m.arms[1].rotation.z).toBeGreaterThan(.25);expect(Math.abs(a.y-.22)).toBeLessThan(.08);expect(Math.abs(b.y-.22)).toBeLessThan(.08);expect(m.elbows[0].rotation.x).toBeLessThan(-.32);expect(m.elbows[0].rotation.z).toBeGreaterThan(.35);for(const w of m.wings){const wing=w.getObjectByName('folded-flight-wing') as T.Mesh;wing.geometry.computeBoundingBox();expect(wing.geometry.boundingBox!.max.y-wing.geometry.boundingBox!.min.y).toBeGreaterThan(1.7);}poseMech(m,0,4,1,null);expect(m.elbows[0].rotation.z).toBeCloseTo(0);}});

it('preserves white broad wing skins on both faces, with colored edges and tip',()=>{const m=createMech();for(const w of m.wings){const wing=w.getObjectByName('folded-flight-wing') as T.Mesh;const geo=wing.geometry,p=geo.attributes.position,idx=geo.index;const bounds=new Map<number,{min:number;max:number}>();for(let k=0;k<p.count;k++){const y=p.getY(k),z=p.getZ(k),r=bounds.get(y);if(r){r.min=Math.min(r.min,z);r.max=Math.max(r.max,z);}else bounds.set(y,{min:z,max:z});}let front=0,rear=0,edge=0,tip=0;for(const group of geo.groups){for(let i=group.start;i<group.start+group.count;i+=3){const ks=[0,1,2].map(j=>idx?idx.getX(i+j):i+j);const ys=ks.map(k=>p.getY(k));if(Math.max(...ys)-Math.min(...ys)<1e-5)continue;const y=ys.reduce((a,b)=>a+b,0)/3;if(y<-1.3){expect(group.materialIndex).toBe(2);tip++;continue;}const onFace=(side:'min'|'max')=>ks.every(k=>Math.abs(p.getZ(k)-bounds.get(p.getY(k))![side])<1e-5);if(onFace('max')){expect(group.materialIndex).toBe(0);front++;}else if(onFace('min')){expect(group.materialIndex).toBe(0);rear++;}else if(group.materialIndex===1)edge++;}}expect(front).toBeGreaterThan(0);expect(rear).toBeGreaterThan(0);expect(edge).toBeGreaterThan(0);expect(tip).toBeGreaterThan(0);}});

it('carries the approved flight wing colors and detail onto the rear of both folded wings',()=>{for(const enemy of [false,true]){const m=createMech(enemy);for(const w of m.wings){const shell=w.getObjectByName('folded-flight-wing') as T.Mesh,marks=w.getObjectByName('folded-wing-flight-markings') as T.Mesh;expect(marks.parent).toBe(shell);expect(marks.castShadow).toBe(false);expect(marks.geometry.attributes.position.count).toBeGreaterThan(48);const pos=marks.geometry.attributes.position,c=marks.geometry.attributes.color;const ray=new T.Ray(),a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3(),hit=new T.Vector3(),p=shell.geometry.attributes.position,idx=shell.geometry.index;const signal=new T.Color(enemy?0x81503b:0xc9323d),gold=new T.Color(0xe5ad52);let red=0,yellow=0;for(let i=0;i<pos.count;i++){ray.origin.set(pos.getX(i),pos.getY(i),-4);ray.direction.set(0,0,1);let z=Infinity;for(let j=0;j<(idx?.count??p.count);j+=3){a.fromBufferAttribute(p,idx?idx.getX(j):j);b.fromBufferAttribute(p,idx?idx.getX(j+1):j+1);d.fromBufferAttribute(p,idx?idx.getX(j+2):j+2);if(ray.intersectTriangle(a,b,d,false,hit))z=Math.min(z,hit.z);}expect(pos.getZ(i)).toBeCloseTo(z-.005,4);if(Math.abs(c.getX(i)-signal.r)+Math.abs(c.getY(i)-signal.g)+Math.abs(c.getZ(i)-signal.b)<.001)red++;if(Math.abs(c.getX(i)-gold.r)+Math.abs(c.getY(i)-gold.g)+Math.abs(c.getZ(i)-gold.b)<.001)yellow++;}expect(red).toBeGreaterThan(12);expect(yellow).toBeGreaterThan(0);}}});

it('shares the actual magazine and nozzle geometry between flight and humanoid forms',()=>{for(const enemy of [false,true]){const m=createMech(enemy),air=createAircraft(enemy),f=air.userData.flightRig as FlightRig;expect(m.missileRacks).toHaveLength(2);expect(m.mainEngines).toHaveLength(2);for(let i=0;i<2;i++){const rack=m.missileRacks[i],flight=f.missileRacks[i];expect(rack.parent).toBe(m.arms[i]);expect(m.missileMounts[i].parent).toBe(rack);for(const name of ['pack-mounting-saddle','armored-magazine-hatch','hatch-identification','pack-service-panels']){const a=rack.getObjectByName(name)!,b=flight.getObjectByName(name)!;expect(a).toBeDefined();expect(b).toBeDefined();expect(a.children.length).toBe(b.children.length);if(a instanceof T.Mesh&&b instanceof T.Mesh){expect(Array.from(a.geometry.attributes.position.array)).toEqual(Array.from(b.geometry.attributes.position.array));expect(Array.from(a.geometry.attributes.color.array)).toEqual(Array.from(b.geometry.attributes.color.array));}}const nozzle=m.mainEngines[i],flightNozzle=f.pods[i].getObjectByName('main-engine-nozzle')!;expect(nozzle.parent).toBe(m.legJets[i].parent);const rim=nozzle.getObjectByName('engine-metal-rim') as T.Mesh,flightRim=flightNozzle.getObjectByName('engine-metal-rim') as T.Mesh;expect(Array.from(rim.geometry.attributes.position.array)).toEqual(Array.from(flightRim.geometry.attributes.position.array));const core=nozzle.getObjectByName('engine-core') as T.Mesh;expect(core.material).toBeInstanceOf(T.MeshStandardMaterial);expect(m.knees[i].getObjectByName('nacelle-service-markings')).toBeDefined();}for(const [speed,form,aim,melee] of [[0,1,null,-1],[5,1,null,-1],[0,1,.3,.35],[0,.5,null,-1]] as [number,number,number|null,number][]){poseMech(m,1,speed,form,aim,melee);m.root.updateMatrixWorld(true);for(const node of [...m.missileRacks,...m.mainEngines])expect(node.matrixWorld.elements.every(Number.isFinite)).toBe(true);expect(m.legJets.every(j=>!j.visible)).toBe(true);}}});

// Actual near rifle range starts beyond the automatic melee radius (3.8).
it('aligns barrel and forearm with a close ground target instead of rotating the wrist alone',()=>{
 for(const enemy of [false,true])for(const heading of [0,Math.PI/2,-Math.PI*.7])for(const distance of [4.1,5.2]){
  const m=createMech(enemy);m.root.rotation.y=heading;m.root.position.set(9,0,-3);
  const target=m.root.position.clone().add(new T.Vector3(Math.sin(heading)*distance,1,Math.cos(heading)*distance));
  poseMech(m,0,0,1,0,-1,8,.24,false);
  const before=m.arms[1].rotation.x;
  for(let i=0;i<20;i++)poseMech(m,0,0,1,0,-1,8,0,false);
  aimRifle(m,target);
  expect(m.arms[1].rotation.x).toBeGreaterThan(before+.3);
  const axis=new T.Vector3(0,-1,0).applyQuaternion(m.gun.getWorldQuaternion(new T.Quaternion()));
  const forearm=new T.Vector3(0,-1,0).applyQuaternion(m.elbows[1].getWorldQuaternion(new T.Quaternion()));
  expect(axis.dot(forearm)).toBeGreaterThan(.97);
  const muzzle=rifleMuzzle(m),delta=target.clone().sub(muzzle);
  expect(delta.dot(axis)).toBeGreaterThan(0);
  expect(delta.clone().cross(axis).length()).toBeLessThan(.06);
  expect(muzzle.y).toBeGreaterThan(0);
  expect(m.gun.getWorldPosition(new T.Vector3()).distanceTo(m.rifleHand.getWorldPosition(new T.Vector3()))).toBeLessThan(.25);
  poseMech(m,0,0,1,0,-1,8,.24,false);
  const mid=m.arms[1].rotation.x,far=m.root.position.clone().add(new T.Vector3(Math.sin(heading)*10,1,Math.cos(heading)*10));
  aimRifle(m,far);expect(m.arms[1].rotation.x).toBeCloseTo(mid,8);
  poseMech(m,0,0,1,0,.3);const blade=m.hands[1].quaternion.clone();
  aimRifle(m,target);expect(m.hands[1].quaternion.angleTo(blade)).toBeLessThan(1e-6);
 }
});
