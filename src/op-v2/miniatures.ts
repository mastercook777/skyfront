import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Dress only the six foreground actors. Keep the game's articulation points,
// combine the finish and fine parts into a single opaque batch per joint.
const seam=0x25303c,edge=0xb4beb9,steel=0x54616b,amber=0xffab42;
function finish(root:T.Group,vehicle:boolean){
 const tint=new T.Color(0x81939f);
 const material=new T.MeshStandardMaterial({vertexColors:true,metalness:.24,roughness:.62});
 root.updateMatrixWorld(true);
 root.traverse(g=>{
  if(!(g instanceof T.Group))return;
  const parts=g.children.filter((o):o is T.Mesh=>o instanceof T.Mesh);
  if(!parts.length)return;
  const v=new T.Vector3(),color=new T.Color();
  const pieces=parts.map(o=>{
   const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
   geo.deleteAttribute('uv');
   geo.applyMatrix4(o.matrix);
   const pos=geo.attributes.position,normal=geo.attributes.normal;
   const paint=new Float32Array(pos.count*3);
   for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i).applyMatrix4(g.matrixWorld);
    const y=v.y;
    color.copy((o.material as T.MeshStandardMaterial).color);
    if(color.r>.59&&color.b>.45)color.lerp(tint,vehicle?.57:.32);
    const occlusion=.42+.58*T.MathUtils.smoothstep(y,0,vehicle?1.52:1.1);
    const rim=normal.getY(i)*.12+.96;
    color.multiplyScalar(occlusion*rim);
    color.toArray(paint,i*3);
   }
   geo.setAttribute('color',new T.BufferAttribute(paint,3));
   return geo;
  });
  const merged=mergeGeometries(pieces);
  if(!merged)throw Error('OP miniature batch');
  g.remove(...parts);
  const body=new T.Mesh(merged,material);
  body.receiveShadow=body.castShadow=true;
  g.add(body);
  for(const part of pieces)part.dispose();
 });
}

function panel(parent:T.Object3D,color:number,x:number,y:number,z:number,w:number,h:number,d:number){
 const part=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color}));
 part.position.set(x,y,z);parent.add(part);return part;
}
function plates(root:T.Group,heavy:boolean,ally:boolean){
 const cabin=root.getObjectByName('aim0')!;
 const l=heavy?3.85:3.25;
 const side=heavy?1.15:.89;
 for(const sign of [-1,1]){
  const x=side*sign,outer=x+(heavy?.34:.255)*sign;
  // Skirting with separate inset seams, cast catches and painted registration.
  const top=heavy?.977:.904;
  for(let j=0;j<6;j++){
   const z=(j-2.5)*l*.15;
   panel(root,seam,outer,.769,z,.043,.265,l*.149);
   panel(root,j<2?(ally?0x204a85:0x914528):steel,outer+sign*.026,.774,z,.048,.222,l*.142);
   panel(root,edge,outer+sign*.054,.837,z,.02,.027,l*.108);
   for(const k of [-1,1])panel(root,0x8797a1,outer+sign*.058,.705,z+k*l*.05,.015,.039,.039);
   panel(root,steel,x,top+.011,z,.34,.026,l*.133);
   panel(root,seam,x,top+.025,z,.26,.018,l*.093);
  }
  for(let j=0;j<(heavy?5:4);j++){
   const z=(j/(heavy?4:3)-.5)*l*.72;
   for(const [r,c,offset] of [[.151,seam,.035],[.116,edge,.053],[.064,steel,.065]]){
    const hub=new T.Mesh(new T.CylinderGeometry(r,r,.035,12),new T.MeshBasicMaterial({color:c}));
    hub.rotation.z=Math.PI*.5;hub.position.set(outer+sign*offset,.31,z);root.add(hub);
   }
  }
  const px=(heavy?1.024:.792)*sign,y=heavy?.34:.28;
  panel(cabin,seam,px,y,-.16,.04,.26,1.01);
  for(let j=0;j<4;j++){
   panel(cabin,ally?0x28589e:0xab5030,px+sign*.029,y,-.53+j*.244,.05,.234,.227);
   panel(cabin,edge,px+sign*.057,y+.057,-.53+j*.244,.016,.025,.162);
  }
  for(let j=0;j<3;j++)panel(cabin,0xeee5d4,px+sign*.065,y-.03,-.54+j*.06,.018,.11,.03).rotation.x=.38;
  panel(root,amber,x,.76,.457*l,.14,.042,.045);
 }
 const roof=heavy?.76:.59;
 panel(cabin,steel,.14,roof,-.38,.51,.068,.44);
 panel(cabin,seam,.14,roof+.039,-.38,.44,.03,.36);
 panel(cabin,edge,.14,roof+.071,-.38,.38,.058,.31);
 for(let j=0;j<6;j++)panel(cabin,seam,-.27,roof,-.64+j*.062,.22,.028,.039);
 panel(cabin,seam,.49,roof-.015,-.72,.11,.2,.109);
 panel(cabin,steel,.49,roof+.32,-.72,.021,.62,.021).rotation.x=-.12;
}
export function miniatures(cargo:T.Group[],targets:T.Group[]){
 for(const [i,root] of [...cargo,...targets].entries()){
  const vehicle=i===0||i===3||i===4;
  if(vehicle)plates(root,i===3,i===0);
  else for(let k=0;k<2;k++){
   const joint=root.getObjectByName('aim'+k)!;
   panel(joint,steel,0,.21,-.34,.29,.35,.094);
   for(let n=0;n<3;n++)panel(joint,seam,0,.13+n*.07,-.392,.24,.023,.022);
   panel(joint.getObjectByName('helmet')!,0x80deff,0,.022,.177,.21,.037,.019);
  }
  finish(root,vehicle);
 }
}
