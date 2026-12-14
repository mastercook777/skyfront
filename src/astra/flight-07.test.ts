import * as T from 'three'
import {describe,expect,it} from 'vitest'
import {createAircraft,poseAircraft,type FlightRig} from '../vehicle'
import {createMech} from '../mech'
import {TransformationRig} from '../transformation'
import {poseStudy} from './balance'
import {refine} from './refine'
import {flightStudy,matchShoulders,packNose} from './flight-07'
import {aceWingMarkings,wingUV} from '../wing-markings'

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
