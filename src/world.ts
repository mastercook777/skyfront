import * as T from 'three';
import {createAircraft} from './vehicle';
import {bridgeDeckGeometry} from './bridge-art';
import {militaryMaterial,peripheralGeometry,peripheralHeight} from './render-style';
import {HQ_ASSAULT_RADIUS} from './warfield-layout';
import {dressWarfield} from './warfield';
import {floodplain,riverBanks,streamGeometry} from './river-art';
import {terrainTexture,environmentStamps,peripheralTexture,peripheralStamps} from './terrain-art';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {inCity} from './city';
import {createHQ,createOutpost,repairMark} from './facilities';
import {CHANNELS,POST_X,LANES,HQ_X,FIELD_X,FIELD_Z} from './map';
const mat=(color:number,roughness=.78)=>militaryMaterial(color,.05,roughness);
const materials={blue:mat(0x409ec9),white:mat(0xe5e5db),dark:mat(0x293b45),glass:mat(0x124a63,.24),orange:mat(0xd77b45),metal:mat(0x737b76),road:mat(0x606b6b),grass:mat(0x829478),water:mat(0x34687a,.46),leaf:mat(0x456c4f),leaf2:mat(0x729052),trunk:mat(0x765c42)};
function mesh(geo:T.BufferGeometry,material:T.Material,x=0,y=0,z=0,shadow=true){
 const m=new T.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=shadow;m.receiveShadow=true;return m;
}
function box(w:number,h:number,d:number,m:T.Material,x=0,y=0,z=0,shadow=true){return mesh(new T.BoxGeometry(w,h,d),m,x,y,z,shadow);}
function cylinder(r1:number,r2:number,h:number,m:T.Material,x=0,y=0,z=0,n=8){return mesh(new T.CylinderGeometry(r1,r2,h,n),m,x,y,z)}
function slab(w:number,d:number,m:T.Material,x:number,z:number,y=.04){return box(w,.08,d,m,x,y,z,false)}
export const aircraft=createAircraft;
export function tank(enemy=false){
 const g=new T.Group(),team=enemy?materials.orange:materials.blue;
 g.add(box(1.65,.64,2.45,materials.dark,0,.36,0));
 for(const s of [-1,1])g.add(box(.48,.66,2.65,materials.dark,s*.85,.35,0));
 g.add(box(1.45,.45,2.05,team,0,.85,0));
 g.add(box(.95,.52,1.1,materials.white,0,1.28,.02));
 g.add(box(.24,.22,1.7,materials.dark,0,1.3,.95));
 return g;
}
// Low-frequency coherent terrain color plus fine grain; deterministic, one texture per surface.
function groundTexture(road=false){const n=256,bytes=new Uint8Array(n*n*4);let seed=1319;for(let z=0;z<n;z++)for(let x=0;x<n;x++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const a=x/n*Math.PI*2,b=z/n*Math.PI*2;const patch=Math.sin(a*3+Math.sin(b*2)*1.6)*.5+Math.sin(b*5+a*2)*.28+Math.cos(a*7-b*4)*.22;const grain=seed/4294967296-.5;const v=road?228+patch*8+grain*18:225+patch*23+grain*15;const i=(z*n+x)*4;bytes[i]=Math.max(0,Math.min(255,v+(road?0:patch*8)));bytes[i+1]=Math.max(0,Math.min(255,v));bytes[i+2]=Math.max(0,Math.min(255,v-(road?0:9+patch*9)));bytes[i+3]=255;}const tex=new T.DataTexture(bytes,n,n,T.RGBAFormat);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(road?5:2,road?1:2);tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;return tex;}
// Periodic, longitudinal flow and broken pale highlights; both maps are animated
// with texture offsets only (no per-frame geometry, render targets or reflection pass).
export function waterTexture(foam=false){const n=128,bytes=new Uint8Array(n*n*4);for(let z=0;z<n;z++)for(let x=0;x<n;x++){
 const a=x/n*Math.PI*2,b=z/n*Math.PI*2;
 const wave=Math.sin(a*5+b*2+Math.sin(b*3)*.8)*.48+Math.cos(a*11-b*4)*.22+Math.sin(b*7+a*3)*.18;
 const i=(z*n+x)*4;
 if(foam){const ridge=Math.pow(Math.max(0,Math.sin(a*9+b*2+Math.sin(b*3))),8);const broken=.5+.5*Math.sin(b*5+a*2);bytes[i]=195;bytes[i+1]=230;bytes[i+2]=231;bytes[i+3]=Math.round(ridge*broken*110);}
 else{const v=218+wave*29;bytes[i]=v-10;bytes[i+1]=v;bytes[i+2]=v+11;bytes[i+3]=255;}
 }const t=new T.DataTexture(bytes,n,n,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(foam?1.5:1,foam?9:5);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;}
export function advanceRiverFlow(base:T.Texture,foam:T.Texture,dt:number){const t=Math.max(0,Math.min(.1,dt));base.offset.y=(base.offset.y+t*.115)%1;foam.offset.y=(foam.offset.y+t*.205)%1;foam.offset.x=(foam.offset.x+t*.008)%1;}
type ProfilePoint={x:number;y:number};
// Single connected terrain ribbon; exact shared cross-section coordinates, world UVs.
// Material boundaries are intentional, never stacked coplanar top faces.
export function terrainRibbon(grass:T.Material,shore:T.Material){
 const pts:ProfilePoint[]=[{x:-FIELD_X,y:0}];const shoreSegments=new Set<number>();
 for(const c of CHANNELS){
  pts.push({x:c-3.05,y:0});
  shoreSegments.add(pts.length-1);pts.push({x:c-2.18,y:-.39});
  shoreSegments.add(pts.length-1);pts.push({x:c+2.18,y:-.39});
  shoreSegments.add(pts.length-1);pts.push({x:c+3.05,y:0});
 }
 pts.push({x:FIELD_X,y:0});
 const pos:number[]=[],uv:number[]=[],indices:number[]=[];const geo=new T.BufferGeometry();
 for(let i=0;i<pts.length-1;i++){
  const a=pts[i],b=pts[i+1],k=pos.length/3,j=indices.length;
  for(const [x,y,z] of [[a.x,a.y,-FIELD_Z],[a.x,a.y,FIELD_Z],[b.x,b.y,FIELD_Z],[b.x,b.y,-FIELD_Z]]){pos.push(x,y,z);uv.push((x+FIELD_X)/(FIELD_X*2),(z+FIELD_Z)/(FIELD_Z*2));}
  indices.push(k,k+1,k+2,k,k+2,k+3);geo.addGroup(j,6,shoreSegments.has(i)?1:0);
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
 const o=new T.Mesh(geo,[grass,shore]);o.name='continuous-terrain';o.receiveShadow=true;return o;
}
type Paving={x:number;z:number;w:number;d:number;material:number};
// Union of road rectangles: intersections emit one top face, not stacked slabs.
// Bridges cover the water cutouts. All road faces share the same elevation and UVs.
export function roadSurface(rects:Paving[],mats:T.Material[]){
 const boundaries=(axis:'x'|'z',size:'w'|'d')=>[...new Set(rects.flatMap(r=>[r[axis]-r[size]/2,r[axis]+r[size]/2]).concat(axis==='x'?CHANNELS.flatMap(c=>[c-2.75,c+2.75]):[]))].sort((a,b)=>a-b);
 const xs=boundaries('x','w'),zs=boundaries('z','d'),verts:number[]=[],uv:number[]=[],by=mats.map(()=>[] as number[]),priority=[...rects].reverse();
 for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){
  const x=(xs[i]+xs[i+1])/2,z=(zs[j]+zs[j+1])/2;
  if(CHANNELS.some(c=>Math.abs(x-c)<2.75))continue;
  const r=priority.find(r=>Math.abs(x-r.x)<r.w/2&&Math.abs(z-r.z)<r.d/2);if(!r)continue;
  const k=verts.length/3;for(const [a,b] of [[xs[i],zs[j]],[xs[i],zs[j+1]],[xs[i+1],zs[j+1]],[xs[i+1],zs[j]]]){verts.push(a,.086,b);uv.push(a/12,b/12);}
  by[r.material].push(k,k+1,k+2,k,k+2,k+3);
 }
 const geo=new T.BufferGeometry(),idx:number[]=[];for(let i=0;i<by.length;i++){geo.addGroup(idx.length,by[i].length,i);idx.push(...by[i]);}
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();const o=new T.Mesh(geo,mats);o.name='unified-paving';o.receiveShadow=true;return o;
}
// Batch bridge geometry across all six crossings (one mesh per material).
function staticBatch(scene:T.Scene,name:string,items:T.Mesh[]){const groups=new Map<T.Material,T.Mesh[]>();for(const o of items){const m=o.material as T.Material;const list=groups.get(m)??[];list.push(o);groups.set(m,list);}for(const [m,list] of groups){const geos=list.map(o=>{o.updateMatrix();const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrix);return g;});const g=mergeGeometries(geos,false);for(const v of geos)v.dispose();for(const o of list)o.geometry.dispose();if(!g)throw Error('Bridge geometry merge failed');const o=new T.Mesh(g,m);o.name=name;o.castShadow=list.some(v=>v.castShadow);o.receiveShadow=true;scene.add(o);}}
// Separate broadleaf, conifer and scrub silhouettes, sharing five instanced draw batches.
export function woodland(scene:T.Object3D,stamps=environmentStamps(),height:(x:number,z:number)=>number=()=>0,peripheral=false,battle=false){
 const trees=stamps.filter(t=>t.kind==='broadleaf'||t.kind==='conifer'),broad=trees.filter(t=>t.kind==='broadleaf'),pine=trees.filter(t=>t.kind==='conifer'),scrub=stamps.filter(t=>t.kind==='scrub'),reeds=stamps.filter(t=>t.kind==='reed');
 const o=new T.Object3D(),leaf=new T.MeshStandardMaterial({color:0xffffff,roughness:1}),palette=battle?[0x365949,0x466745,0x536f49,0x68824e,0x7e9256]:[0x435c3d,0x536d43,0x627b4a,0x72864e,0x82935e];
 function make(name:string,geo:T.BufferGeometry,mat:T.Material,n:number,shadow:boolean){const m=new T.InstancedMesh(geo,mat,n);m.name=name;m.castShadow=shadow;m.receiveShadow=true;scene.add(m);return m;}
 function write(m:T.InstancedMesh,i:number,x:number,y:number,z:number,sx:number,sy:number,sz:number,yaw:number,color?:number){o.position.set(x,y+height(x,z),z);o.rotation.set(0,yaw,0);o.scale.set(sx,sy,sz);o.updateMatrix();m.setMatrixAt(i,o.matrix);if(color!==undefined)m.setColorAt(i,new T.Color(color));}
 const trunks=make('env-trunks',new T.CylinderGeometry(.075,.14,1,6),materials.trunk,trees.length,false);
 const crownGeo=new T.IcosahedronGeometry(1,peripheral?0:1),pos=crownGeo.getAttribute('position');for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),r=1+.12*Math.sin(x*9+z*5)*Math.cos(y*7-z*3);pos.setXYZ(i,x*r,y*r,z*r);}crownGeo.computeVertexNormals();
 const crowns=make('env-broadleaf',crownGeo,leaf,broad.length*3+scrub.length*2,true);
 const conifers=make('env-conifer',new T.CylinderGeometry(.13,1,1,7,1),leaf,pine.length*3,true);
 const reedsMesh=make('env-reeds',new T.ConeGeometry(1,1,4),leaf,reeds.length*3,false);
 trees.forEach((t,i)=>write(trunks,i,t.x,t.h*.34,t.z,t.h*.43,t.h*.68,t.h*.43,t.yaw));
 let i=0;for(const t of broad){const color=palette[Math.floor(t.shade*palette.length)];for(let j=0;j<3;j++){const a=t.yaw+j*Math.PI*2/3,r=j===0?0:t.h*.19;write(crowns,i++,t.x+Math.cos(a)*r,t.h*(j===0?.82:.67),t.z+Math.sin(a)*r,t.h*(j===0?.37:.31),t.h*(j===0?.39:.30),t.h*.33,a,battle&&j===0?palette[Math.min(4,Math.floor(t.shade*palette.length)+1)]:color);}}
 for(const t of scrub)for(let j=0;j<2;j++){const a=t.yaw+j*Math.PI;write(crowns,i++,t.x+Math.cos(a)*t.h*.34,t.h*.45,t.z+Math.sin(a)*t.h*.34,t.h*.72,t.h*.55,t.h*.63,a,palette[Math.floor(t.shade*palette.length)]);}
 i=0;for(const t of pine)for(let j=0;j<3;j++){const r=t.h*(.29-j*.055);write(conifers,i++,t.x,t.h*(.43+j*.22),t.z,r,t.h*.55,r,t.yaw+j*.4,[0x39583e,0x496843,0x60794b][j]);}
 i=0;for(const t of reeds)for(let j=0;j<3;j++){const a=t.yaw+j*2.1;write(reedsMesh,i++,t.x+Math.cos(a)*.11,t.h*.43,t.z+Math.sin(a)*.11,.055,t.h*(.72+j*.12),.055,a,0x9a9b60);}
 for(const m of [trunks,crowns,conifers,reedsMesh]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere();}
}
// Relief outside the playable rectangle only: low rolling hills, no hidden gameplay obstacles.
export function peripheralRelief(scene:T.Scene,battle:boolean,pixels?:Uint8Array){
 const g=peripheralGeometry(FIELD_X,FIELD_Z),ground=materials.grass.clone();ground.color.setHex(0xffffff);ground.map=peripheralTexture(768,650,battle,pixels);const m=new T.Mesh(g,ground);m.name='peripheral-relief';m.receiveShadow=true;scene.add(m);
 const rear=new T.Group();rear.name='peripheral-woodland';woodland(rear,peripheralStamps(),(x,z)=>peripheralHeight(x,z,FIELD_X,FIELD_Z),true);rear.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=false;o.receiveShadow=false;}});scene.add(rear);
}
// Lane-specific edge details stay outside the travel strip. The high
// trusses are on the far edge, keeping moving units visible to the camera.
function bridgeEdges(parts:T.Mesh[],surface:T.Material,x:number,z:number,lane:number){
 const steel=0x3f5158,pale=0xb7b8a4,oxide=x<0?0x935739:0x67787d;
 function panel(dx:number,y:number,dz:number,w:number,h:number,d:number,color:number,tilt=0){
  const m=box(w,h,d,surface,x+dx,y,z+dz);
  const ink=new T.Color(color),rgb:number[]=[];
  for(let i=0;i<m.geometry.attributes.position.count;i++)rgb.push(ink.r,ink.g,ink.b);
  m.geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  m.rotation.z=tilt;parts.push(m);
 }
 for(const s of [-1,1]){
  const edge=s*2.16;
  if(lane===0){
   // Riveted truss and low front parapet. Opposite spans have different
   // pier spacing, with identical endpoint and clearance dimensions.
   const bays=x<0?6:8,step=6.24/bays,height=s<0?1.12:.54;
   panel(0,.57,edge,7.45,.21,.23,steel);
   panel(0,.64+height,edge,6.39,.14,.26,oxide);
   for(let i=0;i<bays;i++){
    const angle=Math.atan2(height,step)*(i%2?1:-1);
    panel((i+.5)*step-3.12,.64+height*.5,edge,Math.hypot(step,height),.124,.155,oxide,angle);
   }
   for(const dx of [-3.22,3.22]){
    panel(dx,.61+height*.5,edge,.36,height+.28,.392,steel);
    panel(dx,.807+height,edge,.389,.12,.42,pale);
   }
  }else if(lane===1){
   // Armored causeway with recessed edge slots and transverse bumper ends.
   panel(0,.57,edge,7.38,.22,.26,steel);
   for(let i=-2;i<=2;i++){
    panel(i*1.41,.755,edge,1.26,.305,.37,0x839091);
    panel(i*1.41,.918,edge,.83,.055,.128,steel);
   }
   for(const dx of [-3.49,3.49])panel(dx,.807,edge,.43,.553,.45,0xd5ad62);
  }else{
   // Low floating sections and short mooring posts at the woodland ford.
   const count=x<0?4:3;
   panel(0,.562,edge,7.38,.173,.18,steel);
   for(let i=0;i<count;i++){
    const dx=(i-(count-1)*.5)*5.64/count;
    panel(dx,.046,s*2.45,5.16/count,.647,.82,0x596856);
    panel(dx,.388,s*2.62,4.78/count,.072,.43,0x929474);
    for(const sign of [-1,1])panel(dx+sign*1.44/count,.437,s*2.62,.116,.07,.55,steel);
   }
   for(const dx of [-3.34,0,3.34]){
    panel(dx,.66,edge,.203,.51,.23,steel);
    panel(dx,.934,edge,.237,.09,.245,pale);
   }
  }
 }
}
// The opening has its own river course, with the same six crossing anchors.
export function crossingsAndBases(scene:T.Scene,battle:boolean){
 const bridgeDeck=mat(0x515e61),bridgeTrim=mat(0x8d9b98,.66),bridgePaint=mat(0xc4b99a);
 const bridgeParts:T.Mesh[]=[];
 const bridgeSurface=mat(0xffffff);bridgeSurface.vertexColors=true;
 const bridgeColors=[materials.metal.color,bridgeDeck.color,materials.dark.color,bridgePaint.color];
 for(const [index,z] of LANES.entries()){
   for(const x of CHANNELS){
    const colors=!battle||index===1?bridgeColors:(index===0?
     [0x788382,0x636f71,0x3c4d54,0xc6c5b0]:[0x625f4a,0x93866c,0x504e42,0xbbaa85]).map(hex=>new T.Color(hex));
    bridgeParts.push(mesh(bridgeDeckGeometry(colors,battle?index:1),bridgeSurface,x,0,z));
    if(battle){
     bridgeEdges(bridgeParts,bridgeSurface,x,z,index);
     continue;
    }
    for(const s of [-1,1]){
     bridgeParts.push(box(7.5,.13,.17,bridgeTrim,x,.91,z+s*2.20),box(7.5,.12,.17,materials.dark,x,.61,z+s*2.20));
     for(const dx of [-3,-1.5,0,1.5,3]){bridgeParts.push(box(.18,.54,.23,materials.metal,x+dx,.73,z+s*2.2),box(.26,.12,.28,bridgeTrim,x+dx,.99,z+s*2.2));}
     for(const dx of [-2.55,2.55])bridgeParts.push(box(.70,.52,.40,materials.metal,x+dx,-.06,z+s*1.8));
    }
   }
   scene.add(createOutpost(index,battle));
 }
 staticBatch(scene,'bridge-assembly',bridgeParts);
 scene.add(createHQ(false,battle),createHQ(true,battle),repairMark(false),repairMark(true));
}

export function world(scene:T.Scene,battle=false,pixels?:import('./departure-ground').GroundPixels){
 const grass=materials.grass.clone();
 grass.color.setHex(0xffffff);grass.map=terrainTexture(1024,704,battle,pixels?.field);materials.road.map=groundTexture(true);materials.road.map.repeat.set(1,1);
 const flow=waterTexture(),foam=waterTexture(true),waterMat=mat(battle?0xffffff:0x365f69,.57);waterMat.map=flow;waterMat.vertexColors=battle;
 const foamMat=new T.MeshBasicMaterial({map:foam,transparent:true,opacity:.48,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,color:0xbdd3cf});
 materials.road.needsUpdate=true;
 peripheralRelief(scene,battle,pixels?.horizon);
 const shore=mat(0xffffff),roadEdge=mat(0x999180),serviceRoad=mat(0x737b73);shore.map=grass.map;roadEdge.map=serviceRoad.map=materials.road.map;
 scene.add(battle?floodplain(grass):terrainRibbon(grass,shore));
 if(battle)riverBanks(scene);
 for(const x of CHANNELS){
  const water=mesh(battle?streamGeometry(x):new T.PlaneGeometry(5.5,FIELD_Z*2),waterMat,x,-.24,0,false);water.rotation.x=-Math.PI/2;water.name='river-surface';scene.add(water);
  const ripple=mesh(battle?streamGeometry(x,true):new T.PlaneGeometry(4.36,FIELD_Z*2),foamMat,x,-.20,0,false);ripple.rotation.x=-Math.PI/2;ripple.name='river-foam';ripple.receiveShadow=false;scene.add(ripple);
 }
 // Roads are baked into the terrain atlas. Only compact functional HQ service pads are meshes.
 const paving:Paving[]=[];
 for(const side of [-1,1]){
  paving.push({x:side*(HQ_X-2.2),z:0,w:9.8,d:5.9,material:0});
  for(const z of [-6.9,6.9])paving.push({x:side*(HQ_X-2.5),z,w:7.2,d:3.1,material:0});
 }
 scene.add(roadSurface(paving,[materials.metal]));
 crossingsAndBases(scene,battle);
 // Single continuous HQ apron; former dispatch anchors remain traversable.
 for(const side of [-1,1]){
  const perimeterMat=new T.MeshBasicMaterial({color:side<0?0xa4d8e0:0xe0ba90,transparent:true,opacity:.66,depthWrite:false,side:T.DoubleSide});const arc=new T.Mesh(new T.RingGeometry(HQ_ASSAULT_RADIUS-.10,HQ_ASSAULT_RADIUS+.08,64),perimeterMat);arc.rotation.x=-Math.PI/2;arc.position.set(side*HQ_X,.132,0);arc.name='debug-range';arc.visible=false;scene.add(arc);}
 woodland(scene,environmentStamps(),undefined,false,battle);
 dressWarfield(scene,battle);
 // Boundary markings.
 for(const s of [-1,1]){for(const edge of [slab(FIELD_X*2-1,.13,materials.white,0,s*(FIELD_Z-1),.06),slab(.13,FIELD_Z*2-2.2,materials.white,s*(FIELD_X-1),0,.06)]){edge.name='debug-range';edge.visible=false;scene.add(edge);}}
 return (dt:number)=>advanceRiverFlow(flow,foam,dt);
}
