import * as T from 'three';
import {CHANNELS,FIELD_X,FIELD_Z,LANES,nearestLane} from './map';

// Offsets are local to the existing blocked corridor. The course is drawn
// independently of the simulation, with the same profile at all crossings.
type Bend=readonly [z:number,drift:number,halfWidth:number];
const west:Bend[]=[
 [-45,0,2.52],[-38,-1.04,1.72],[-32,.25,2.17],[-28,0,2.5],
 [-23,.38,2.39],[-17,1.26,1.57],[-7,-1.17,1.59],[0,0,2.5],
 [6,-.85,1.88],[13,-1.31,1.42],[19,-.25,2.52],[24,.54,2.08],
 [28,0,2.5],[35,-1.32,1.48],[41,.52,2.21],[45,0,2.52]
];
const east:Bend[]=[
 [-45,0,2.52],[-36,-.79,1.94],[-28,0,2.5],[-23,.18,2.42],
 [-19,-.85,1.86],[-12,-1.24,1.52],[-6,.91,1.74],[0,0,2.5],
 [5,-.79,1.94],[12,1.23,1.48],[19,.57,2.11],[24,-.66,2.01],[28,0,2.5],
 [33,.44,2.27],[40,1.13,1.62],[45,0,2.52]
];
const smooth=(a:number,b:number,x:number)=>T.MathUtils.smoothstep(x,a,b);
function profile(c:number,z:number){
 const bends=c<0?west:east;
 let i=1;
 while(i<bends.length-1&&bends[i][0]<z)i++;
 const a=bends[i-1],b=bends[i],t=smooth(a[0],b[0],z);
 // Include one full sample beyond the 2.30 m deck edge so that even
 // interpolation across off-grid bridges returns the authored width.
 const approach=smooth(3.1,5.5,Math.abs(z-nearestLane(z)))*(1-smooth(42,45,Math.abs(z)));
 const center=T.MathUtils.lerp(a[1],b[1],t)*approach;
 const width=T.MathUtils.lerp(2.52,T.MathUtils.lerp(a[2],b[2],t),approach);
 const edge=(s:number)=>{
  const noise=.105*Math.sin(z*1.12+c*s)+.056*Math.cos(z*2.34+c+s)+.027*Math.sin(4.14*z+s);
  return Math.min(2.72,width+s*center+approach*noise);
 };
 return {left:-edge(-1),right:edge(1)};
}
const spacing=.75,steps=FIELD_Z*2/spacing;
const profiles=CHANNELS.map(c=>Array.from({length:steps+1},(_,i)=>profile(c,i*spacing-FIELD_Z)));
export function riverSection(c:number,z:number){
 const row=T.MathUtils.clamp((z+FIELD_Z)/spacing,0,steps);
 const i=Math.min(Math.floor(row),steps-1),rows=profiles[c<0?0:1];
 return {left:T.MathUtils.lerp(rows[i].left,rows[i+1].left,row-i),
         right:T.MathUtils.lerp(rows[i].right,rows[i+1].right,row-i)};
}

// Keep dry land flat to the old shoulder. Lower shelves carry wet cobble
// texture all the way to the water line. Ground, water and foam share rows.
export function floodplain(grass:T.Material){
 const pos:number[]=[],uv:number[]=[],idx:number[]=[];
 const stride=2+CHANNELS.length*8;
 for(let i=0;i<=steps;i++){
  const z=i*spacing-FIELD_Z;
  function point(x:number,y:number){pos.push(x,y,z);uv.push((x+FIELD_X)/(2*FIELD_X),(z+FIELD_Z)/(2*FIELD_Z));}
  point(-FIELD_X,0);
  for(const c of CHANNELS){
   const {left,right}=riverSection(c,z);
   point(c-3.12,0);point(c-2.78,-.054);point(c+left,-.24);point(c+left+.18,-.39);
   point(c+right-.18,-.39);point(c+right,-.24);point(c+2.78,-.054);point(c+3.12,0);
  }
  point(FIELD_X,0);
  if(i>0)for(let j=0;j<stride-1;j++){
   const k=(i-1)*stride+j;
   idx.push(k,k+stride,k+1,k+1,k+stride,k+stride+1);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const mesh=new T.Mesh(g,grass);mesh.name='continuous-terrain';mesh.receiveShadow=true;return mesh;
}

export function streamGeometry(c:number,foam=false){
 const g=new T.PlaneGeometry(5.5,2*FIELD_Z,foam?3:9,steps);
 const p=g.attributes.position,colors:number[]=[];
 const deep=new T.Color(0x214d60),shoal=new T.Color(0x66988c),tint=new T.Color();
 for(let i=0;i<p.count;i++){
  const z=-p.getY(i),{left,right}=riverSection(c,z),t=p.getX(i)/5.5+.5;
  const margin=foam?.245:-.025;
  p.setX(i,T.MathUtils.lerp(left+margin,right-margin,t));
  if(foam)continue;
  const bend=(left+right)*.5,core=.5+.095*bend+.046*Math.sin(z*.82+c);
  const edge=smooth(.13,.53,Math.abs(t-core)+.038*Math.sin(4.51*z+c+10*t));
  const shadow=smooth(1.6,3.85,Math.abs(z-nearestLane(z)));
  tint.copy(deep).lerp(shoal,edge).multiplyScalar((.91+.085*Math.cos(.72*z+c+5*t))*(.62+.38*shadow));
  colors.push(tint.r,tint.g,tint.b);
 }
 if(!foam)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 return g;
}

// Deposit clusters along the inside of each bend. No props in the deck,
// approach or walkable strip. Two instanced draws for the entire valley.
export function riverBanks(scene:T.Scene){
 const rocks:T.Matrix4[]=[],rushes:T.Matrix4[]=[],stoneColors:T.Color[]=[],leafColors:T.Color[]=[];
 const o=new T.Object3D();
 let seed=70081;
 const roll=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(const c of CHANNELS)for(const side of [-1,1])for(let z=-FIELD_Z+1;z<FIELD_Z-1;z+=.32+roll()*.52){
  if(LANES.some(l=>Math.abs(z-l)<4.1))continue;
  const section=riverSection(c,z);
  const edge=side<0?-section.left:section.right;
  const shelf=2.74-edge;
  if(shelf<.44||roll()>.46*shelf)continue;
  const x=c+side*(edge+.05+roll()*(shelf-.26));
  const size=Math.min(.18+roll()*.36,(3.08-Math.abs(x-c))*.48);
  o.position.set(x,-.15,z);o.scale.set(size,.12+size*.58,size*(1+roll()));
  o.rotation.set(roll()*.5,roll()*6,.15-roll()*.3);o.updateMatrix();rocks.push(o.matrix.clone());
  stoneColors.push(new T.Color([0x687267,0x7e806e,0x8b8b73,0x545e5a][Math.floor(roll()*4)]));
  if(roll()>.52)continue;
  for(let k=0;k<6;k++){
   const h=.37+roll()*.62;
   o.position.set(x+roll()*.35-.175,h*.5-.17,z+.19+.38*roll());
   o.scale.set(.074,h,.067);o.rotation.set(roll()*.54-.27,roll()*5,roll()*.45-.225);o.updateMatrix();
   rushes.push(o.matrix.clone());leafColors.push(new T.Color(k%2?0x839460:0x576e49));
  }
 }
 const m=new T.MeshStandardMaterial({roughness:1,flatShading:true});
 function add(name:string,geo:T.BufferGeometry,list:T.Matrix4[],colors:T.Color[]){
  const mesh=new T.InstancedMesh(geo,m,list.length);
  list.forEach((matrix,i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,colors[i]);});
  mesh.name=name;mesh.receiveShadow=true;scene.add(mesh);
 }
 add('river-cobbles',new T.IcosahedronGeometry(1,0),rocks,stoneColors);
 add('river-rushes',new T.ConeGeometry(1,1,4),rushes,leafColors);
}
