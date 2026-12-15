import * as T from 'three'
import {describe,expect,it} from 'vitest'
import {createAircraft,poseAircraft,type FlightRig} from '../vehicle'
import {createMech} from '../mech'
import {TransformationRig} from '../transformation'
import {poseStudy} from './balance'
import {refine} from './refine'
import {flightStudy,matchShoulders,packNose} from './flight-07'
import {aceWingMarkings,wingUV,mainWingSections,aceEdgeFlow,wingDepthAt} from '../wing-markings'

const rig=(p:T.Group)=>p.userData.flightRig as FlightRig
const pivots=(r:FlightRig)=>[r.nose,r.canopy,r.fuselage,...r.wings,...r.pods,...r.foldedArms,...r.missileRacks,
 ...r.missileMounts,...r.tailplanes,...r.fins,...r.plumes,...r.pods.map(p=>p.getObjectByName('main-engine-nozzle')!)]
describe.each([true,false])('Astra flight close=%s',near=>{
 it('retains all animated pivots, both endpoint poses and boost timing',()=>{
  const stock=createAircraft(),study=flightStudy(near)
  for(const f of [0,.16,.48,.76,1,.69,.2,0]){
   for(const plane of [stock,study]){
    poseAircraft(plane,f,19,470,true)
    plane.updateMatrixWorld(true)
   }
   const expected=pivots(rig(stock))
   pivots(rig(study)).forEach((o,i)=>{
    expect(o.matrixWorld.elements).toEqual(expected[i].matrixWorld.elements)
    expect(o.visible).toBe(expected[i].visible)
   })
  }
  expect(stock.getObjectByName('astra-shoulder-grille')).toBeUndefined()
  expect(rig(stock).plumes[0].material).not.toBe(rig(study).plumes[0].material)
 })
 it('preserves the shared amber grille through the entire reversible transition',()=>{
  const plane=flightStudy(near),m=refine(createMech(),near),group=new T.Group()
  group.add(plane,m.root)
  matchShoulders(plane,m)
  const bridge=new TransformationRig(plane,m,group)
  packNose(bridge)
  expect(bridge.stowedNose.scale.z*3.04).toBeCloseTo(.46*2.46)
  const grille=(o:T.Object3D)=>o.getObjectByName('astra-amber-vanes') as T.Mesh
  for(const i of [0,1]){
   const shared=grille(rig(plane).missileRacks[i])
   expect(grille(m.missileRacks[i]).geometry).toBe(shared.geometry)
   expect(grille(bridge.root.getObjectByName('magazine-'+i+'-flight')!).geometry).toBe(shared.geometry)
  }
  for(const f of [0,.01,.03,.29,.41,.6,.77,.96,.99,1,.96,.77,.42,.15,0]){
   poseAircraft(plane,f,0,0)
   poseStudy(m,0,0,f,null,-1)
   bridge.update(f)
   group.updateMatrixWorld(true)
   const locations:T.Vector3[]=[]
   group.traverseVisible(o=>{
    if(o.name==='astra-amber-vanes')locations.push(o.getWorldPosition(new T.Vector3()))
   })
   expect(locations).toHaveLength(2)
   expect(locations[0].distanceTo(locations[1])).toBeGreaterThan(1)
  }
 })
 it('bounds visible geometry and batches at each distance',()=>{
  const plane=flightStudy(near)
  let calls=0,tris=0
  plane.traverseVisible(o=>{
   if(!(o instanceof T.Mesh))return
   calls+=Array.isArray(o.material)?o.geometry.groups.length:1
   const g=o.geometry
   expect(g.attributes.position.array.every(Number.isFinite)).toBe(true)
   tris+=(g.index?.count??g.attributes.position.count)/3
  })
  expect(calls).toBeLessThan(98)
  expect(tris).toBeLessThan(near?10500:8000)
 })
})

it('07 form pairing retains the current chest, hands and held weapon geometry',()=>{
 const plane=flightStudy(false),m=refine(createMech(),false),scene=new T.Group();
 scene.add(plane,m.root);
 const protectedMeshes:T.Mesh[]=[];
 for(const node of [m.body,m.gun,...m.hands]){
  node.traverse(o=>{if(o instanceof T.Mesh&&!m.missileRacks.some(r=>{let p:T.Object3D|null=o;while(p){if(p===r)return true;p=p.parent;}return false;}))protectedMeshes.push(o);});
 }
 const before=protectedMeshes.map(o=>[o.parent,o.geometry,o.material] as const);
 matchShoulders(plane,m);const bridge=new TransformationRig(plane,m,scene);packNose(bridge);
 for(let i=0;i<protectedMeshes.length;i++){const o=protectedMeshes[i];expect([o.parent,o.geometry,o.material]).toEqual(before[i]);}
 expect(bridge.stowedNose.scale.z).toBeCloseTo(.46*2.46/3.04);
 expect(plane.userData.airframeStyle).toBe('astra-07');
});

it('keeps the production aircraft unchanged and isolates the swept stripe candidate to the wings',()=>{
 const a=flightStudy(true),b=flightStudy(true,'original'),c=flightStudy(true,'swept');
 const data=(o:T.Group,excludeWings=false)=>{
  const out:unknown[]=[];const wings=rig(o).wings;
  o.traverse(n=>{
   if(!(n instanceof T.Mesh))return;
   if(excludeWings&&wings.some(w=>{let p:T.Object3D|null=n;while(p){if(p===w)return true;p=p.parent;}return false;}))return;
   out.push([n.name,Array.from(n.geometry.attributes.position.array),n.geometry.attributes.color?Array.from(n.geometry.attributes.color.array):null]);
  });return out;
 };
 expect(data(a)).toEqual(data(b));expect(data(a,true)).toEqual(data(c,true));expect(data(a)).not.toEqual(data(c));
 expect(rig(a).wings.map(w=>w.position.toArray())).toEqual(rig(c).wings.map(w=>w.position.toArray()));
});

it('moves the two red bars outboard in parallel without increasing stripe area',()=>{
 const a=aceWingMarkings(),b=aceWingMarkings('swept');
 for(const i of [0,1,4])expect(a[i]).toEqual(b[i]);
 const area=(m:typeof a[number])=>m.width*Math.hypot(m.points[1][0]-m.points[0][0],m.points[1][1]-m.points[0][1]);
 for(const i of [2,3]){
  expect(b[i].color).toBe(a[i].color);expect(b[i].width).toBe(a[i].width);
  expect(b[i].points[0][0]).toBeGreaterThan(a[i].points[0][0]);
  expect(area(b[i])).toBeLessThanOrEqual(area(a[i])*1.02);
  for(const [x,z] of b[i].points){const [u,v]=wingUV(x,z);expect(u).toBeGreaterThan(0);expect(u).toBeLessThan(1);expect(v).toBeGreaterThan(.05);expect(v).toBeLessThan(.95);}
 }
 const slope=(m:typeof b[number])=>(m.points[1][1]-m.points[0][1])/(m.points[1][0]-m.points[0][0]);
 expect(slope(b[2])).toBeCloseTo(slope(b[3]));
});

it('keeps new livery strokes inside the authored wing, including both edges of each stroke',()=>{
 for(const layout of ['edge-pair','single','nose'] as const){
  const marks=aceWingMarkings(layout).filter(m=>m.color===0xc9323d);
  expect(marks).toHaveLength(layout==='nose'?0:2);
  for(const mark of marks)for(let i=1;i<mark.points.length;i++){
   const [x,z]=mark.points[i-1],[u,v]=mark.points[i],scale=mark.width*.56/Math.hypot(u-x,v-z);
   for(let k=0;k<=8;k++)for(const side of [-1,1]){
    const span=x+(u-x)*k/8+(z-v)*scale*side,depth=z+(v-z)*k/8+(u-x)*scale*side;
    expect(span).toBeGreaterThan(0);expect(span).toBeLessThan(2.22);
    let j=0;while(j<2&&span>mainWingSections[j+1][0])j++;
    const [a,af,ar]=mainWingSections[j],[b,bf,br]=mainWingSections[j+1],t=(span-a)/(b-a);
    expect(depth).toBeLessThan(af+(bf-af)*t);expect(depth).toBeGreaterThan(ar+(br-ar)*t);
   }
  }
 }
});
it('preserves geometry of the nose and non-wing meshes for all three livery candidates',()=>{
 const original=flightStudy(true);
 const data=(p:T.Group)=>{const out:unknown[]=[];p.traverse(n=>{
  if(!(n instanceof T.Mesh))return;
  let node:T.Object3D|null=n;while(node){if(rig(p).wings.some(w=>w===node))return;node=node.parent;}
  out.push([n.name,Array.from(n.geometry.attributes.position.array)]);
 });return out;};
 const wingData=(p:T.Group)=>rig(p).wings.map(w=>{const out:unknown[]=[];w.traverse(n=>{if(n instanceof T.Mesh)out.push(Array.from(n.geometry.attributes.position.array));});return out;});
 const noseColors=(p:T.Group)=>{const out:unknown[]=[];rig(p).nose.traverse(n=>{if(n instanceof T.Mesh&&n.geometry.attributes.color)out.push(Array.from(n.geometry.attributes.color.array));});return out;};
 for(const layout of ['edge-pair','single','nose'] as const){
  const candidate=flightStudy(true,layout);expect(data(candidate)).toEqual(data(original));expect(wingData(candidate)).not.toEqual(wingData(original));
  if(layout==='nose')expect(noseColors(candidate)).not.toEqual(noseColors(original));else expect(noseColors(candidate)).toEqual(noseColors(original));
 }
});

it('A2 paints continuous adjacent inboard-red and outboard-navy bands on the wing surface',()=>{
 expect(aceWingMarkings('edge-flow').filter(m=>m.color===0xc9323d)).toHaveLength(0);
 for(const [i,row] of aceEdgeFlow.entries()){
  expect(row.span).toBeGreaterThan(0);expect(row.span).toBeLessThan(2.22);
  if(i)expect(row.span).toBeGreaterThan(aceEdgeFlow[i-1].span);
  expect(row.outer).toBeLessThanOrEqual(row.split);expect(row.split).toBeLessThanOrEqual(row.inner);
  for(const v of [row.outer,row.split,row.inner])expect(wingUV(row.span,wingDepthAt(row.span,v))[1]).toBeCloseTo(v);
 }
 expect(aceEdgeFlow[0].inner-aceEdgeFlow[0].split).toBeGreaterThan(0);
 expect(aceEdgeFlow[5].inner-aceEdgeFlow[5].split).toBe(0);
 const a=flightStudy(true,'edge-pair'),b=flightStudy(true,'edge-flow');
 const skin=(p:T.Group)=>rig(p).wings.map(w=>{const result:number[][]=[];w.traverse(o=>{if(o instanceof T.Mesh&&o.geometry.attributes.color)result.push(Array.from(o.geometry.attributes.color.array));});return result;});
 expect(skin(a)).not.toEqual(skin(b));
 const snapshot=(p:T.Group)=>{const result:unknown[]=[];p.traverse(o=>{if(!(o instanceof T.Mesh))return;let n:T.Object3D|null=o;while(n){if(rig(p).wings.includes(n as T.Group))return;n=n.parent;}result.push(Array.from(o.geometry.attributes.position.array));});return result;};
 expect(snapshot(a)).toEqual(snapshot(b));
});

it('A2 refined panel layout is optional, batched, mirrored and leaves structural pivots untouched',()=>{
 const a=flightStudy(true,'edge-flow'),b=flightStudy(true,'edge-flow',true),r=rig(b);
 const seams=(o:T.Object3D)=>{const list:T.Mesh[]=[];o.traverse(n=>{if(n instanceof T.Mesh&&n.name.startsWith('panel-seams-'))list.push(n);});return list;};
 expect(seams(a)).toHaveLength(0);
 expect(seams(r.nose).length).toBe(3);expect(seams(r.fuselage).length).toBe(3);
 for(const set of [r.wings,r.pods,r.tailplanes,r.fins,r.missileRacks]){
  expect(seams(set[0]).length).toBeGreaterThan(0);expect(seams(set[0]).length).toBe(seams(set[1]).length);
 }
 let tris=0;
 for(const m of seams(b)){
  const p=m.geometry.attributes.position,c=m.geometry.attributes.color;
  expect(p.count).toBeGreaterThan(0);expect(p.count).toBe(c.count);expect(Array.from(p.array).every(Number.isFinite)).toBe(true);
  expect(m.userData.seamIds.length).toBeGreaterThan(0);expect(m.castShadow).toBe(false);tris+=p.count/3;
 }
 expect(tris).toBeLessThan(6500);expect(seams(b).length).toBeLessThan(24);
 for(const key of ['wings','pods','fins','tailplanes','missileRacks','missileMounts'] as const)
  expect(r[key].map(x=>x.position.toArray())).toEqual(rig(a)[key].map(x=>x.position.toArray()));
 expect(r.inspectionRadius).toBeCloseTo(rig(a).inspectionRadius,1);
 expect(r.missileRacks[0].getObjectByName('hatch-identification')!.visible).toBe(true);
 for(const rack of r.missileRacks){const marker=rack.getObjectByName('pack-service-identifier') as T.Mesh;expect(marker.geometry.index!.count).toBeGreaterThan(0);}
});

it('minimal panel study uses fewer lower-density seams, preserves the A2 color geometry and real part breaks',()=>{
 const old=flightStudy(true,'edge-flow',true),model=flightStudy(true,'edge-flow','minimal'),r=rig(model);
 const seams=(o:T.Object3D)=>{const list:T.Mesh[]=[];o.traverse(n=>{if(n instanceof T.Mesh&&n.name.startsWith('panel-seams-'))list.push(n);});return list;};
 const count=(o:T.Object3D)=>seams(o).reduce((n,m)=>n+m.geometry.attributes.position.count,0);
 expect(seams(model).length).toBeLessThan(seams(old).length);expect(count(model)).toBeLessThan(count(old)*.65);
 expect(r.nose.getObjectByName('panel-seams-minimal-radome')).toBeDefined();
 for(const w of r.wings){const m=w.getObjectByName('panel-seams-minimal-wing') as T.Mesh;expect(m.userData.seamIds).toEqual(['flaperon-hinge']);}
 for(const w of r.tailplanes)expect(w.getObjectByName('panel-seams-minimal-tailplane')).toBeDefined();
 for(const rack of r.missileRacks){expect(seams(rack)).toHaveLength(0);expect((rack.getObjectByName('pack-service-identifier') as T.Mesh).geometry.index!.count).toBeGreaterThan(0);}
 for(const key of ['wings','pods','fins','tailplanes','missileRacks','missileMounts'] as const)expect(r[key].map(x=>x.position.toArray())).toEqual(rig(old)[key].map(x=>x.position.toArray()));
 const skin=(o:T.Object3D)=>{const out:unknown[]=[];o.traverse(n=>{if(n instanceof T.Mesh&&!n.name.startsWith('panel-seams-'))out.push([n.name,Array.from(n.geometry.attributes.position.array),n.geometry.attributes.color?Array.from(n.geometry.attributes.color.array):null]);});return out;};
 expect(skin(model)).toEqual(skin(old));
});

it('key panel study keeps the approved A2 skin, with connected main wing divisions and no miniature detail',()=>{
 const a=flightStudy(true,'edge-flow','minimal'),b=flightStudy(true,'edge-flow','key'),r=rig(b);
 const skin=(o:T.Object3D)=>{const out:unknown[]=[];o.traverse(n=>{if(n instanceof T.Mesh&&!n.name.startsWith('panel-seams-'))out.push([n.name,Array.from(n.geometry.attributes.position.array),n.geometry.attributes.color?Array.from(n.geometry.attributes.color.array):null]);});return out;};
 expect(skin(b)).toEqual(skin(a));
 for(const w of r.wings){
  const m=w.getObjectByName('panel-seams-key-wing') as T.Mesh;
  expect(m.userData.seamIds).toContain('flaperon-hinge');
  expect(m.userData.seamIds).toContain('main-panel');
  expect(m.userData.seamIds).toContain('panel-to-flaperon');
 }
 expect(r.nose.getObjectByName('panel-seams-key-radome')).toBeDefined();
 let triangles=0;b.traverse(n=>{if(n instanceof T.Mesh&&n.name.startsWith('panel-seams-')){expect(n.name.startsWith('panel-seams-key-')).toBe(true);expect(n.castShadow).toBe(false);triangles+=n.geometry.attributes.position.count/3;}});
 expect(triangles).toBeGreaterThan(0);expect(triangles).toBeLessThan(4500);
});
