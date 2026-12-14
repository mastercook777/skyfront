import * as T from 'three';
import type {FlightRig} from '../vehicle';

type P=readonly [number,number];
type Seam={id:string;path:readonly P[];width:number};
type Axis='top'|'side';
const joint=(id:string,path:readonly P[]):Seam=>({id,path,width:.014});
const service=(id:string,path:readonly P[]):Seam=>({id,path,width:.009});
const loop=(id:string,path:readonly P[]):Seam=>service(id,[...path,path[0]]);
const mirror=(seam:Seam,s:number):Seam=>({...seam,path:seam.path.map(([x,z])=>[x*s,z])});
const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.79,metalness:.12,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
type Face={a:T.Vector3;b:T.Vector3;c:T.Vector3;color:T.Color};
type Hit={p:T.Vector3;color:T.Color};
// Only structural meshes directly in the rigid assembly. Child equipment,
// glazing, exhaust, existing decals and other moving parts are not targets.
function facesOf(group:T.Group):Face[]{
 const faces:Face[]=[];
 for(const node of group.children){
  if(!(node instanceof T.Mesh)||node.material instanceof T.MeshBasicMaterial||/markings|panel-lines|service-panels|insignia|identification|panel-seams|afterglow/.test(node.name))continue;
  node.updateMatrix();const g:T.BufferGeometry=node.geometry;const positions=g.attributes.position,colors=g.attributes.color,idx=g.index;
  for(let i=0;i<(idx?.count??positions.count);i+=3){
   const indices=[0,1,2].map(j=>idx?idx.getX(i+j):i+j);
   const verts=indices.map(j=>new T.Vector3().fromBufferAttribute(positions,j).applyMatrix4(node.matrix));
   const mat=Array.isArray(node.material)?node.material[g.groups.find(x=>i>=x.start&&i<x.start+x.count)?.materialIndex??0]:node.material;
   if(mat.transparent)continue;
   const color=colors?new T.Color().setRGB(colors.getX(indices[0]),colors.getY(indices[0]),colors.getZ(indices[0])):mat instanceof T.MeshStandardMaterial?mat.color.clone():new T.Color(0xa4b6c5);
   faces.push({a:verts[0],b:verts[1],c:verts[2],color});
  }
 }
 return faces;
}
function project(group:T.Group,seams:Seam[],name:string,axis:Axis='top',side=1){
 const faces=facesOf(group),ray=new T.Ray(),out=new T.Vector3(),positions:number[]=[],colors:number[]=[],ids:string[]=[];
 const sample=([u,z]:P):Hit|undefined=>{
  if(axis==='top'){ray.origin.set(u,5*side,z);ray.direction.set(0,-side,0);}
  else{ray.origin.set(5*side,u,z);ray.direction.set(-side,0,0);}
  let best:Hit|undefined,bestD=Infinity;
  for(const f of faces){
   if(!ray.intersectTriangle(f.a,f.b,f.c,false,out))continue;
   const d=out.distanceToSquared(ray.origin);if(d>=bestD)continue;
   bestD=d;best={p:out.clone(),color:f.color};
  }
  return best;
 };
 const coord=(p:T.Vector3)=>axis==='top'?p.y:p.x;
 const add=(h:Hit)=>{
  const p=h.p.clone();if(axis==='top')p.y+=side*.0035;else p.x+=side*.0035;
  positions.push(p.x,p.y,p.z);
  // Darker version of the actual underlying paint. No black line over blue,
  // white line over red, or fixed-color stripe masquerading as a panel seam.
  const color=h.color.clone().multiplyScalar(.48).lerp(new T.Color(0x35465a),.14);
  colors.push(color.r,color.g,color.b);
 };
 for(const seam of seams){
  const start=positions.length,path=seam.path;
  const closed=path[0][0]===path[path.length-1][0]&&path[0][1]===path[path.length-1][1];
  const normals=path.map(([x,z],i)=>{
   const prev=path[i===0?(closed?path.length-2:0):i-1],next=path[i===path.length-1?(closed?1:i):i+1];
   const a=new T.Vector2(x-prev[0],z-prev[1]).normalize(),b=new T.Vector2(next[0]-x,next[1]-z).normalize();
   if(a.lengthSq()===0)a.copy(b);if(b.lengthSq()===0)b.copy(a);
   const normal=new T.Vector2(-a.y-b.y,a.x+b.x).normalize();
   return normal.multiplyScalar(seam.width*.5/Math.max(.65,Math.abs(normal.dot(new T.Vector2(-b.y,b.x)))));
  });
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.028));
   const section=(t:number)=>[-1,1].map(sign=>sample([T.MathUtils.lerp(a[0],b[0],t)+sign*T.MathUtils.lerp(normals[i-1].x,normals[i].x,t),T.MathUtils.lerp(a[1],b[1],t)+sign*T.MathUtils.lerp(normals[i-1].y,normals[i].y,t)]));
   let last=section(0);
   for(let j=1;j<=n;j++){
    const next=section(j/n),all=[...last,...next];last=next;
    if(all.some(x=>!x))continue;
    const hit=all as Hit[],height=hit.map(x=>coord(x.p));
    // Never bridge a step, hole, intake or separate armor plate.
    if(Math.max(...height)-Math.min(...height)>.065)continue;
    for(const k of [0,2,1,1,2,3])add(hit[k]);
   }
  }
  if(positions.length>start)ids.push(seam.id);
 }
 if(!positions.length)return;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
 const mesh=new T.Mesh(g,material);mesh.name='panel-seams-'+name;mesh.userData.seamIds=ids;mesh.receiveShadow=true;mesh.castShadow=false;group.add(mesh);
}
const nose=[
 joint('radome-break',[[-.16,2.18],[-.10,2.25],[.10,2.25],[.16,2.18]]),
 loop('avionics-port',[[.085,1.48],[.19,1.43],[.23,1.17],[.12,1.12],[.085,1.22]]),
];
const spine=[
 loop('dorsal-service',[[.13,-.61],[.26,-.57],[.28,-.25],[.18,-.15],[.13,-.22]]),
 service('rear-access',[[.21,-2.27],[.32,-2.09],[.31,-1.87],[.20,-1.76]]),
];
const shoulder=[
 joint('strake-separation',[[.43,1.03],[.60,.75],[.79,.64],[1.02,.40]]),
 loop('wing-pivot-access',[[.89,.07],[1.11,-.19],[1.15,-.57],[.99,-.69],[.85,-.52],[.85,-.10]]),
 service('rear-actuator',[[.77,-1.46],[.98,-1.30],[1.01,-1.06]]),
];
const pod=[
 joint('intake-module',[[-.37,.63],[-.24,.51],[.24,.51],[.37,.63]]),
 loop('engine-service-port',[[.20,-.48],[.34,-.41],[.38,-.07],[.31,.16],[.19,.13],[.16,-.10]]),
 service('nozzle-service-break',[[.21,-1.61],[.35,-1.54],[.43,-1.33]]),
];
const wing=[
 joint('outboard-control-surface',[[.74,-1.34],[1.07,-1.38],[1.54,-1.63],[2.37,-1.89],[2.56,-1.98]]),
 joint('wing-structural-break',[[1.53,-.30],[1.53,-1.63]]),
 loop('hinge-inspection',[[.70,-.64],[.89,-.70],[1.11,-.86],[1.11,-1.05],[.94,-1.08],[.70,-.93]]),
 service('tip-access',[[2.04,-1.43],[2.24,-1.59],[2.24,-1.72],[2.06,-1.67]]),
];
const tail=[
 joint('elevator-break',[[.30,-.47],[.70,-.69],[1.14,-.91]]),
 service('elevator-actuator',[[.56,-.33],[.65,-.43],[.65,-.66]]),
];
const fin=[
 joint('rudder-hinge',[[.14,-.38],[.47,-.52],[.91,-.70],[1.16,-.81]]),
 loop('fin-service',[[.18,-.03],[.38,-.16],[.49,-.38],[.28,-.34],[.18,-.23]]),
];
// A2 close-up review. Authored closed access panels, hinge boundaries and
// equipment service breaks; same grammar on both sides. No new hull volume.
export function applyFlightPanels(r:FlightRig){
 project(r.nose,[nose[0],...[-1,1].map(s=>mirror(nose[1],s))],'nose-top');
 for(const s of [-1,1]){
  project(r.nose,[joint('radome-side-break',[[.04,2.25],[-.03,2.23],[-.085,2.16]]),loop('side-avionics',[[.04,.92],[.11,1.01],[.10,1.33],[.025,1.38],[-.025,1.28],[-.025,1.02]])],'nose-side-'+s,'side',s);
 }
 project(r.fuselage,[-1,1].flatMap(s=>spine.map(x=>mirror(x,s))),'spine');
 for(let i=0;i<2;i++){
  const s=i===0?-1:1,mir=(paths:Seam[])=>paths.map(x=>mirror(x,s));
  const root=r.fuselage.getObjectByName(i===0?'port-shoulder':'starboard-shoulder') as T.Group;
  project(root,mir(shoulder),'shoulder');
  project(r.wings[i],mir(wing),'wing');
  project(r.pods[i],[pod[0],...mir(pod.slice(1)),...pod.slice(1).map(x=>mirror(x,-s))],'nacelle');
  project(r.tailplanes[i],mir(tail),'tailplane');
  const rudder=r.fins[i].getObjectByName('vertical-stabilizer') as T.Group;
  for(const side of [-1,1])project(rudder,fin,'fin-'+side,'top',side);
  // The hatch and grille already have real armor boundaries. Replace only
  // the legacy random seam on the blue pack, not its gold service marker.
  const rack=r.missileRacks[i];
  rack.traverse(o=>{
   if(!(o instanceof T.Mesh)||o.name!=='pack-service-panels')return;
   const g=o.geometry.clone(),c=g.attributes.color,indices:number[]=[],gold=new T.Color(0xe5ad52);
   // Preserve the original gold service identification stroke.
   for(let k=0;k<c.count;k+=3)if(Math.abs(c.getX(k)-gold.r)+Math.abs(c.getY(k)-gold.g)+Math.abs(c.getZ(k)-gold.b)<.001)indices.push(k,k+1,k+2);
   g.setIndex(indices);o.geometry=g;o.name='pack-service-identifier';
  });
  project(rack,[-1,1].map(k=>mirror(service('pack-rail',[[.24,-.62],[.29,-.44],[.29,.42],[.21,.63]]),k)),'magazine');
 }
}
