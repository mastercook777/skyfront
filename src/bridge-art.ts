import * as T from 'three';
// Keep the existing bridge footprint and walking/FX surface elevation.
// Markings are colored regions of the top face, never raised decal meshes.
export const BRIDGE_WIDTH=7.5,BRIDGE_DEPTH=4.6,BRIDGE_TOP=.46;
type P=readonly [number,number,number];
type Mark={x0:number;x1:number;z0:number;z1:number;ink:number};
export function bridgeDeckGeometry(colors:readonly T.Color[],lane=1){
 const x0=-BRIDGE_WIDTH/2,x1=BRIDGE_WIDTH/2,z0=-BRIDGE_DEPTH/2,z1=BRIDGE_DEPTH/2,y0=.03,y1=BRIDGE_TOP;
 const marks:Mark[]=[
  {x0:-3.69,x1:3.69,z0:-1.94,z1:1.94,ink:1},
  ...[-2.7,2.7].map(x=>({x0:x-.05,x1:x+.05,z0:-1.9,z1:1.9,ink:2})),
  ...[-1.77,1.77].map(z=>({x0:-3.7,x1:3.7,z0:z-.05,z1:z+.05,ink:3})),
  ...[-2,0,2].map(x=>({x0:x-.385,x1:x+.385,z0:-.045,z1:.045,ink:3}))
 ];
 if(lane===0){
  // Paired drains and a pale curb on the urban span.
  for(const sign of [-1,1])for(const x of [-1.65,-.55,.55,1.65]){
   const z=sign*1.5;
   marks.push({x0:x-.27,x1:x+.27,z0:z-.085,z1:z+.085,ink:2});
  }
 }else if(lane===2){
  // Interlocked landing panels and wheel runners, all on a single deck.
  marks.splice(1);
  for(let i=-5;i<=5;i++)marks.push({x0:i*.65-.032,x1:i*.65+.032,z0:-1.92,z1:1.92,ink:2});
  for(const z of [-.84,.84])marks.push({x0:-3.68,x1:3.68,z0:z-.195,z1:z+.195,ink:3});
 }
 const xs=[...new Set([x0,x1,...marks.flatMap(m=>[m.x0,m.x1])])].sort((a,b)=>a-b);
 const zs=[...new Set([z0,z1,...marks.flatMap(m=>[m.z0,m.z1])])].sort((a,b)=>a-b);
 const pos:number[]=[],rgb:number[]=[],uv:number[]=[];
 function quad(a:P,b:P,c:P,d:P,ink:number){
  const color=colors[ink];for(const p of [a,b,c,a,c,d]){pos.push(...p);rgb.push(color.r,color.g,color.b);}
  uv.push(0,0,0,1,1,1,0,0,1,1,1,0);
 }
 const ring=(y:number):P[]=>[[x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0]];
 const a=ring(y0),b=ring(y1);
 for(let i=0;i<4;i++){const j=(i+1)%4;quad(a[i],a[j],b[j],b[i],0);}
 quad(a[3],a[2],a[1],a[0],0);
 for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){
  const l=xs[i],r=xs[i+1],n=zs[j],s=zs[j+1],x=(l+r)/2,z=(n+s)/2;
  let ink=0;for(const m of marks)if(x>m.x0&&x<m.x1&&z>m.z0&&z<m.z1)ink=m.ink;
  quad([l,y1,n],[l,y1,s],[r,y1,s],[r,y1,n],ink);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();return geo;
}
