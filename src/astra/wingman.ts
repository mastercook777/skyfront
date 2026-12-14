import * as T from 'three';
import {createAircraft,surfaceDetails,type FlightRig} from '../vehicle';
import {militaryMaterial} from '../render-style';
import {refitFlightR7} from './flight-r6';
import {glowTrail} from './flight-07';

export type WingmanSerial='02'|'03';
export const escortPaint={gray:0xd9dce1,navy:0x1f2e58,stripe:0x5e9edf,metal:0x4a4f58,canopy:0x2a3142,warning:0xc44a4a};
const p=escortPaint;
const replacements:[number,number][]=[
 [0xdde5e8,p.gray],[0xe1e9ee,p.gray],[0xa4b6c5,0xadb5c0],[0xaab9c4,0xadb5c0],
 [0x205dab,p.navy],[0x1955a0,p.navy],[0x153565,0x23314c],[0x395b87,0x344967],
 [0xc9323d,p.stripe],[0xd6273b,p.stripe],[0xe5ad52,0x8493a6],[0xf5ab40,0x8493a6],
 [0xe5b34d,0x8493a6],[0x53616a,p.metal],[0x344456,p.metal],[0x7f94a3,0x8996a3],
 [0x8799a9,0x8593a4],[0x24436c,0x293b57],[0x254576,0x293b57]
];
const vertexPalette=replacements.map(([a,b])=>[new T.Color(a),new T.Color(b)] as const);
const stockPalette=replacements.map(([a,b])=>{const m=militaryMaterial(a),c=m.color.clone();m.dispose();return [c,new T.Color(b)] as const;});
function nearest(c:T.Color,palette:readonly (readonly [T.Color,T.Color])[]){
 let best=.00005,match:T.Color|undefined;
 for(const [a,b] of palette){const d=(a.r-c.r)**2+(a.g-c.g)**2+(a.b-c.b)**2;if(d<best){best=d;match=b;}}
 return match;
}
const digits:Record<string,number[][][]>={
 '0':[[[.07,0],[.93,0],[1,.12],[1,.88],[.93,1],[.07,1],[0,.88],[0,.12],[.07,0]]],
 '2':[[[0,0],[.88,0],[1,.12],[1,.42],[0,.92],[0,1],[1,1]]],
 '3':[[[0,0],[.9,0],[1,.14],[1,.86],[.9,1],[0,1]],[[.28,.5],[1,.5]]]
};
export function createR7Wingman(serial:WingmanSerial='02',near=true){
 const plane=refitFlightR7(createAircraft()),rig=plane.userData.flightRig as FlightRig;
 const cloned=new Map<T.Material,T.Material>(),rgb=new T.Color();
 plane.traverse(o=>{
  if(!(o instanceof T.Mesh)||rig.plumes.includes(o)||o.material instanceof T.MeshBasicMaterial)return;
  const name=o.name,ancestor=o.parent?.name??'';
  const repaint=(m:T.Material)=>{
   if(!(m instanceof T.MeshStandardMaterial)||m.vertexColors)return m;
   // A red identification panel is a large blue service panel on the production unit.
   // Wing/fin tips are navy; the canopy and hatch have their own functional finish.
   const c=nearest(m.color,stockPalette);
   if(!c&&name!=='smoked-canopy-glass')return m;
   const special=name==='smoked-canopy-glass'?p.canopy:(c?.getHex()===p.stripe?(ancestor==='armored-magazine-hatch'?0x344967:p.navy):undefined);
   if(special!==undefined){const copy=m.clone();copy.color.setHex(special);return copy;}
   if(cloned.has(m))return cloned.get(m)!;
   const copy=m.clone();copy.color.copy(c!);cloned.set(m,copy);return copy;
  };
  o.material=Array.isArray(o.material)?o.material.map(repaint):repaint(o.material);
  const source=o.geometry.getAttribute('color');
  if(!source||source.itemSize!==3)return;
  const g=o.geometry.clone(),colors=g.getAttribute('color'),normal=g.getAttribute('normal');
  for(let i=0;i<colors.count;i++){
   // Skin.bake applies local-up ambient shading to its vertex colors.
   const shade=name==='astra-ceramic'||name==='astra-frame'?1-.36*Math.max(0,-normal.getY(i)):1;
   rgb.setRGB(source.getX(i)/shade,source.getY(i)/shade,source.getZ(i)/shade);
   const c=nearest(rgb,vertexPalette);
   if(c){const tint=c.getHex()===p.stripe&& !/wing-panel/.test(name)?new T.Color(p.warning):c;colors.setXYZ(i,tint.r*shade,tint.g*shade,tint.b*shade);}
  }
  colors.needsUpdate=true;o.geometry=g;
 });
 // Both wings carry readable serials on the actual upper airfoil triangles.
 for(const [i,wing] of rig.wings.entries()){
  const skin=wing.children.find(o=>o instanceof T.Mesh) as T.Mesh;
  const center=(i===0?-1:1)*.90;
  const strokes=serial.split('').flatMap((digit,j)=>digits[digit].map(path=>({
   points:path.map(([x,y])=>[center+(j-.5)*.245+(x-.5)*.183,-.48-y*.35] as const),
   width:.043,color:p.navy
  })));
  surfaceDetails(skin,strokes,1,'r7-wing-serial-'+serial);
 }
 for(const plume of rig.plumes)glowTrail(plume,near);
 plane.name='r7-wingman-'+serial;plane.userData.escortSerial=serial;
 return plane;
}
