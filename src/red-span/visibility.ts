import * as T from 'three';

type Cell={bounds:T.Box3;first:number;count:number;shown:boolean};

// A moving camera changes the set of visible cells much less often than it
// changes the view matrix. Never rewrite a GPU buffer for an unchanged set.
function compact(cells:Cell[],copy:(first:number,count:number,to:number)=>void,commit:(count:number)=>void){
 return (frustum:T.Frustum)=>{
  let changed=false,total=0;
  for(const cell of cells){
   const shown=frustum.intersectsBox(cell.bounds);
   if(shown!==cell.shown){cell.shown=shown;changed=true;}
   if(!shown)continue;
   if(changed)copy(cell.first,cell.count,total);
   total+=cell.count;
  }
  if(changed)commit(total);
 };
}

function upload(a:T.BufferAttribute,count:number){
 a.clearUpdateRanges();
 if(!count)return;
 a.addUpdateRange(0,count*a.itemSize);
 a.needsUpdate=true;
}

// Keep the original ground vertices, normals and diagonals. Only submit
// index ranges of the visible terrain, in one draw each for land and water.
export function surface(scene:T.Scene,g:T.BufferGeometry,material:T.Material,water:boolean,segments:number,heights:Float32Array){
 const pos=g.getAttribute('position'),stride=segments+1,tile=24;
 const source=new Uint32Array(segments*segments*6);
 const cells:Cell[]=[];
 let end=0;
 for(let z=0;z<segments;z+=tile)for(let x=0;x<segments;x+=tile){
  const first=end,lastX=Math.min(segments,x+tile),lastZ=Math.min(segments,z+tile);
  let lo=Infinity,hi=-Infinity;
  for(let j=z;j<=lastZ;j++)for(let i=x;i<=lastX;i++){
   const a=j*stride+i,b=a+1,c=a+stride,d=c+1;
   const y=pos.getY(a);
   lo=Math.min(lo,y);hi=Math.max(hi,y);
   if(j===lastZ||i===lastX||water&&Math.min(heights[a],heights[b],heights[c],heights[d])>=1)continue;
   source[end++]=a;source[end++]=c;source[end++]=b;
   source[end++]=c;source[end++]=d;source[end++]=b;
  }
  if(end===first)continue;
  const bounds=new T.Box3(new T.Vector3(pos.getX(x),lo,pos.getZ(z*stride)),
   new T.Vector3(pos.getX(lastX),hi,pos.getZ(lastZ*stride)));
  cells.push({bounds,first,count:end-first,shown:true});
 }
 const packed=water?source.slice(0,end):source;
 const index=!water&&g.index?.array instanceof Uint32Array?g.index:new T.BufferAttribute(packed.slice(),1);
 if(index===g.index)index.array.set(packed);
 index.setUsage(T.DynamicDrawUsage);
 g.setIndex(index);
 const mesh=new T.Mesh(g,material);
 mesh.frustumCulled=false;mesh.receiveShadow=true;scene.add(mesh);
 return compact(cells,(first,n,to)=>index.array.set(packed.subarray(first,first+n),to),n=>{
  mesh.visible=n>0;
  g.setDrawRange(0,n);upload(index,n);
 });
}

// Split static scenery in local space using the actual transformed extents
// of each instance. Tall trees, long cables and cranes can span several cells.
function scenery(world:T.Scene,parts:T.InstancedMesh[]){
 const first=parts[0],g=first.geometry;
 if(!g.boundingBox)g.computeBoundingBox();
 const m=new T.Matrix4(),b=new T.Box3(),keyed=new Map<number,{bounds:T.Box3;rows:number[]}>();
 let count=0;
 for(const part of parts){
  for(let i=0;i<part.count;i++){
   part.getMatrixAt(i,m);
   const key=Math.floor(m.elements[12]/80)*4096+Math.floor(m.elements[14]/80);
   let region=keyed.get(key);
   if(!region)keyed.set(key,region={bounds:new T.Box3(),rows:[]});
   region.bounds.union(b.copy(g.boundingBox!).applyMatrix4(m));
   region.rows.push(count++);
  }
 }
 const cells:Cell[]=[],matrices=new Float32Array(count*16),colors=new Float32Array(count*3);
 const starts:number[]=[];
 let offset=0;
 for(const p of parts){starts.push(offset);offset+=p.count;}
 let cursor=0;
 for(const {bounds,rows} of keyed.values()){
  cells.push({bounds,first:cursor,count:rows.length,shown:true});
  let p=0;
  for(const row of rows){
   while(p+1<parts.length&&row>=starts[p+1])p++;
   const part=parts[p],i=row-starts[p];
   part.getMatrixAt(i,m);m.toArray(matrices,cursor*16);
   const data=part.instanceColor!.array;
   for(let j=0;j<3;j++)colors[cursor*3+j]=data[i*3+j];
   cursor++;
  }
 }
 const mesh=new T.InstancedMesh(g,first.material,count);
 mesh.receiveShadow=true;mesh.frustumCulled=false;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 mesh.instanceMatrix.array.set(matrices);
 const color=mesh.instanceColor=new T.InstancedBufferAttribute(colors.slice(),3).setUsage(T.DynamicDrawUsage);
 for(const p of parts)world.remove(p);
 world.add(mesh);
 return compact(cells,(from,n,to)=>{
  mesh.instanceMatrix.array.set(matrices.subarray(from*16,(from+n)*16),to*16);
  color.array.set(colors.subarray(from*3,(from+n)*3),to*3);
 },n=>{
  mesh.visible=n>0;mesh.count=n;
  upload(mesh.instanceMatrix,n);upload(color,n);
 });
}

export type Cull=(view:T.Frustum)=>void;
export function installVisibility(scene:T.Scene,world:T.Scene,passes:Cull[]){
 const identity=new T.Matrix4(),buckets=new Map<string,T.InstancedMesh[]>();
 // Only Kit batches directly attached to the static survey. Animated groups,
 // cargo, fortifications, soldiers and radio effects remain independent.
 for(const o of world.children){
  if(!(o instanceof T.InstancedMesh)||!o.instanceColor||Array.isArray(o.material))continue;
  if(o.matrixAutoUpdate)o.updateMatrix();
  if(!o.visible||!o.matrix.equals(identity))continue;
  const key=o.geometry.id+'/'+o.material.id;
  let parts=buckets.get(key);
  if(!parts)buckets.set(key,parts=[]);
  parts.push(o);
 }
 for(const parts of buckets.values()){
  if(parts.length===1&&parts[0].count<48)continue;
  passes.push(scenery(world,parts));
 }
 const f=new T.Frustum(),clip=new T.Matrix4(),prior=scene.onBeforeRender;
 scene.onBeforeRender=function(...args){
  prior.apply(this,args);
  const camera=args[2];
  clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(world.matrixWorld);
  f.setFromProjectionMatrix(clip);
  for(const pass of passes)pass(f);
 };
}
