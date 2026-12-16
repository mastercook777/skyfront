import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type {DockFrame} from './hangar-lift';

// All coordinates are local to the top of the elevator, with the tread at y=0.
export const pocket={halfWidth:2.11,back:-1.48,front:1.75,stroke:.38};
export const railX=1.77;

// Plate blanks are cut and bevelled before batching. The running gear shares
// one material and one draw even though it has separate painted facing panels.
function chassis(){
 const pieces:T.BufferGeometry[]=[];
 const ink=0x192638,steel=0x566981,lip=0x9babba,ochre=0xe2a24c;
 function plate(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,cut=0,skew=0){
  const shape=new T.Shape(),a=w/2,b=d/2;
  const corners=cut?[
   [-a+cut,-b],[a-cut,-b],[a,-b+cut],[a,b-cut],[a-cut,b],[-a+cut,b],[-a,b-cut],[-a,-b+cut]
  ]:[[-a,-b],[a,-b],[a,b],[-a,b]];
  corners.forEach(([u,v],i)=>i?shape.lineTo(u+skew*v,v):shape.moveTo(u+skew*v,v));
  shape.closePath();
  const bevel=Math.min(.018,h*.2,w*.1,d*.1);
  const g=new T.ExtrudeGeometry(shape,{depth:h-2*bevel,bevelSize:bevel,bevelOffset:-bevel,bevelThickness:bevel,bevelSegments:1});
  g.rotateX(-Math.PI/2);g.translate(x,y-h/2+bevel,z);
  const n=g.getAttribute('position').count,colors=new Float32Array(n*3),color=new T.Color(tint);
  for(let i=0;i<n;i++)color.toArray(colors,i*3);
  g.setAttribute('color',new T.BufferAttribute(colors,3));pieces.push(g);
 }
 // Stepped load frame with a narrow waist between two independent rail trucks.
 plate(0,-.19,.13,3.87,.22,2.99,ink,.22);
 plate(0,-.076,.13,3.08,.099,3.14,steel,.12);
 plate(0,-.04,.13,.52,.068,3.07,ink,.075);
 // Two flush covers stop short of the circular forward saddle.
 for(const z of [-.81,.34]){
  plate(0,-.009,z,.414,.022,1.064,0x495a70,.057);
  for(const x of [-.122,.122])plate(x,.003,z-.39,.062,.009,.064,lip);
  plate(0,.003,z+.31,.24,.009,.076,ink);
 }
 plate(0,-.105,1.684,.46,.136,.082,ink,.036);
 plate(0,-.098,1.726,.248,.047,.012,ochre);
 for(const side of [-1,1]){
  const x=side*railX;
  plate(x,-.254,.13,.48,.19,3.03,ink,.12);
  plate(x,-.097,.13,.58,.154,3.12,steel,.088);
  plate(x,-.02,.13,.39,.03,2.96,ink,.07);
  plate(x,-.008,.13,.12,.018,2.84,lip);
  plate(1.49*side,-.012,.13,.054,.026,2.86,lip);
  // Captive shoes straddle the track. End covers overlap the outside flange.
  for(const dir of [-1,1]){
   const z=.13+dir*1.19;
   plate(x,-.308,z,.51,.14,.65,0x26364b,.066);
   plate(x,-.129,z,.61,.225,.65,0x62758b,.075);
   plate(x,-.013,z,.48,.028,.54,0x263348,.055);
   for(const offset of [-.13,.13])plate(x+offset,-.001,z,.091,.012,.42,ochre,0,.23*side);
   plate(side*2.067,-.137,z,.034,.084,.36,ochre);
   plate(x,-.167,.13+dir*1.55,.44,.16,.09,ink,.036);
   plate(x,-.154,.13+dir*1.596,.27,.055,.014,lip);
   // Recessed tie-downs on the transverse edge.
   plate(side*.91,-.183,.13+dir*1.498,.84,.105,.056,0x39495d);
   for(const dx of [-.29,.29])plate(side*.91+dx,-.18,.13+dir*1.529,.061,.05,.013,lip);
  }
  for(let i=0;i<6;i++)plate(side*2.052,-.109,-.48+i*.23,.028,.08,.135,ink);
  for(const z of [-1.32,1.58])plate(.19*side,-.004,z,.07,.012,.14,lip);
 }
 const geometry=mergeGeometries(pieces);for(const g of pieces)g.dispose();
 const material=new T.MeshStandardMaterial({vertexColors:true,metalness:.42,roughness:.48});
 const body=new T.Mesh(geometry,material);body.name='rail-trucks';
 body.receiveShadow=body.castShadow=true;
 return body;
}

export function installCradle(sled:T.Group){
 const body=chassis();
 // Telescopic sockets, brushed rams and padded saddles are one instanced draw.
 const mounts=[[-.73,-.54,.89],[.73,-.54,.94],[0,1.21,1.21]];
 const rings=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,12),
  new T.MeshStandardMaterial({roughness:.4,metalness:.46}),mounts.length*5);
 rings.name='belly-saddles';rings.castShadow=rings.receiveShadow=true;
 rings.frustumCulled=false;
 sled.add(body,rings);
 const matrix=new T.Matrix4();
 for(let i=0;i<rings.count;i++)rings.setColorAt(i,new T.Color([0x222e40,0x798da6,0xdbecf5,0xd59942,0x283446][i%5]));
 function update(frame:DockFrame,deploy:number){
  let index=0;
  for(const [x,z,height] of mounts){
   const top=((frame==='bastion'?1.56:height)-pocket.stroke)*deploy;
   function ring(r:number,low:number,high:number){
    matrix.makeScale(r,high-low,r).setPosition(x,(low+high)/2,z);
    rings.setMatrixAt(index++,matrix);
   }
   ring(.222,-.085,.005);
   ring(.159,-.16,top*.44-.03);
   ring(.106,top*.44-.064,top-.063);
   ring(.184,top-.089,top-.019);
   ring(.15,top-.019,top+.009);
  }
  rings.instanceMatrix.needsUpdate=true;
 }
 update('vanguard',0);
 return {update,dispose(){
  for(const m of [body,rings]){m.removeFromParent();m.geometry.dispose();m.material.dispose();}
  rings.dispose();
 }};
}
