import * as T from 'three';
import {describe,it,expect} from 'vitest';
import {bridgeDeckGeometry,BRIDGE_WIDTH,BRIDGE_DEPTH,BRIDGE_TOP} from './bridge-art';
import {CHANNELS,FIELD_Z,LANES,nearestLane,walkable,isWater} from './map';
import {riverBanks,riverSection,streamGeometry,floodplain} from './river-art';
import {surfaceY} from './vegetation';
describe('bridge single exterior surface',()=>{
 it.each([0,1,2])('partitions lane %i into non-overlapping colored quads at the gameplay surface height',lane=>{
  const colors=[0x737b76,0x515e61,0x293b45,0xc4b99a].map(c=>new T.Color(c)),g=bridgeDeckGeometry(colors,lane),p=g.getAttribute('position'),n=g.getAttribute('normal'),c=g.getAttribute('color');
  const cells:{x0:number;x1:number;z0:number;z1:number}[]=[],inks=new Set<number>();
  let area=0;
  for(let i=0;i<p.count;i+=6){if(n.getY(i)<.99)continue;
   const xs=Array.from({length:6},(_,j)=>p.getX(i+j)),zs=Array.from({length:6},(_,j)=>p.getZ(i+j));
   for(let j=0;j<6;j++)expect(p.getY(i+j)).toBeCloseTo(BRIDGE_TOP,6);
   const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
   expect(cells.some(q=>Math.min(x1,q.x1)-Math.max(x0,q.x0)>1e-6&&Math.min(z1,q.z1)-Math.max(z0,q.z0)>1e-6)).toBe(false);
   cells.push({x0,x1,z0,z1});area+=(x1-x0)*(z1-z0);inks.add(new T.Color(c.getX(i),c.getY(i),c.getZ(i)).getHex());
  }
  expect(area).toBeCloseTo(BRIDGE_WIDTH*BRIDGE_DEPTH,4);expect(inks.size).toBe(4);
  for(const x of CHANNELS)for(const z of LANES)expect(surfaceY(x,z)).toBe(BRIDGE_TOP);
  g.computeBoundingBox();expect(g.boundingBox!.min.x).toBeCloseTo(-BRIDGE_WIDTH/2);expect(g.boundingBox!.max.z).toBeCloseTo(BRIDGE_DEPTH/2);g.dispose();
 });
});

describe('river art stays in the blocked band',()=>{
 it('leaves the six crossing profiles and the mirrored traversal mask intact',()=>{
  let changed=0;
  for(let z=-FIELD_Z;z<=FIELD_Z;z+=.25){
   const west=riverSection(-12,z),east=riverSection(12,z);
   if(Math.abs(west.left+east.right)>.5)changed++;
   for(const c of CHANNELS){
    const p=riverSection(c,z);
    expect(p.right-p.left).toBeGreaterThan(2.25);
    if(Math.abs(z-nearestLane(z))<=2.3)expect(p).toEqual({left:-2.52,right:2.52});
   }
  }
  expect(changed).toBeGreaterThan(45);
  for(const c of CHANNELS)for(const lane of LANES){
   for(let dx=-3.75;dx<=3.75;dx+=.25)for(const dz of [-1.25,0,1.25]){
    expect(walkable(c+dx,lane+dz)).toBe(true);
    if(Math.abs(dx)<BRIDGE_WIDTH/2)expect(surfaceY(c+dx,lane+dz)).toBe(BRIDGE_TOP);
   }
   for(const dz of [-1.3,1.3])expect(walkable(c,lane+dz)).toBe(false);
  }
 });
 it('keeps water within the simulation boundary and follows the dry shoulder with a continuous mesh',()=>{
  const mat=new T.MeshBasicMaterial(),terrain=floodplain(mat),p=terrain.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i);
   if(p.getY(i)<0)expect(walkable(x,z)&&Math.abs(z-nearestLane(z))>1.25).toBe(false);
  }
  for(const c of CHANNELS)for(const foam of [false,true]){
   const geo=streamGeometry(c,foam),pts=geo.attributes.position;
   for(let i=0;i<pts.count;i++){
    const x=c+pts.getX(i),z=-pts.getY(i);
    if(Math.abs(z-nearestLane(z))>1.65)expect(isWater(x,z)).toBe(true);
   }
   geo.dispose();
  }
  terrain.geometry.dispose();mat.dispose();
 });
 it('bounds the two decorative instance batches away from playable ground and bridge decks',()=>{
  const scene=new T.Scene();riverBanks(scene);
  expect(scene.children).toHaveLength(2);
  const matrix=new T.Matrix4(),v=new T.Vector3();
  for(const m of scene.children as T.InstancedMesh[]){
   const p=m.geometry.attributes.position;expect(m.count).toBeGreaterThan(10);
   for(let i=0;i<m.count;i++){
    m.getMatrixAt(i,matrix);
    for(let j=0;j<p.count;j++){
     v.fromBufferAttribute(p,j).applyMatrix4(matrix);
     if(Math.abs(Math.abs(v.x)-12)>=3.15||Math.abs(v.z-nearestLane(v.z))<2.3)throw Error('Bank clutter entered a lane or walkable strip');
    }
   }
  }
 });
});
