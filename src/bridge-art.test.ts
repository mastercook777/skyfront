import * as T from 'three';
import {describe,it,expect} from 'vitest';
import {bridgeDeckGeometry,BRIDGE_WIDTH,BRIDGE_DEPTH,BRIDGE_TOP} from './bridge-art';
import {CHANNELS,LANES} from './map';
import {surfaceY} from './vegetation';
describe('bridge single exterior surface',()=>{
 it('partitions the entire deck into non-overlapping colored quads at exactly the gameplay surface height',()=>{
  const colors=[0x737b76,0x515e61,0x293b45,0xc4b99a].map(c=>new T.Color(c)),g=bridgeDeckGeometry(colors),p=g.getAttribute('position'),n=g.getAttribute('normal'),c=g.getAttribute('color');
  const cells:{x0:number;x1:number;z0:number;z1:number}[]=[],inks=new Set<number>();
  let area=0;
  for(let i=0;i<p.count;i+=6){if(n.getY(i)<.99)continue;
   const xs=Array.from({length:6},(_,j)=>p.getX(i+j)),zs=Array.from({length:6},(_,j)=>p.getZ(i+j));
   for(let j=0;j<6;j++)expect(p.getY(i+j)).toBeCloseTo(BRIDGE_TOP,6);
   const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
   for(const q of cells)expect(Math.min(x1,q.x1)-Math.max(x0,q.x0)>1e-6&&Math.min(z1,q.z1)-Math.max(z0,q.z0)>1e-6).toBe(false);
   cells.push({x0,x1,z0,z1});area+=(x1-x0)*(z1-z0);inks.add(new T.Color(c.getX(i),c.getY(i),c.getZ(i)).getHex());
  }
  expect(area).toBeCloseTo(BRIDGE_WIDTH*BRIDGE_DEPTH,4);expect(inks.size).toBe(4);
  for(const x of CHANNELS)for(const z of LANES)expect(surfaceY(x,z)).toBe(BRIDGE_TOP);
  g.computeBoundingBox();expect(g.boundingBox!.min.x).toBeCloseTo(-BRIDGE_WIDTH/2);expect(g.boundingBox!.max.z).toBeCloseTo(BRIDGE_DEPTH/2);g.dispose();
 });
});
